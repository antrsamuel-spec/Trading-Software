/**
 * The bar that is still forming, updated with every trade (D-099). Display only: backtests never see it (D-021).
 *
 * One WebSocket per market and timeframe carries Binance's own candle (`kline`, about four a second, the
 * authority for open, high, low and volume) and every aggregated trade (moves the close in between).
 * Its mark price comes every second even when nobody trades, as with a stock at night: that keeps the badge honest (F-114).
 * A REST call fills the bars between the loaded history and now, again after each reconnection.
 */
import { baseOf, NATIVE, nextStart, secondsOf, startOf } from "../chart/intervals";
import { beat, expectFeed, quit } from "./health";
import { meteredFetch } from "./budget";
import { heartbeat, STREAM_HOST, type FeedDeps } from "./feed";
import { convert, type Kline as Row } from "./splits";

export interface LiveBar { time: number; open: number; high: number; low: number; close: number; volume: number; closed: boolean }

export const INTERVAL_S: Record<string, number> = { "1m": 60, "3m": 180, "5m": 300, "15m": 900, "30m": 1800, "1h": 3600, "2h": 7200, "4h": 14400, "6h": 21600, "12h": 43200, "1d": 86400, "1w": 604800, "1M": 2678400 };
export const CANDLES_URL = (s: string, i: string) => `${STREAM_HOST}/market/stream?streams=${s.toLowerCase()}@kline_${i}/${s.toLowerCase()}@aggTrade/${heartbeat(s)}`;
export const KLINES_URL = (s: string, i: string, limit: number) => `https://fapi.binance.com/fapi/v1/klines?symbol=${s.toUpperCase()}&interval=${i}&limit=${limit}`;
const SEED_BARS = 200;
const GRACE_MS = 20_000;
/** A seed that failed is tried again after this long. */
const SEED_RETRY_MS = 10_000;
/** Binance's REST candles are complete only about 3 s after the close (F-071). */
const SETTLE_MS = 6_000;
/** No message for this long: the picture is not live. */
export const SILENT_MS = 10_000;

interface Kline { t: number; o: string; h: string; l: string; c: string; v: string; x: boolean }
interface Msg { e: string; E: number; k?: Kline; p?: string; q?: string; T?: number }

const deps = (): FeedDeps => ({ WebSocket: globalThis.WebSocket, fetch: meteredFetch, now: () => Date.now() });

export class CandleFeed {
  /** Ascending; the last one is still forming unless `closed`. */
  readonly bars = new Map<number, LiveBar>();
  state: "connecting" | "live" | "reconnecting" | "stopped" = "stopped";
  lastMessage = 0;
  /** Local clock minus exchange time of the newest message (ms): network delay plus the difference between the clocks. */
  delay = 0;
  seeded = false;
  /** Bars whose final values came from the stream */
  private final = new Set<number>();
  readonly step: number;
  private lastTrade = { T: 0, p: NaN };
  private ws: WebSocket | null = null;
  private listeners = new Set<() => void>();
  /** For a typed timeframe: the shorter candles it is made of, and how to stop listening to them. */
  private from: CandleFeed | null = null;
  private release: (() => void) | null = null;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private seedTimer: ReturnType<typeof setTimeout> | null = null;
  private retries = 0;
  private gen = 0;

  constructor(readonly symbol: string, readonly interval: string, private d: FeedDeps = deps()) {
    this.step = secondsOf(interval) ?? 60;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    if (this.stopTimer) { clearTimeout(this.stopTimer); this.stopTimer = null; }
    if (this.state === "stopped") this.start();
    return () => {
      this.listeners.delete(fn);
      if (!this.listeners.size && !this.stopTimer) this.stopTimer = setTimeout(() => this.stop(), GRACE_MS);
    };
  }

  private get healthId(): string { return `candles:${this.symbol}:${this.interval}`; }

  /** Messages stopped arriving, or the connection is down. */
  silent(): boolean {
    if (this.from) return this.from.silent();
    return this.state !== "live" || this.d.now() - this.lastMessage > SILENT_MS;
  }

  start(): void {
    const gen = ++this.gen;
    this.close();
    if (!NATIVE.includes(this.interval)) { this.follow(); return; }
    this.state = "connecting";
    expectFeed(this.healthId, "candles", `${this.symbol.toUpperCase()} ${this.interval} candles`, () => this.start(), this.d.now());
    let ws: WebSocket;
    try { ws = new this.d.WebSocket(CANDLES_URL(this.symbol, this.interval)); } catch { this.reconnect(); return; }
    this.ws = ws;
    ws.onmessage = (m) => { if (gen === this.gen) this.onMessage(m.data as string); };
    ws.onclose = () => { if (gen === this.gen) this.reconnect(); };
    void this.seed(gen);
  }

  stop(): void {
    this.stopTimer = null;
    this.gen += 1;
    for (const t of [this.retryTimer, this.seedTimer]) if (t) clearTimeout(t);
    this.retryTimer = this.seedTimer = null;
    this.close();
    this.release?.(); this.release = null; this.from = null;
    quit(this.healthId);
    this.state = "stopped";
    this.bars.clear();
    this.final.clear();
    this.seeded = false;
    this.lastTrade = { T: 0, p: NaN };
  }

  onMessage(raw: string): void {
    const outer = JSON.parse(raw) as { data?: Msg } & Msg;
    const m = outer.data ?? outer;
    const now = this.d.now();
    if (!Number.isFinite(m.E)) return;
    this.lastMessage = now;
    beat(this.healthId, now, m.E);
    this.delay = now - m.E;
    this.retries = 0;
    const began = this.state !== "live";
    this.state = "live";
    if (m.e === "markPriceUpdate") { if (began) this.emit(); return; }
    if (m.e === "kline" && m.k) this.onKline(m.k, m.E);
    else if (m.e === "aggTrade") this.onTrade(Number(m.p), Number(m.q), m.T!);
    this.emit();
  }

  /** No stream of its own: the exchange's shorter candles, added up. */
  private follow(): void {
    this.release?.();
    const from = candleFeed(this.symbol, baseOf(this.interval));
    this.from = from;
    this.state = "connecting";
    this.release = from.subscribe(() => {
      this.bars.clear();
      for (const b of merged(from.bars, this.interval)) this.bars.set(b.time, b);
      this.state = from.state;
      this.lastMessage = from.lastMessage;
      this.delay = from.delay;
      this.seeded = from.seeded;
      this.emit();
    });
  }

  private newest(): number {
    let t = -1;
    for (const k of this.bars.keys()) if (k > t) t = k;
    return t;
  }

  private onKline(k: Kline, eventTime: number): void {
    const bar: LiveBar = { time: k.t / 1000, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v, closed: k.x };
    // A trade newer than this candle message has already moved the price.
    const t = this.lastTrade;
    if (!k.x && t.T > eventTime && t.T < k.t + this.step * 1000) {
      bar.close = t.p; bar.high = Math.max(bar.high, t.p); bar.low = Math.min(bar.low, t.p);
    }
    this.bars.set(bar.time, bar);
    if (k.x) this.final.add(bar.time);
    while (this.bars.size > SEED_BARS * 2) this.bars.delete(this.bars.keys().next().value!);
  }

  private onTrade(p: number, q: number, T: number): void {
    if (!(T >= this.lastTrade.T) || !(p > 0)) return;
    this.lastTrade = { T, p };
    const time = startOf(T / 1000, this.interval);
    const bar = this.bars.get(time);
    if (bar?.closed) return;
    if (bar) { bar.close = p; bar.high = Math.max(bar.high, p); bar.low = Math.min(bar.low, p); return; }
    // First trade of a new bar: shown at once, replaced by Binance's candle within a quarter of a second.
    if (this.bars.size && time > this.newest()) this.bars.set(time, { time, open: p, high: p, low: p, close: p, volume: q, closed: false });
  }

  private async seed(gen: number): Promise<void> {
    try {
      const res = await this.d.fetch(KLINES_URL(this.symbol, this.interval, SEED_BARS));
      if (!res.ok) throw new Error(String(res.status));
      const rows = convert(this.symbol.toUpperCase(), this.step * 1000, (await res.json()) as Row[]) as [number, string, string, string, string, string, number][];
      if (gen !== this.gen) return;
      const now = this.d.now() - this.delay;
      const newest = this.newest();
      for (const r of rows) {
        const time = r[0] / 1000;
        // The stream's own version of the newest bar, and any final one, is at least as good as this answer.
        if (time === newest || this.final.has(time)) continue;
        this.bars.set(time, { time, open: +r[1], high: +r[2], low: +r[3], close: +r[4], volume: +r[5], closed: r[6] < now });
      }
      const sorted = [...this.bars.entries()].sort((a, b) => a[0] - b[0]);
      this.bars.clear();
      for (const [t, b] of sorted) this.bars.set(t, b);
      this.seeded = true;
      this.emit();
      // A bar that closed moments ago may still be incomplete in this answer: ask once more when it has settled.
      if (rows.some((r) => r[6] < now && now - r[6] < SETTLE_MS && !this.final.has(r[0] / 1000))) {
        this.seedTimer = setTimeout(() => { if (gen === this.gen) void this.seed(gen); }, SETTLE_MS);
      }
    } catch {
      if (gen === this.gen) this.seedTimer = setTimeout(() => { if (gen === this.gen) void this.seed(gen); }, SEED_RETRY_MS);
    }
  }

  private reconnect(): void {
    if (this.retryTimer || this.state === "stopped") return;
    this.close();
    this.gen += 1;
    this.state = "reconnecting";
    // Bars may have been missed: they are filled again before the chart continues.
    this.seeded = false;
    this.emit();
    const wait = Math.min(30_000, 1000 * 2 ** this.retries++);
    this.retryTimer = setTimeout(() => { this.retryTimer = null; this.start(); }, wait);
  }

  private close(): void {
    if (!this.ws) return;
    this.ws.onclose = null; this.ws.onmessage = null;
    try { this.ws.close(); } catch { /* already closed */ }
    this.ws = null;
  }

  private emit(): void { for (const fn of this.listeners) fn(); }
}

/**
 * Live bars that continue the loaded history, oldest first: from the history's last bar (replaced, it may be
 * provisional) to the newest one. Empty if a bar is missing in between or the bars do not line up, so a gap
 * is never drawn over.
 */
export function continuing(bars: ReadonlyMap<number, LiveBar>, lastTime: number, step: number | ((time: number) => number)): LiveBar[] {
  const after = typeof step === "number" ? (time: number) => time + step : step;
  const out: LiveBar[] = [];
  let t = lastTime;
  if (!bars.has(t)) t = after(t);
  for (let b = bars.get(t); b; b = bars.get(t)) { out.push(b); t = after(t); }
  if (!out.length) return out;
  let newest = -1;
  for (const k of bars.keys()) if (k > newest) newest = k;
  return out[out.length - 1]!.time === newest ? out : [];
}

/** Shorter candles added up into longer ones. A candle whose first part is missing is left out. */
export function merged(bars: ReadonlyMap<number, LiveBar>, interval: string): LiveBar[] {
  const out: LiveBar[] = [];
  let skip = -1;
  for (const [time, b] of [...bars].sort((a, c) => a[0] - c[0])) {
    const start = startOf(time, interval), last = out[out.length - 1];
    if (start === skip) continue;
    if (last?.time === start) {
      last.high = Math.max(last.high, b.high); last.low = Math.min(last.low, b.low); last.close = b.close;
      last.volume += b.volume; last.closed = b.closed && time + secondsOf(baseOf(interval))! >= nextStart(start, interval);
    } else if (time !== start) skip = start;
    else out.push({ ...b, time: start, closed: b.closed && time + secondsOf(baseOf(interval))! >= nextStart(start, interval) });
  }
  return out;
}

const feeds = new Map<string, CandleFeed>();

/** The shared feed of a market and timeframe. */
export function candleFeed(symbol: string, interval: string): CandleFeed {
  const key = `${symbol}:${interval}`;
  let f = feeds.get(key);
  if (!f) { f = new CandleFeed(symbol, interval); feeds.set(key, f); }
  return f;
}

// For scripts/ui_check.mjs, which compares finished live candles with Binance's own.
if (typeof window !== "undefined") {
  (window as unknown as { __liveBars: (key: string) => LiveBar[] }).__liveBars = (key) => [...(feeds.get(key)?.bars.values() ?? [])];
}
