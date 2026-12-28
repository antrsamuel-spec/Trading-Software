/**
 * A local copy of Binance's futures order book, kept current from the depth stream (D-098).
 *
 * Binance's procedure for USD-M futures: open the diff stream, buffer its events, fetch a REST snapshot,
 * drop events with u < lastUpdateId, apply the first event with U <= lastUpdateId <= u, then every event's
 * `pu` must equal the previous event's `u`. Anything else is a gap: the book must be fetched again.
 * Quantities are absolute (0 removes the level).
 */

export type Level = [string, string];

export interface DepthEvent {
  /** Event time (ms) */
  E: number;
  /** First and last update id in the event, and the last update id of the previous event */
  U: number;
  u: number;
  pu: number;
  b: Level[];
  a: Level[];
}

export interface DepthSnapshot {
  lastUpdateId: number;
  bids: Level[];
  asks: Level[];
}

export type ApplyResult = "buffered" | "applied" | "stale" | "gap";

/** Events kept while waiting for the snapshot (about 20 s of 100 ms events). */
const MAX_BUFFER = 200;

export class LocalBook {
  readonly bids = new Map<number, number>();
  readonly asks = new Map<number, number>();
  synced = false;
  lastU = 0;
  /** Time of the last applied event (ms, exchange clock) */
  eventTime = 0;
  private buffer: DepthEvent[] = [];
  /** After a snapshot newer than every buffered event: the next event must straddle lastU instead of continuing it. */
  private awaitingFirst = false;

  /** Feed one stream event. "gap" means the copy is broken: call reset() and fetch a new snapshot. */
  onEvent(ev: DepthEvent): ApplyResult {
    if (!this.synced) {
      this.buffer.push(ev);
      if (this.buffer.length > MAX_BUFFER) this.buffer.shift();
      return "buffered";
    }
    if (ev.u < this.lastU || (!this.awaitingFirst && ev.u === this.lastU)) return "stale";
    if (this.awaitingFirst) {
      // In a quiet market the next event comes long after the snapshot and simply continues it (`pu`).
      if (ev.U > this.lastU && ev.pu !== this.lastU) {
        this.synced = false;
        return "gap";
      }
      this.awaitingFirst = false;
      this.apply(ev);
      return "applied";
    }
    if (ev.pu !== this.lastU) {
      this.synced = false;
      return "gap";
    }
    this.apply(ev);
    return "applied";
  }

  /** Start from a REST snapshot and replay the buffered events. Returns false if they do not connect. */
  applySnapshot(snap: DepthSnapshot): boolean {
    this.bids.clear();
    this.asks.clear();
    for (const [p, q] of snap.bids) set(this.bids, p, q);
    for (const [p, q] of snap.asks) set(this.asks, p, q);
    const pending = this.buffer.filter((e) => e.u >= snap.lastUpdateId);
    this.buffer = [];
    this.lastU = snap.lastUpdateId;
    this.synced = true;
    // No buffered event reaches the snapshot yet: the next live event has to straddle it (found in the browser check).
    this.awaitingFirst = pending.length === 0;
    let first = true;
    for (const ev of pending) {
      if (first) {
        // The first event must straddle the snapshot.
        if (!(ev.U <= snap.lastUpdateId && ev.u >= snap.lastUpdateId)) {
          this.synced = false;
          return false;
        }
        first = false;
        this.apply(ev);
        continue;
      }
      if (ev.pu !== this.lastU) {
        this.synced = false;
        return false;
      }
      this.apply(ev);
    }
    return true;
  }

  /** Forget everything (before fetching a new snapshot). Events keep being buffered. */
  reset(): void {
    this.synced = false;
    this.awaitingFirst = false;
    this.bids.clear();
    this.asks.clear();
  }

  bestBid(): number | null {
    let best: number | null = null;
    for (const p of this.bids.keys()) if (best === null || p > best) best = p;
    return best;
  }

  bestAsk(): number | null {
    let best: number | null = null;
    for (const p of this.asks.keys()) if (best === null || p < best) best = p;
    return best;
  }

  /** Drop levels further than `fraction` from the mid price (far levels nobody looks at). */
  prune(mid: number, fraction: number): void {
    const lo = mid * (1 - fraction), hi = mid * (1 + fraction);
    for (const p of this.bids.keys()) if (p < lo) this.bids.delete(p);
    for (const p of this.asks.keys()) if (p > hi) this.asks.delete(p);
  }

  private apply(ev: DepthEvent): void {
    for (const [p, q] of ev.b) set(this.bids, p, q);
    for (const [p, q] of ev.a) set(this.asks, p, q);
    this.lastU = ev.u;
    this.eventTime = ev.E;
  }
}

function set(side: Map<number, number>, p: string, q: string): void {
  const price = Number(p), qty = Number(q);
  if (!(qty > 0)) side.delete(price);
  else side.set(price, qty);
}
