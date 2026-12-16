/**
 * Daily candles of many markets for the screener (D-128). One request per market, a few at a time and at a limited
 * pace: the exchange allows 2,400 points a minute, one request costs 2, and the charts need some too. Kept in memory
 * until the next day begins; nothing is stored.
 */
import type { Candle } from "../terminal/compare";
import { candles } from "./oneMarket";

const DAYS = 366, AT_ONCE = 4, GAP_MS = 110, REST_MS = 60_000;
interface Deps { load: (binance: string) => Promise<Candle[]>; now: () => number; wait: (fn: () => void, ms: number) => unknown }

export class DailyStore {
  readonly have = new Map<string, { at: number; candles: Candle[] }>();
  /** Markets whose request failed, and why. */
  readonly failed = new Map<string, string>();
  /** The exchange asked for a pause until then. */
  pausedUntil = 0;
  private wanted = new Map<string, readonly string[]>();
  private busy = new Set<string>();
  private listeners = new Set<() => void>();
  private next = 0;
  private timer = false;

  constructor(private d: Deps = { load: (b) => candles(b, "1d", DAYS), now: () => Date.now(), wait: (fn, ms) => setTimeout(fn, ms) }) {}

  subscribe(fn: () => void): () => void { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }

  /** Candles loaded today (UTC). Finished days do not change any more; the price of now comes from the live feed. */
  get(binance: string): Candle[] | null {
    const h = this.have.get(binance);
    return h && this.fresh(h.at) ? h.candles : null;
  }
  private fresh(at: number): boolean {
    return Math.floor(this.d.now() / 86_400_000) === Math.floor(at / 86_400_000);
  }

  /** The markets a panel needs now, most important first. An empty list ends its wishes. */
  want(owner: string, list: readonly string[]): void {
    if (list.length) this.wanted.set(owner, list); else this.wanted.delete(owner);
    this.run();
  }

  private pick(): string | null {
    for (const list of this.wanted.values()) for (const b of list) if (!this.busy.has(b) && !this.failed.has(b) && !this.get(b)) return b;
    return null;
  }

  private run(): void {
    if (this.timer) return;
    const now = this.d.now(), at = Math.max(this.next, this.pausedUntil);
    if (this.busy.size >= AT_ONCE || !this.pick()) return;
    if (at > now) { this.timer = true; this.d.wait(() => { this.timer = false; this.run(); }, at - now); return; }
    const b = this.pick()!;
    this.busy.add(b);
    this.next = now + GAP_MS;
    this.d.load(b).then((c) => { if (c.length) this.have.set(b, { at: this.d.now(), candles: c }); else this.failed.set(b, "no candles"); }, (e: unknown) => {
      const why = e instanceof Error ? e.message : String(e);
      // A pause is for everybody; this market is asked for again afterwards.
      if (/pause/.test(why)) this.pausedUntil = this.d.now() + REST_MS;
      else { this.failed.set(b, why); this.d.wait(() => { this.failed.delete(b); this.run(); }, REST_MS); }
    }).finally(() => { this.busy.delete(b); for (const fn of this.listeners) fn(); this.run(); });
    this.run();
  }
}

let shared: DailyStore | null = null;
export const dailyStore = (): DailyStore => (shared ??= new DailyStore());
