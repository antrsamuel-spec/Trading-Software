/** Live parts of the calendar (D-100): prices every second, funding, expiries, market openings and closings. */
import { meteredFetch } from "../live/budget";
import { allHomes, homeEvents } from "../homeHours";
import { STREAM_HOST, type FeedDeps } from "../live/feed";
import { beta, exchangeEvents, fundingEvents, fundingRows, optionEvents, type CalEvent, type ExchangeSymbol, type FundingRow, type OptionSummary,
  type Premium } from "./events";

/** Coins shown for events that concern the whole market. */
export const WATCH = ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "LINK"] as const;
export const FAPI = "https://fapi.binance.com/fapi/v1";
export const OPTIONS_URL = (coin: string) => `https://www.deribit.com/api/v2/public/get_book_summary_by_currency?currency=${coin}&kind=option`;
export const PRICES_URL = `${STREAM_HOST}/market/stream?streams=${WATCH.map((c) => `${c.toLowerCase()}usdt@markPrice@1s/${c.toLowerCase()}usdt@miniTicker`).join("/")}`;

const FUNDING_MS = 60_000;
const OPTIONS_MS = 300_000;
const MARKETS_MS = 3_600_000;
const BETA_MS = 6 * 3_600_000;
const SILENT_MS = 10_000;

export interface Quote { price: number; open24: number; funding: number; nextFunding: number }
export interface Reaction { coin: string; m5: number | null; m60: number | null }

type Part = "funding" | "options" | "markets" | "beta";
const defaults = (): FeedDeps => ({ WebSocket: globalThis.WebSocket, fetch: meteredFetch, now: () => Date.now() });

export class CalendarFeed {
  readonly quotes = new Map<string, Quote>();
  readonly betas = new Map<string, number>();
  funding: FundingRow[] = [];
  lastMessage = 0;
  /** When each part was last loaded (local ms), and what went wrong if it failed. */
  readonly loaded: Partial<Record<Part, number>> = {};
  readonly errors: Partial<Record<Part, string>> = {};
  private markets: CalEvent[] = [];
  private options = new Map<string, CalEvent[]>();
  private home: { key: string; list: CalEvent[] } | null = null;
  private coins = new Map<string, string>();
  private listeners = new Set<() => void>();
  private ws: WebSocket | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retries = 0;
  private tried: Partial<Record<Part, number>> = {};
  private gen = 0;

  constructor(private d: FeedDeps = defaults()) {}

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    if (this.listeners.size === 1) this.start();
    return () => {
      this.listeners.delete(fn);
      if (!this.listeners.size) this.stop();
    };
  }

  events(): CalEvent[] {
    const now = this.d.now(), homes = allHomes(), key = `${Math.floor(now / 3_600_000)}:${homes.length}`;
    if (this.home?.key !== key) this.home = { key, list: homeEvents(homes, now) };
    return [...this.markets, ...this.home.list, ...[...this.options.values()].flat(), ...fundingEvents(this.funding, now)];
  }

  silent(): boolean { return this.d.now() - this.lastMessage > SILENT_MS; }

  private start(): void {
    this.connect();
    void this.refresh();
    this.timer = setInterval(() => void this.refresh(), 5000);
  }

  private stop(): void {
    this.gen += 1;
    if (this.timer) clearInterval(this.timer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.timer = this.retryTimer = null;
    this.close();
  }

  private connect(): void {
    const gen = ++this.gen;
    this.close();
    let ws: WebSocket;
    try { ws = new this.d.WebSocket(PRICES_URL); } catch { this.retry(); return; }
    this.ws = ws;
    ws.onmessage = (m) => { if (gen === this.gen) this.onMessage(m.data as string); };
    ws.onclose = () => { if (gen === this.gen) this.retry(); };
  }

  private retry(): void {
    if (this.retryTimer || !this.listeners.size) return;
    this.retryTimer = setTimeout(() => { this.retryTimer = null; this.connect(); }, Math.min(30_000, 1000 * 2 ** this.retries++));
  }

  private close(): void {
    if (!this.ws) return;
    this.ws.onclose = null; this.ws.onmessage = null;
    try { this.ws.close(); } catch { /* already closed */ }
    this.ws = null;
  }

  onMessage(raw: string): void {
    const outer = JSON.parse(raw) as { data?: Record<string, unknown> };
    const m = (outer.data ?? outer) as { e?: string; s?: string; p?: string; r?: string; T?: number; o?: string };
    const coin = m.s?.replace(/USDT$/, "");
    if (!coin) return;
    this.lastMessage = this.d.now();
    this.retries = 0;
    const q = this.quotes.get(coin) ?? { price: NaN, open24: NaN, funding: NaN, nextFunding: 0 };
    if (m.e === "markPriceUpdate") this.quotes.set(coin, { ...q, price: Number(m.p), funding: Number(m.r), nextFunding: m.T ?? 0 });
    else if (m.e === "24hrMiniTicker") this.quotes.set(coin, { ...q, open24: Number(m.o) });
  }

  /** Load whatever is due. A part that failed is tried again after a minute. */
  async refresh(): Promise<void> {
    const gen = this.gen;
    await Promise.all([
      this.part("markets", MARKETS_MS, async () => {
        const info = await this.get<{ symbols: ExchangeSymbol[] }>(`${FAPI}/exchangeInfo`);
        this.coins = new Map(info.symbols.filter((s) => s.underlyingType === "COIN" && s.contractType === "PERPETUAL" && s.quoteAsset === "USDT" && s.status === "TRADING")
          .map((s) => [s.symbol, s.baseAsset]));
        this.markets = exchangeEvents(info.symbols, this.d.now());
      }).then(() => this.part("funding", FUNDING_MS, async () => {
        if (!this.coins.size) throw new Error("the list of markets is missing");
        this.funding = fundingRows(await this.get<Premium[]>(`${FAPI}/premiumIndex`), this.coins);
      })),
      this.part("options", OPTIONS_MS, async () => {
        for (const coin of ["BTC", "ETH"]) {
          const body = await this.get<{ result: OptionSummary[] }>(OPTIONS_URL(coin));
          this.options.set(coin, optionEvents(coin, body.result, this.d.now()));
        }
      }),
      this.part("beta", BETA_MS, async () => {
        const closes = await Promise.all(WATCH.map(async (c) => {
          const rows = await this.get<[number, string, string, string, string][]>(`${FAPI}/klines?symbol=${c}USDT&interval=1h&limit=499`);
          return new Map(rows.map((r) => [r[0], Number(r[4])]));
        }));
        const times = [...closes[0]!.keys()].filter((t) => closes.every((m) => m.has(t)));
        const series = closes.map((m) => times.map((t) => m.get(t)!));
        WATCH.forEach((c, i) => { const b = beta(series[i]!, series[0]!); if (b !== null) this.betas.set(c, b); });
      }),
    ]);
    if (gen === this.gen) for (const fn of this.listeners) fn();
  }

  /** Price change of coins in the first 5 and 60 minutes after an event (null while that time has not passed). */
  async reaction(t: number, coins: readonly string[]): Promise<Reaction[]> {
    const start = Math.floor(t / 60_000) * 60_000;
    return Promise.all(coins.map(async (coin) => {
      const rows = await this.get<[number, string, string, string, string, string, number][]>(`${FAPI}/klines?symbol=${coin}USDT&interval=1m&startTime=${start}&limit=60`);
      const first = rows[0] && rows[0][0] === start ? Number(rows[0][1]) : NaN;
      const change = (minutes: number) => {
        const r = rows.find((x) => x[0] === start + (minutes - 1) * 60_000);
        return r && r[6] < this.d.now() && first > 0 ? Number(r[4]) / first - 1 : null;
      };
      return { coin, m5: change(5), m60: change(60) };
    }));
  }

  private async part(name: Part, every: number, load: () => Promise<void>): Promise<void> {
    const now = this.d.now();
    const due = this.errors[name] || !this.loaded[name] ? (this.tried[name] ?? -Infinity) + 60_000 : this.loaded[name]! + every;
    if (now < due) return;
    this.tried[name] = now;
    try {
      await load();
      this.loaded[name] = this.d.now();
      delete this.errors[name];
    } catch (e) {
      this.errors[name] = e instanceof Error ? e.message : String(e);
    }
  }

  private async get<T>(url: string): Promise<T> {
    const res = await this.d.fetch(url);
    if (!res.ok) throw new Error(`answer ${res.status}`);
    return (await res.json()) as T;
  }
}

let shared: CalendarFeed | null = null;
export const calendarFeed = (): CalendarFeed => (shared ??= new CalendarFeed());
