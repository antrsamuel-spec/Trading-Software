/**
 * Every market at once, live (D-123): price, change, range, volume, mark price and funding of all perpetuals, for
 * the watchlist, the rankings and the description page. One request each fills the list, one connection keeps it
 * moving. Open only while a panel shows it.
 */
import { beat, expectFeed, quit } from "./health";
import { meteredFetch } from "./budget";
import { STREAM_HOST, type FeedDeps } from "./feed";
import { convertDay, splitsOf } from "./splits";

export const ALL_URL = `${STREAM_HOST}/market/stream?streams=!ticker@arr/!markPrice@arr`;
const REST = "https://fapi.binance.com/fapi/v1";
const SILENT_MS = 15_000, GRACE_MS = 20_000;

export interface MarketRow {
  price: number;
  /** Share over 24 hours: 0.01 = 1 % */
  change: number;
  high: number;
  low: number;
  /** In dollars, 24 hours */
  volume: number;
  trades: number;
  mark: number | null;
  index: number | null;
  funding: number | null;
  nextFunding: number | null;
  time: number;
}
interface Wire { e?: string; s?: string; symbol?: string; [key: string]: unknown }
const num = (v: unknown): number | null => {
  const n = Number(v);
  return v !== undefined && v !== null && v !== "" && Number.isFinite(n) ? n : null;
};

export class AllMarkets {
  readonly rows = new Map<string, MarketRow>();
  lastMessage = 0;
  private ws: WebSocket | null = null;
  private listeners = new Set<() => void>();
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private retries = 0;
  private gen = 0;
  private running = false;

  constructor(private d: FeedDeps = { WebSocket: globalThis.WebSocket, fetch: meteredFetch, now: () => Date.now() }) {}

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    if (this.stopTimer) { clearTimeout(this.stopTimer); this.stopTimer = null; }
    if (!this.running) { this.running = true; this.start(); }
    return () => {
      this.listeners.delete(fn);
      if (!this.listeners.size) this.stopTimer ??= setTimeout(() => this.stop(), GRACE_MS);
    };
  }

  /** No message for a while: the numbers on screen are not live. */
  silent(): boolean { return this.d.now() - this.lastMessage > SILENT_MS; }

  private start(): void {
    const gen = ++this.gen;
    expectFeed("all", "prices", "All markets (Binance)", () => { this.close(); this.start(); }, this.d.now());
    void this.seed(gen);
    let ws: WebSocket;
    try { ws = new this.d.WebSocket(ALL_URL); } catch { this.retry(gen); return; }
    this.ws = ws;
    ws.onmessage = (m) => { if (gen === this.gen) { this.retries = 0; this.onMessage(String(m.data)); } };
    ws.onclose = () => { if (gen === this.gen) this.retry(gen); };
  }

  private stop(): void {
    this.stopTimer = null;
    this.running = false;
    this.gen++;
    if (this.retryTimer) { clearTimeout(this.retryTimer); this.retryTimer = null; }
    this.close();
    // Prices from before must not look current when a panel opens again.
    this.rows.clear();
    this.lastMessage = 0;
    quit("all");
  }

  private close(): void {
    if (!this.ws) return;
    this.ws.onclose = null; this.ws.onmessage = null;
    try { this.ws.close(); } catch { /* already closed */ }
    this.ws = null;
  }

  private retry(gen: number): void {
    if (gen !== this.gen || this.retryTimer) return;
    this.close();
    this.retryTimer = setTimeout(() => { this.retryTimer = null; if (gen === this.gen) this.start(); }, Math.min(30_000, 1000 * 2 ** this.retries++));
  }

  private async seed(gen: number): Promise<void> {
    const get = async (path: string): Promise<Wire[]> => {
      try {
        const r = await this.d.fetch(`${REST}/${path}`);
        return r.ok ? (await r.json()) as Wire[] : [];
      } catch { return []; }   // the live connection fills the list by itself, a little later
    };
    const [tickers, marks] = await Promise.all([get("ticker/24hr"), get("premiumIndex")]);
    if (gen !== this.gen) return;
    for (const t of tickers) {
      const time = num(t.closeTime) ?? 0, have = this.rows.get(String(t.symbol));
      if (!have || have.time < time) {
        this.ticker(String(t.symbol), [t.lastPrice, t.priceChangePercent, t.highPrice, t.lowPrice, t.quoteVolume, t.count], time);
      }
    }
    for (const m of marks) this.markOf(String(m.symbol), [m.markPrice, m.indexPrice, m.lastFundingRate, m.nextFundingTime]);
    this.emit();
  }

  onMessage(raw: string): void {
    const data = (JSON.parse(raw) as { data?: Wire[] }).data;
    if (!Array.isArray(data)) return;
    this.lastMessage = this.d.now();
    beat("all", this.lastMessage);
    for (const x of data) {
      if (x.e === "24hrTicker") this.ticker(x.s!, [x.c, x.P, x.h, x.l, x.q, x.n], num(x.E) ?? 0);
      else if (x.e === "markPriceUpdate") this.markOf(x.s!, [x.p, x.i, x.r, x.T]);
    }
    this.emit();
  }

  private ticker(s: string, values: unknown[], time: number): void {
    const [price, percent, high, low, volume, trades] = values.map(num);
    if (!price || price < 0 || percent == null) return;
    const old = this.rows.get(s), row = { price, change: percent / 100, high: high ?? price, low: low ?? price };
    if (splitsOf(s).length) {   // for a day after a split the exchange compares with the old price (D-146)
      row.change = price / convertDay(s, price, price / (1 + row.change), time) - 1;
      row.high = convertDay(s, price, row.high, time); row.low = convertDay(s, price, row.low, time);
    }
    this.rows.set(s, { mark: old?.mark ?? null, index: old?.index ?? null, funding: old?.funding ?? null, nextFunding: old?.nextFunding ?? null,
      ...row, volume: volume ?? 0, trades: trades ?? 0, time });
  }

  private markOf(s: string, values: unknown[]): void {
    const row = this.rows.get(s), [mark, index, funding, next] = values.map(num);
    // Contracts without funding report a next payment at 0.
    if (row) this.rows.set(s, { ...row, mark: mark ?? null, index: index ?? null, funding: next ? funding ?? null : null, nextFunding: next || null });
  }

  private emit(): void { for (const fn of this.listeners) fn(); }
}

let shared: AllMarkets | null = null;
export const allMarkets = (): AllMarkets => (shared ??= new AllMarkets());
