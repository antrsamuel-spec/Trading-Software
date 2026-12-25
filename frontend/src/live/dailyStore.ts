/**
 * Something of many markets, loaded at a limited pace: daily candles for the screener (D-128) and the price at the
 * last close for NITE (D-145). A few requests at a time: the exchange allows 2,400 points a minute, a request for
 * daily candles costs 2, and the charts need some too. Kept in memory while it is fresh; nothing is stored.
 */
import type { Candle } from "../terminal/compare";
import { candles } from "./oneMarket";

const DAYS = 366, AT_ONCE = 4, GAP_MS = 110, REST_MS = 60_000;
interface Clock { now: () => number; wait: (fn: () => void, ms: number) => unknown }
const CLOCK: Clock = { now: () => Date.now(), wait: (fn, ms) => setTimeout(fn, ms) };
interface Deps extends Clock { load: (binance: string) => Promise<Candle[]> }

export class PacedStore<T> {
  readonly have = new Map<string, { at: number; value: T }>();
  /** Markets whose request failed, and why. */
  readonly failed = new Map<string, string>();
  /** The exchange asked for a pause until then. */
  pausedUntil = 0;
  private wanted = new Map<string, readonly string[]>();
  private busy = new Set<string>();
  private listeners = new Set<() => void>();
  private next = 0;
  private timer = false;

  /** `load` answers null when there is nothing; `fresh` says whether something loaded at a time still counts. */
  constructor(private load: (key: string) => Promise<T | null>, private fresh: (at: number, now: number) => boolean, private d: Clock = CLOCK) {}

  subscribe(fn: () => void): () => void { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }

  get(key: string): T | null {
    const h = this.have.get(key);
    return h && this.fresh(h.at, this.d.now()) ? h.value : null;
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
    this.load(b).then((value) => { if (value !== null) this.have.set(b, { at: this.d.now(), value }); else this.failed.set(b, "no candles"); }, (e: unknown) => {
      const why = e instanceof Error ? e.message : String(e);
      // A pause is for everybody; this market is asked for again afterwards.
      if (/pause/.test(why)) this.pausedUntil = this.d.now() + REST_MS;
      else { this.failed.set(b, why); this.d.wait(() => { this.failed.delete(b); this.run(); }, REST_MS); }
    }).finally(() => { this.busy.delete(b); for (const fn of this.listeners) fn(); this.run(); });
    this.run();
  }
}

/** Finished days do not change any more, so candles count until the next day begins (UTC); the price of now comes from the live feed. */
export class DailyStore extends PacedStore<Candle[]> {
  constructor(d: Deps = { ...CLOCK, load: (b) => candles(b, "1d", DAYS) }) {
    super(async (b) => { const c = await d.load(b); return c.length ? c : null; }, (at, now) => Math.floor(now / 86_400_000) === Math.floor(at / 86_400_000), d);
  }
}

let shared: DailyStore | null = null;
export const dailyStore = (): DailyStore => (shared ??= new DailyStore());

/** The price of a contract at a moment that has passed, asked for as "TSLAUSDT@1766782800000": the close of the minute before it. */
let past: PacedStore<number> | null = null;
export const momentStore = (): PacedStore<number> => (past ??= new PacedStore<number>(async (key) => {
  const [binance, at] = key.split("@"), c = await candles(binance!, "1m", 1, Number(at) - 60_000);
  return c[0]?.close ?? null;
}, () => true));
export const moment = (binance: string, at: number): string => `${binance}@${at}`;
