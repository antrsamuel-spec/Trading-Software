/**
 * Sudden price moves (D-101): prices often jump minutes before the first headline (F-073), so a jump is an alert of its
 * own. Binance's ticker stream, about one price per second for coins, stock contracts and index-fund contracts.
 */
import { meteredFetch } from "../live/budget";
import type { FeedDeps } from "../live/feed";
import { market } from "../providers";

export const COINS = ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "LINK"];
export const STOCKS = ["NVDA", "TSLA", "AAPL", "MSFT", "AMZN", "GOOGL", "META", "AMD", "AVGO", "TSM", "INTC", "COIN", "MSTR", "PLTR"];
export const FUNDS = ["SPY", "QQQ"];
export const WATCHED = [...COINS, ...STOCKS, ...FUNDS];
/** Share of the price, within 60 seconds. Chosen from three weeks of one-minute candles (F-073). */
export const threshold = (c: string) => FUNDS.includes(c) ? 0.01 : COINS.includes(c) ? 0.02 : 0.025;
export const MOVES_URL = market().stream.summaries(WATCHED.map((c) => `${c}USDT`));
const WINDOW_MS = 60_000;
const KEEP_MS = 10 * 60_000;
const COOL_MS = 30 * 60_000;
const SILENT_MS = 20_000;

export interface Move { coin: string; change: number; seconds: number; price: number; time: number }
interface Point { t: number; p: number }

export class MoveWatch {
  lastMessage = 0;
  private prices = new Map<string, Point[]>();
  private started = 0;
  private fired = new Map<string, number>();
  private listeners = new Set<(m: Move) => void>();
  private ws: WebSocket | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private watchdog: ReturnType<typeof setInterval> | null = null;
  private retries = 0;
  private gen = 0;

  constructor(private d: FeedDeps = { WebSocket: globalThis.WebSocket, fetch: meteredFetch, now: () => Date.now() }) {}

  onMove(fn: (m: Move) => void): () => void {
    this.listeners.add(fn);
    if (this.listeners.size === 1) {
      this.connect();
      this.watchdog = setInterval(() => { if (this.ws && this.silent()) this.retry(); }, SILENT_MS);
    }
    return () => {
      this.listeners.delete(fn);
      if (this.listeners.size) return;
      this.gen += 1;
      if (this.retryTimer) clearTimeout(this.retryTimer);
      if (this.watchdog) clearInterval(this.watchdog);
      this.retryTimer = this.watchdog = null;
      this.close();
      this.prices.clear();
    };
  }

  silent(): boolean { return this.d.now() - this.lastMessage > SILENT_MS; }

  /** Change over the last `ms`; null if not watched, not connected, or not watched for that long yet. */
  change(coin: string, ms = KEEP_MS): number | null {
    const l = this.prices.get(coin), last = l?.[l.length - 1], from = this.d.now() - ms;
    if (!l || !last || this.silent() || this.started > from) return null;
    let first = l[0]!;
    for (const x of l) { if (x.t > from) break; first = x; }
    return last.p / first.p - 1;
  }

  private connect(): void {
    const gen = ++this.gen;
    this.close();
    let ws: WebSocket;
    try { ws = new this.d.WebSocket(market().stream.summaries(WATCHED.map((c) => `${c}USDT`))); } catch { this.retry(); return; }
    this.ws = ws;
    ws.onmessage = (m) => { if (gen === this.gen) { this.retries = 0; this.onMessage(String(m.data)); } };
    ws.onclose = () => { if (gen === this.gen) this.retry(); };
  }

  private retry(): void {
    this.gen += 1;
    this.close();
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
    for (const m of market().stream.read(raw)) if (m.kind === "day") this.price(m.symbol.replace(/USDT$/, ""), m.price);
  }

  private price(coin: string, p: number): void {
    if (!coin || !WATCHED.includes(coin) || !(p > 0)) return;
    const t = this.d.now();
    // Nothing from any market: our connection was down, and older prices cannot be compared. A single quiet
    // contract is different: it sends nothing while its price stands still.
    if (t - this.lastMessage > SILENT_MS) { this.prices.clear(); this.started = t; }
    this.lastMessage = t;
    let l = this.prices.get(coin);
    if (!l) { l = []; this.prices.set(coin, l); }
    l.push({ t, p });
    // The first point kept is the price that was valid ten minutes ago.
    while (l.length > 2 && l[1]!.t < t - KEEP_MS) l.shift();
    if (t - (this.fired.get(coin) ?? -Infinity) < COOL_MS) return;
    let far: Point | null = null;
    for (let i = l.length - 2; i >= 0; i--) {
      if (!far || Math.abs(p / l[i]!.p - 1) > Math.abs(p / far.p - 1)) far = l[i]!;
      if (l[i]!.t <= t - WINDOW_MS) break;   // the price that was valid when the window began
    }
    if (!far || Math.abs(p / far.p - 1) < threshold(coin)) return;
    this.fired.set(coin, t);
    const move = { coin, change: p / far.p - 1, seconds: Math.min(60, Math.max(1, Math.round((t - far.t) / 1000))), price: p, time: t };
    for (const fn of this.listeners) fn(move);
  }
}

let shared: MoveWatch | null = null;
export const moveWatch = (): MoveWatch => (shared ??= new MoveWatch());
