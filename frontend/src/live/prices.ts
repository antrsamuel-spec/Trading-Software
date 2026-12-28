/**
 * Live prices for the top bar and the browser tab (D-107): every trade as it happens, and Binance's mini-ticker
 * (every 2 to 3 seconds) for the change over 24 hours (D-123). One connection for every market shown; it follows the list.
 */
import { beat, expectFeed, quit } from "./health";
import { meteredFetch } from "./budget";
import { heartbeat, STREAM_HOST, type FeedDeps } from "./feed";
import { loadTickers } from "./tickers24h";

export interface Quote { price: number; open24h: number; time: number }

export const PRICES_URL = (symbols: string[]) =>
  `${STREAM_HOST}/market/stream?streams=${symbols.flatMap((s) => [`${s.toLowerCase()}@miniTicker`, `${s.toLowerCase()}@aggTrade`]).concat(symbols.slice(0, 1).map(heartbeat)).join("/")}`;
const SILENT_MS = 15_000;
/** A market nobody trades sends no price: after this long its last one is asked for (F-114). */
const QUIET_MS = 3000;

export class PriceBoard {
  readonly quotes = new Map<string, Quote>();
  private wanted: string[] = [];
  /** Markets each user of the board asked for (the top bar, the alarms); the connection carries all of them. */
  private owners = new Map<string, string[]>();
  private ws: WebSocket | null = null;
  private listeners = new Set<() => void>();
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private quietTimer: ReturnType<typeof setTimeout> | null = null;
  private retries = 0;
  private gen = 0;
  lastMessage = 0;

  constructor(private d: FeedDeps = { WebSocket: globalThis.WebSocket, fetch: meteredFetch, now: () => Date.now() }) {}

  /** Binance symbols such as BTCUSDT for one user of the board; connects again only when the combined list changes. */
  watch(symbols: string[], owner = "strip"): void {
    if (symbols.length) this.owners.set(owner, symbols); else this.owners.delete(owner);
    const next = [...new Set([...this.owners.values()].flat())].sort();
    if (next.join() === this.wanted.join()) return;
    this.wanted = next;
    this.connect();
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  /** No message for a while: the prices on screen are not live. */
  silent(): boolean { return this.d.now() - this.lastMessage > SILENT_MS; }

  stop(owner?: string): void {
    if (owner) { this.watch([], owner); return; }
    this.owners.clear(); this.wanted = []; this.connect();
  }

  private connect(): void {
    const gen = ++this.gen;
    for (const t of [this.retryTimer, this.quietTimer]) if (t) clearTimeout(t);
    this.retryTimer = this.quietTimer = null;
    this.close();
    if (!this.wanted.length) { quit("prices"); return; }
    expectFeed("prices", "prices", "Prices (Binance)", () => this.connect(), this.d.now());
    let ws: WebSocket;
    try { ws = new this.d.WebSocket(PRICES_URL(this.wanted)); } catch { this.retry(gen); return; }
    this.ws = ws;
    ws.onmessage = (m) => { if (gen === this.gen) { this.retries = 0; this.onMessage(String(m.data)); } };
    ws.onclose = () => { if (gen === this.gen) this.retry(gen); };
    if (this.wanted.some((s) => !this.quotes.has(s))) this.quietTimer = setTimeout(() => { this.quietTimer = null; void this.fillQuiet(gen); }, QUIET_MS);
  }

  /** The last price of markets that sent none, stamped 0 so that every later message replaces it. */
  private async fillQuiet(gen: number): Promise<void> {
    if (this.wanted.every((s) => this.quotes.has(s))) return;
    const tickers = await loadTickers(this.d.fetch, this.d.now());
    if (gen !== this.gen) return;
    for (const s of this.wanted) { const t = tickers.get(s); if (t && !this.quotes.has(s)) this.quotes.set(s, { price: t.price, open24h: t.price / (1 + t.change), time: 0 }); }
    for (const fn of this.listeners) fn();
  }

  private retry(gen: number): void {
    if (gen !== this.gen || this.retryTimer) return;
    this.retryTimer = setTimeout(() => { this.retryTimer = null; if (gen === this.gen) this.connect(); }, Math.min(30_000, 1000 * 2 ** this.retries++));
  }

  private close(): void {
    if (!this.ws) return;
    this.ws.onclose = null; this.ws.onmessage = null;
    try { this.ws.close(); } catch { /* already closed */ }
    this.ws = null;
  }

  onMessage(raw: string): void {
    const m = (JSON.parse(raw) as { data?: { e?: string; s?: string; c?: string; o?: string; p?: string; E?: number; T?: number } }).data;
    if (m) beat("prices", this.d.now(), m.E);
    if (m?.e === "aggTrade") {
      const q = this.quotes.get(m.s!), p = Number(m.p), t = m.T ?? 0;
      this.lastMessage = this.d.now();
      // The 24-hour change needs the mini-ticker first; a late trade never replaces a newer price.
      if (!q || !(p > 0) || t < q.time) return;
      this.quotes.set(m.s!, { ...q, price: p, time: t });
      for (const fn of this.listeners) fn();
      return;
    }
    if (m?.e === "markPriceUpdate") { this.lastMessage = this.d.now(); return; }
    const price = Number(m?.c), open = Number(m?.o);
    if (m?.e !== "24hrMiniTicker" || !m.s || !(price > 0) || !(open > 0)) return;
    this.lastMessage = this.d.now();
    // The summary is a little older than the newest trade: it must not move the price back.
    const q = this.quotes.get(m.s), time = m.E ?? this.lastMessage;
    this.quotes.set(m.s, q && q.time > time ? { ...q, open24h: open } : { price, open24h: open, time });
    for (const fn of this.listeners) fn();
  }
}

let shared: PriceBoard | null = null;
export const priceBoard = (): PriceBoard => (shared ??= new PriceBoard());
