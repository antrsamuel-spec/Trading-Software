/**
 * The recorded history of the live order-book heatmap (D-098): one column per half second with the
 * resting quantity per price row, the best bid and ask, and the trades of that half second.
 *
 * Kept in memory only (nothing is written to the browser's storage). Columns older than 15 minutes are
 * merged into 5-second columns; columns older than 4 hours are dropped. About 15 MB per market at most.
 */
import type { LocalBook } from "./orderBook";

export const COLUMN_MS = 500;
export const COARSE_MS = 5_000;
export const FINE_KEEP_MS = 15 * 60_000;
export const KEEP_MS = 4 * 3_600_000;
/** Rows stored on each side of the mid price. */
export const HALF_ROWS = 400;

export interface Column {
  /** Start (ms, exchange clock) and length */
  t: number;
  dt: number;
  /** Row index of qty[0]; row r covers prices [r * rowSize, (r + 1) * rowSize) */
  lo: number;
  /** Resting quantity (coins) per row, bids and asks together */
  qty: Float32Array;
  /** Best bid and ask at the end of the column (NaN if unknown) */
  bid: number;
  ask: number;
  /** Price range covered by the last full snapshot: outside it only levels that changed since are known */
  coverLo: number;
  coverHi: number;
  /** Aggressive buying and selling (coins) and sum of price x quantity, for the average price */
  buy: number;
  sell: number;
  buyPx: number;
  sellPx: number;
}

interface TradeSums { buy: number; sell: number; buyPx: number; sellPx: number }

/** A row size of about 0.002 % of the price on a 1-2-2.5-5 scale, at least one tick. */
export function niceRow(price: number, tick: number): number {
  const target = Math.max(price * 2e-5, tick);
  const mag = 10 ** Math.floor(Math.log10(target));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= target - 1e-12) ?? 10 * mag;
  return Math.max(tick, Math.round(Math.ceil(step / tick - 1e-9) * tick * 1e10) / 1e10);
}

export class HeatStore {
  readonly columns: Column[] = [];
  private trades = new Map<number, TradeSums>();
  /** Start of the column being collected */
  openT = 0;

  /** How long columns are kept: longer once recorded history was read in (item 4). */
  keepMs = KEEP_MS;
  /** Whether some columns came from the user's recorder. */
  recorded = false;

  constructor(readonly rowSize: number) {}

  rowOf(price: number): number {
    return Math.floor(price / this.rowSize + 1e-9);
  }

  /** An aggressive trade: `buyerMaker` true means the seller hit the bid (a sell). */
  addTrade(price: number, qty: number, buyerMaker: boolean, time: number): void {
    const t = Math.floor(time / COLUMN_MS) * COLUMN_MS;
    const last = this.columns[this.columns.length - 1];
    // A trade that arrives after its column was closed still belongs to it.
    const target: TradeSums | undefined = last && last.t === t ? last : undefined;
    const sums = target ?? this.trades.get(t) ?? { buy: 0, sell: 0, buyPx: 0, sellPx: 0 };
    if (buyerMaker) { sums.sell += qty; sums.sellPx += price * qty; } else { sums.buy += qty; sums.buyPx += price * qty; }
    if (!target) this.trades.set(t, sums);
  }

  /**
   * Close every column that has ended by `now` (ms, exchange clock) with the book as it is now.
   * After a long pause (a hidden browser tab) the missing columns stay missing rather than repeated.
   */
  tick(now: number, book: LocalBook, coverLo: number, coverHi: number): number {
    let closed = 0;
    if (!this.openT) this.openT = Math.floor(now / COLUMN_MS) * COLUMN_MS;
    if (now - this.openT > 4 * COLUMN_MS) this.openT = Math.floor(now / COLUMN_MS) * COLUMN_MS - COLUMN_MS;
    while (this.openT + COLUMN_MS <= now) {
      if (book.synced) {
        this.columns.push(this.snapshot(this.openT, book, coverLo, coverHi));
        closed += 1;
      }
      this.trades.delete(this.openT);
      this.openT += COLUMN_MS;
    }
    for (const t of this.trades.keys()) if (t < this.openT - 10 * COLUMN_MS) this.trades.delete(t);
    if (closed) this.compact(now);
    return closed;
  }

  /** Index of the column containing time t, or -1. */
  find(t: number): number {
    const c = this.columns;
    let lo = 0, hi = c.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const col = c[mid]!;
      if (t < col.t) hi = mid - 1;
      else if (t >= col.t + col.dt) lo = mid + 1;
      else return mid;
    }
    return -1;
  }

  /** First index of a column ending after t. */
  firstAfter(t: number): number {
    const c = this.columns;
    let lo = 0, hi = c.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (c[mid]!.t + c[mid]!.dt <= t) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  private snapshot(t: number, book: LocalBook, coverLo: number, coverHi: number): Column {
    const bid = book.bestBid() ?? NaN, ask = book.bestAsk() ?? NaN;
    const mid = Number.isFinite(bid) && Number.isFinite(ask) ? (bid + ask) / 2 : Number.isFinite(bid) ? bid : ask;
    const lo = this.rowOf(mid) - HALF_ROWS;
    const qty = new Float32Array(2 * HALF_ROWS + 1);
    for (const side of [book.bids, book.asks]) {
      for (const [p, q] of side) {
        const i = this.rowOf(p) - lo;
        if (i >= 0 && i < qty.length) qty[i]! += q;
      }
    }
    const s = this.trades.get(t) ?? { buy: 0, sell: 0, buyPx: 0, sellPx: 0 };
    return { t, dt: COLUMN_MS, lo, qty, bid, ask, coverLo, coverHi, ...s };
  }

  /** Merge fine columns older than 15 minutes into 5-second columns; drop columns older than 4 hours. */
  compact(now: number): void {
    const c = this.columns;
    let drop = 0;
    while (drop < c.length && c[drop]!.t + c[drop]!.dt < now - this.keepMs) drop += 1;
    if (drop) c.splice(0, drop);
    const limit = Math.floor((now - FINE_KEEP_MS) / COARSE_MS) * COARSE_MS;
    let i = 0;
    while (i < c.length && c[i]!.dt === COARSE_MS) i += 1;
    while (i < c.length && c[i]!.t + c[i]!.dt <= limit) {
      const start = Math.floor(c[i]!.t / COARSE_MS) * COARSE_MS;
      let j = i;
      while (j < c.length && c[j]!.t < start + COARSE_MS) j += 1;
      c.splice(i, j - i, mergeColumns(c.slice(i, j), start, COARSE_MS));
      i += 1;
    }
  }
}

/** Average of several columns (a row missing from one counts as zero there); trades are added up. */
export function mergeColumns(cols: Column[], t: number, dt: number): Column {
  const lo = Math.min(...cols.map((c) => c.lo));
  const hi = Math.max(...cols.map((c) => c.lo + c.qty.length));
  const qty = new Float32Array(hi - lo);
  for (const c of cols) for (let k = 0; k < c.qty.length; k++) qty[c.lo - lo + k]! += c.qty[k]! / cols.length;
  const last = cols[cols.length - 1]!;
  const sum = (f: (c: Column) => number) => cols.reduce((a, c) => a + f(c), 0);
  return {
    t, dt, lo, qty, bid: last.bid, ask: last.ask,
    coverLo: Math.max(...cols.map((c) => c.coverLo)), coverHi: Math.min(...cols.map((c) => c.coverHi)),
    buy: sum((c) => c.buy), sell: sum((c) => c.sell), buyPx: sum((c) => c.buyPx), sellPx: sum((c) => c.sellPx),
  };
}
