/**
 * Live options of one coin from Deribit (D-127), asked by this browser: the overview of all options every 30 seconds,
 * and one connection for the volatility of every option and the index price (about once a second) and the best bid
 * and ask of the options on screen.
 */
import { beat, expectFeed, quit } from "../live/health";
import type { FeedDeps } from "../live/feed";
import { buildChain, paidInCoin, parseName, type Chain, type Summary } from "./chain";

const API = "https://www.deribit.com/api/v2/public";
export const OPTIONS_WS = "wss://www.deribit.com/ws/api/v2";
const EVERY = 30_000, GRACE = 20_000, SILENT_MS = 15_000, MOST_QUOTES = 200;

export async function deribit<T>(path: string, get: typeof fetch = fetch): Promise<T> {
  let r: Response;
  try { r = await get(`${API}/${path}`); } catch { throw new Error("Deribit could not be reached. Check the connection."); }
  if (r.status === 429) throw new Error("Deribit asks for a pause. It is tried again in a moment.");
  if (!r.ok) throw new Error(`Deribit answered with an error (${r.status}).`);
  return (await r.json() as { result: T }).result;
}

/** Five coins share one answer (all options paid in USDC): it is asked for once. */
const answers = new Map<string, { at: number; rows: Promise<Summary[]> }>();
function overview(currency: string, d: FeedDeps): Promise<Summary[]> {
  const have = answers.get(currency);
  if (have && d.now() - have.at < EVERY / 2) return have.rows;
  const rows = deribit<Summary[]>(`get_book_summary_by_currency?currency=${currency}&kind=option`, d.fetch);
  answers.set(currency, { at: d.now(), rows });
  rows.catch(() => { if (answers.get(currency)?.rows === rows) answers.delete(currency); });
  return rows;
}

/** The exchange's name for the index price of a coin. */
const indexName = (coin: string): string => `${coin.toLowerCase()}_${paidInCoin(coin) ? "usd" : "usdc"}`;
/** The index price of the past hour, every six seconds: [ms, price], oldest first. */
export const indexHour = (coin: string): Promise<[number, number][]> => deribit(`get_index_chart_data?index_name=${indexName(coin)}&range=1h`);

type Message = { params?: { channel: string; data: unknown } };

export class OptionFeed {
  lastMessage = 0;
  error: string | null = null;
  private rows: Summary[] | null = null;
  private iv = new Map<string, number>();
  private quotes = new Map<string, { bid: number | null; ask: number | null }>();
  private index: number | null = null;
  private indexAt = 0;
  private built: Chain | null = null;
  private stale = true;
  private listeners = new Set<() => void>();
  private owners = new Map<string, string[]>();
  private subscribed = new Set<string>();
  private ws: WebSocket | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private retries = 0;
  private id = 0;

  constructor(readonly coin: string, private d: FeedDeps = { WebSocket: globalThis.WebSocket, fetch: globalThis.fetch.bind(globalThis), now: () => Date.now() }) {}

  private get name(): string { return indexName(this.coin); }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    if (this.stopTimer) { clearTimeout(this.stopTimer); this.stopTimer = null; }
    if (!this.timer) { this.timer = setInterval(() => void this.load(), EVERY); void this.load(); this.connect(); }
    return () => {
      this.listeners.delete(fn);
      if (!this.listeners.size && !this.stopTimer) this.stopTimer = setTimeout(() => this.stop(), GRACE);
    };
  }

  /** The chain as of now; built only when something arrived. */
  chain(): Chain | null {
    if (this.stale && this.rows) { this.built = buildChain(this.coin, this.rows, this.d.now(), { iv: this.iv, quotes: this.quotes, index: this.index, indexAt: this.indexAt }); this.stale = false; }
    return this.built;
  }
  silent(): boolean { return this.d.now() - this.lastMessage > SILENT_MS; }

  /** The options whose best bid and ask one screen wants live. */
  watch(owner: string, names: readonly string[]): void {
    if (names.length) this.owners.set(owner, names.slice(0, MOST_QUOTES)); else this.owners.delete(owner);
    this.sync();
  }

  private sync(): void {
    if (this.ws?.readyState !== 1) return;
    const want = new Set([...this.owners.values()].flat()), add = [...want].filter((n) => !this.subscribed.has(n)), drop = [...this.subscribed].filter((n) => !want.has(n));
    if (add.length) this.send("subscribe", add.map((n) => `quote.${n}`));
    if (drop.length) this.send("unsubscribe", drop.map((n) => `quote.${n}`));
    for (const n of drop) this.quotes.delete(n);   // an old quote must not look current
    if (drop.length) this.stale = true;
    this.subscribed = want;
  }
  private send(method: string, channels: string[]): void { this.ws?.send(JSON.stringify({ jsonrpc: "2.0", id: ++this.id, method: `public/${method}`, params: { channels } })); }

  private async load(): Promise<void> {
    // This line speaks every second. If it has stopped, as after the computer slept, its last values would hide the new ones.
    if (this.ws && this.lastMessage && this.d.now() - this.lastMessage > 2 * SILENT_MS) { this.hangUp(); this.forget(); this.retry(); }
    try {
      const rows = await overview(paidInCoin(this.coin) ? this.coin : "USDC", this.d);
      this.rows = rows.filter((r) => parseName(r.instrument_name)?.coin === this.coin);
      this.error = null;
    } catch (e) { this.error = e instanceof Error ? e.message : String(e); }
    this.changed();
  }

  private changed(): void { this.stale = true; for (const fn of this.listeners) fn(); }

  private connect(): void {
    let ws: WebSocket;
    expectFeed(`options:${this.coin}`, "options", `${this.coin} options (Deribit)`, () => { this.hangUp(); this.forget(); this.connect(); }, this.d.now());
    try { ws = new this.d.WebSocket(OPTIONS_WS); } catch { this.retry(); return; }
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.subscribed = new Set();
      this.send("subscribe", [`markprice.options.${this.name}`, `deribit_price_index.${this.name}`]);
      this.sync();
    };
    ws.onmessage = (m) => { if (this.ws === ws) this.onMessage(String(m.data)); };
    ws.onclose = () => { if (this.ws === ws) { this.ws = null; this.forget(); this.retry(); } };
  }
  /** After a break the next overview is newer than what the connection sent before. */
  private forget(): void { this.iv.clear(); this.quotes.clear(); this.index = null; this.subscribed = new Set(); this.stale = true; }
  private retry(): void {
    if (this.retryTimer || !this.timer) return;
    this.retryTimer = setTimeout(() => { this.retryTimer = null; if (this.timer) this.connect(); }, Math.min(30_000, 1000 * 2 ** this.retries++));
  }
  private hangUp(): void {
    const ws = this.ws;
    this.ws = null;
    if (ws) { ws.onmessage = null; ws.onclose = null; try { ws.close(); } catch { /* already closed */ } }
  }
  private stop(): void {
    if (this.timer) clearInterval(this.timer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.timer = this.retryTimer = this.stopTimer = null;
    this.hangUp();
    quit(`options:${this.coin}`);
    // Prices of the last visit are not shown as if they were new.
    this.rows = null; this.built = null; this.forget();
  }

  onMessage(raw: string): void {
    const p = (JSON.parse(raw) as Message).params;
    if (!p) return;
    this.lastMessage = this.d.now();
    beat(`options:${this.coin}`, this.lastMessage);
    this.retries = 0;
    if (p.channel.startsWith("markprice.")) {
      for (const m of p.data as { instrument_name: string; iv: number }[]) if (m.iv > 0) {
        // Call and put of one strike have one volatility; the message may name only one of them.
        this.iv.set(m.instrument_name, m.iv);
        this.iv.set(m.instrument_name.slice(0, -1) + (m.instrument_name.endsWith("C") ? "P" : "C"), m.iv);
      }
    } else if (p.channel.startsWith("deribit_price_index.")) {
      const v = (p.data as { price: number }).price;
      if (v > 0) { this.index = v; this.indexAt = this.d.now(); }
    } else if (p.channel.startsWith("quote.")) {
      const q = p.data as { instrument_name: string; best_bid_price: number | null; best_ask_price: number | null };
      this.quotes.set(q.instrument_name, { bid: q.best_bid_price || null, ask: q.best_ask_price || null });
    }
    this.changed();
  }
}

const feeds = new Map<string, OptionFeed>();
export function optionFeed(coin: string): OptionFeed {
  let f = feeds.get(coin);
  if (!f) { f = new OptionFeed(coin); feeds.set(coin, f); }
  return f;
}

// ---- volatility index ---------------------------------------------------------------------------

export interface Day { time: number; value: number }
const volatility = new Map<string, { at: number; data: Promise<Day[]> }>();
/** DVOL by the hour over the past days, in percent. Only for BTC and ETH. */
export async function dvolHours(coin: "BTC" | "ETH", hours: number): Promise<Day[]> {
  const r = await deribit<{ data: number[][] }>(`get_volatility_index_data?currency=${coin}&start_timestamp=${Date.now() - hours * 3_600_000}&end_timestamp=${Date.now()}&resolution=3600`);
  return r.data.map((d) => ({ time: d[0]! / 1000, value: d[4]! })).sort((a, b) => a.time - b.time);
}
/** DVOL at the end of each day (UTC) since March 2021, in percent; today's newest value last. Only for BTC and ETH. */
export function dvol(coin: "BTC" | "ETH"): Promise<Day[]> {
  const have = volatility.get(coin);
  if (have && Date.now() - have.at < 600_000) return have.data;
  const load = async () => {
    const days = new Map<number, number>();
    let end = Date.now();
    for (let n = 0; n < 6; n++) {
      const r = await deribit<{ data: number[][]; continuation: number | null }>(`get_volatility_index_data?currency=${coin}&start_timestamp=${Date.UTC(2021, 2, 24)}&end_timestamp=${end}&resolution=1D`);
      for (const d of r.data) days.set(d[0]! / 1000, d[4]!);
      if (!r.continuation || !r.data.length) break;
      end = r.continuation;
    }
    return [...days].sort((a, b) => a[0] - b[0]).map(([time, value]) => ({ time, value }));
  };
  const data = load();
  volatility.set(coin, { at: Date.now(), data });
  data.catch(() => volatility.delete(coin));
  return data;
}
