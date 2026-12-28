/**
 * Live footprint (D-109): the server's footprint is the starting point, and every trade from Binance's
 * aggregated-trade stream that came after it is added to the bars in the browser, so the newest candle
 * fills in tick by tick instead of on each reload.
 *
 * The join: the server says up to which moment its bars hold every trade (`covered_until_ms`) and, when the
 * last of them came from the live feed, its aggregated-trade id. A stream trade counts only if it is newer
 * (by id when known, else by time), so no trade is counted twice. The live stream merges fills the same way
 * as the free REST feed, so live bars stay marked approximate.
 *
 * The maths copies src/tradinglab/orderflow/footprint.py: rows are floor(price ticks / ticks per row),
 * quantities are counted in whole quantity steps, POC ties go to the row nearest the bar's middle and then
 * to the lower row, and cumulative delta restarts at UTC midnight.
 */
import { beat as heardFrom, expectFeed, gap, quit } from "./health";
import { meteredFetch } from "./budget";
import type { FootprintBar, FootprintLevel } from "../api";
import { TRADES_URL, type FeedDeps } from "./feed";

export interface LiveTrade {
  /** Aggregated trade id */
  id: number;
  /** Exchange time, ms */
  t: number;
  p: number;
  q: number;
  /** true = a seller hit the bid */
  sell: boolean;
  /** Fills merged into this trade */
  fills: number;
}

export interface LiveJoin { covered_until_ms: number; last_trade_id: number | null }

export interface MergeSpec {
  intervalSec: number;
  rowSize: number;
  tick: number;
  qtyStep: number;
}

const DAY_SEC = 86_400;

/** Trades the server's bars do not hold yet. */
export function afterJoin(trades: readonly LiveTrade[], join: LiveJoin): LiveTrade[] {
  return join.last_trade_id != null
    ? trades.filter((t) => t.id > join.last_trade_id!)
    : trades.filter((t) => t.t >= join.covered_until_ms);
}

interface Work {
  time: number;
  open: number; high: number; low: number; close: number;   // in ticks
  trades: number;
  exact: boolean;
  rows: Map<number, { ask: number; bid: number; unknown: number }>;   // units of qtyStep
  from?: number;
}

/** Add trades (oldest first) to the bars; returns new bars, the input is not changed. */
export function mergeTrades(bars: readonly FootprintBar[], trades: readonly LiveTrade[], spec: MergeSpec): FootprintBar[] {
  if (!trades.length) return [...bars];
  const rowsPer = Math.max(1, Math.round(spec.rowSize / spec.tick));
  const ticks = (price: number) => Math.round(price / spec.tick);
  const units = (qty: number) => Math.round(qty / spec.qtyStep);
  const byTime = new Map<number, Work | FootprintBar>(bars.map((b) => [b.time, b]));

  const work = (time: number): Work => {
    const have = byTime.get(time);
    if (have && "rows" in have) return have;
    const w: Work = have
      ? {
          time, open: ticks(have.open), high: ticks(have.high), low: ticks(have.low), close: ticks(have.close),
          trades: have.trades, exact: false, from: have.cumulative_from,
          rows: new Map(have.levels.map((l) => [Math.round(ticks(l.price) / rowsPer),
            { ask: units(l.ask), bid: units(l.bid), unknown: units(l.unknown) }])),
        }
      : { time, open: NaN, high: -Infinity, low: Infinity, close: NaN, trades: 0, exact: false, rows: new Map() };
    byTime.set(time, w);
    return w;
  };

  for (const t of trades) {
    const time = Math.floor(t.t / 1000 / spec.intervalSec) * spec.intervalSec;
    const w = work(time);
    const pt = ticks(t.p);
    if (Number.isNaN(w.open)) w.open = pt;
    w.high = Math.max(w.high, pt);
    w.low = Math.min(w.low, pt);
    w.close = pt;
    w.trades += t.fills;
    const row = Math.floor(pt / rowsPer);
    const cell = w.rows.get(row) ?? { ask: 0, bid: 0, unknown: 0 };
    if (t.sell) cell.bid += units(t.q); else cell.ask += units(t.q);
    w.rows.set(row, cell);
  }

  const qty = (u: number) => Number((u * spec.qtyStep).toFixed(9));
  const price = (tk: number) => Number((tk * spec.tick).toFixed(10));
  const lastTradeSec = trades[trades.length - 1]!.t / 1000;
  const out: FootprintBar[] = [];
  // The total starts again at midnight UTC and where the engine says it does (after a hole); live bars carry it on.
  let running = 0, day: number | null = null, from = 0;
  const count = (today: number, own: number | undefined, delta: number) => {
    const next = own ?? (today === day ? from : today * DAY_SEC);
    if (today !== day || next !== from) { running = 0; day = today; from = next; }
    running += delta;
  };
  for (const time of [...byTime.keys()].sort((a, b) => a - b)) {
    const item = byTime.get(time)!;
    const today = Math.floor(time / DAY_SEC);
    if (!("rows" in item)) {
      // Untouched server bar: keep it, but carry the running delta from the bars before it.
      count(today, item.cumulative_from, units(item.delta));
      out.push({ ...item, cumulative_delta: qty(running), cumulative_from: from, complete: item.complete || time + spec.intervalSec <= lastTradeSec });
      continue;
    }
    const rows = [...item.rows.entries()].sort((a, b) => b[0] - a[0]);
    const mid = (item.high + item.low) / 2;
    let poc = rows[0]![0], best = -1, bestDist = Infinity;
    for (const [row, c] of rows) {
      const total = c.ask + c.bid + c.unknown;
      const dist = Math.abs(row * rowsPer + (rowsPer - 1) / 2 - mid);
      if (total > best || (total === best && (dist < bestDist || (dist === bestDist && row < poc)))) {
        poc = row; best = total; bestDist = dist;
      }
    }
    let ask = 0, bid = 0, unknown = 0;
    const levels: FootprintLevel[] = rows.map(([row, c]) => {
      ask += c.ask; bid += c.bid; unknown += c.unknown;
      return { price: price(row * rowsPer), bid: qty(c.bid), ask: qty(c.ask), unknown: qty(c.unknown),
        delta: qty(c.ask - c.bid), total: qty(c.ask + c.bid + c.unknown) };
    });
    count(today, item.from, ask - bid);
    out.push({
      time, open: price(item.open), high: price(item.high), low: price(item.low), close: price(item.close),
      volume: qty(ask + bid + unknown), bid: qty(bid), ask: qty(ask), unknown: qty(unknown), delta: qty(ask - bid),
      cumulative_delta: qty(running), cumulative_from: from, poc: price(poc * rowsPer), trades: item.trades,
      // A bar is finished once a trade from a later bar arrived (a quiet market can leave the last one open).
      complete: time + spec.intervalSec <= lastTradeSec,
      exact: item.exact, levels,
    });
  }
  return out;
}

/**
 * The server's bars with every streamed trade after the join added. A bar the server left out, because an older hour
 * of it is still loading, stays out: built from the stream alone it would look complete but hold only the newest trades.
 */
export function liveBars(base: readonly FootprintBar[], count: number, trades: readonly LiveTrade[], join: LiveJoin, spec: MergeSpec): { bars: readonly FootprintBar[]; trades: number } {
  const fresh = afterJoin(trades, join);
  if (!fresh.length) return { bars: base, trades: count };
  const known = new Set(base.map((b) => b.time));
  const use = fresh.filter((t) => {
    const time = Math.floor(t.t / 1000 / spec.intervalSec) * spec.intervalSec;
    return known.has(time) || time * 1000 >= join.covered_until_ms;
  });
  return { bars: mergeTrades(base, use, spec), trades: count + use.length /* merged trades, as the engine counts them */ };
}

interface AggTradeEvent { e?: string; a: number; p: string; q: string; f: number; l: number; T: number; m: boolean }

export function parseAggTrade(raw: string): LiveTrade | null {
  const msg = JSON.parse(raw) as { data?: AggTradeEvent } & Partial<AggTradeEvent>;
  const t = (msg.data ?? msg) as AggTradeEvent;
  if (t.e !== "aggTrade" || !(Number(t.p) > 0) || !(Number(t.q) > 0)) return null;
  return { id: t.a, t: t.T, p: Number(t.p), q: Number(t.q), sell: !!t.m, fills: Math.max(1, (t.l ?? 0) - (t.f ?? 0) + 1) };
}

export type StreamState = "connecting" | "live" | "reconnecting" | "stopped";

/** Keep at most this many trades waiting for the next server reload. */
const MAX_BUFFER = 200_000;
const SILENT_MS = 20_000;

/**
 * Binance's aggregated-trade stream for one market. Holds the trades since it opened; the footprint chart
 * merges those after the server's join point. A jump in trade ids (a dropped connection) sets `gap`, and
 * the chart then reloads from the server, which fills the hole.
 */
export class TradeStream {
  readonly trades: LiveTrade[] = [];
  state: StreamState = "connecting";
  gap = false;
  lastMessage = 0;
  /** The first trade received; anything before it was never seen. */
  private first: LiveTrade | null = null;
  private ws: WebSocket | null = null;
  private lastId = 0;
  private retries = 0;
  private gen = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<() => void>();

  constructor(readonly symbol: string, private d: FeedDeps = { WebSocket: globalThis.WebSocket, fetch: meteredFetch, now: () => Date.now() }) {}

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  silent(): boolean { return this.state !== "live" || this.d.now() - this.lastMessage > SILENT_MS; }

  start(): void {
    const gen = ++this.gen;
    this.close();
    this.state = this.retries ? "reconnecting" : "connecting";
    expectFeed(`tape:${this.symbol}`, "trades", `${this.symbol.toUpperCase()} footprint trades`, () => this.start(), this.d.now());
    let ws: WebSocket;
    try { ws = new this.d.WebSocket(TRADES_URL(this.symbol)); } catch { this.retry(gen); return; }
    this.ws = ws;
    ws.onmessage = (m) => { if (gen === this.gen) this.onMessage(String(m.data)); };
    ws.onclose = () => { if (gen === this.gen) this.retry(gen); };
  }

  stop(): void {
    this.gen++;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.close();
    quit(`tape:${this.symbol}`);
    this.state = "stopped";
  }

  /** True when trades between the server's join point and the stream's first trade were never received. */
  holeBefore(join: LiveJoin): boolean {
    if (!this.first) return false;
    return join.last_trade_id != null ? this.first.id > join.last_trade_id + 1 : this.first.t > join.covered_until_ms;
  }

  /** The server's bars now hold everything up to the join: forget what is older than it. */
  dropBefore(join: LiveJoin): void {
    const keep = afterJoin(this.trades, join);
    this.trades.splice(0, this.trades.length, ...keep);
    this.gap = false;
  }

  onMessage(raw: string): void {
    const t = parseAggTrade(raw), beat = !t && raw.includes('"markPriceUpdate"');
    if (!t && !beat) return;
    const began = this.state !== "live";
    this.retries = 0;
    this.state = "live";
    this.lastMessage = this.d.now();
    heardFrom(`tape:${this.symbol}`, this.lastMessage);
    // Nobody traded, but the connection is alive (F-114).
    if (!t) { if (began) for (const fn of this.listeners) fn(); return; }
    if (t.id <= this.lastId) return;
    if (this.lastId && t.id > this.lastId + 1) { this.gap = true; gap(`tape:${this.symbol}`); }
    this.lastId = t.id;
    this.first ??= t;
    this.trades.push(t);
    if (this.trades.length > MAX_BUFFER) { this.trades.splice(0, MAX_BUFFER / 10); this.gap = true; }
    for (const fn of this.listeners) fn();
  }

  private retry(gen: number): void {
    if (gen !== this.gen || this.retryTimer) return;
    this.state = "reconnecting";
    for (const fn of this.listeners) fn();
    this.retryTimer = setTimeout(() => { this.retryTimer = null; if (gen === this.gen) this.start(); }, Math.min(30_000, 1000 * 2 ** this.retries++));
  }

  private close(): void {
    if (!this.ws) return;
    this.ws.onclose = null; this.ws.onmessage = null;
    try { this.ws.close(); } catch { /* already closed */ }
    this.ws = null;
  }
}
