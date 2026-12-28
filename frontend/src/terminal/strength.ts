/**
 * The maths behind PERF (D-145): how markets did over several periods, how unusual that was for each of them, and
 * who is strong against the others. Pure functions on daily candles. The day that is still running counts for the
 * price of now, not for the usual size of a day.
 */
import { align, changes, type Candle } from "./compare";

const DAY = 86_400;
export const PERIODS = [1, 7, 30, 90, 365];

/** Usual size of a day's move (standard deviation of the last 30 finished days); null with fewer than 20. */
export function usualDay(daily: readonly Candle[]): number | null {
  const v = changes(daily.slice(-32, -1).map((c) => c.close));
  if (v.length < 20) return null;
  const mean = v.reduce((a, x) => a + x, 0) / v.length, s = Math.sqrt(v.reduce((a, x) => a + (x - mean) ** 2, 0) / (v.length - 1));
  return s > 0 ? s : null;
}

export interface Moves { /** Change per period of PERIODS; null where the market is too young. */ change: (number | null)[]; /** The same in usual moves of this market over that time: 1 is ordinary, 2 is much. */ size: (number | null)[]; fromHigh: number | null; usual: number | null }
/** `price` is the price now; one day means 24 hours and comes from the live feed. */
export function movesOf(daily: readonly Candle[], price: number, day: number | null): Moves {
  const today = daily[daily.length - 1]?.time ?? 0, usual = usualDay(daily), year = daily.slice(-365);
  const change = PERIODS.map((d) => { if (d === 1) return day; const c = daily.find((x) => x.time === today - d * DAY); return c ? price / c.open - 1 : null; });
  return { change, size: change.map((c, k) => (c === null || !usual ? null : Math.log(1 + c) / (usual * Math.sqrt(PERIODS[k]!)))), fromHigh: year.length > 1 ? price / Math.max(price, ...year.map((c) => c.high)) - 1 : null, usual };
}

/** Place of every value among all (0 to 100), ties in the middle; null stays null. */
export function ranks(values: readonly (number | null)[]): (number | null)[] {
  const known = values.filter((v): v is number => v !== null);
  return values.map((v) => v === null || known.length < 2 ? null : (known.filter((x) => x < v).length + (known.filter((x) => x === v).length - 1) / 2) / (known.length - 1) * 100);
}
/** Strength within a list: average place of the size-adjusted moves over 7, 30 and 90 days, the longer ones counting twice. */
export function strength(all: readonly Moves[]): (number | null)[] {
  const parts = [[1, 1], [2, 2], [3, 2]].map(([k, w]) => ({ w: w!, r: ranks(all.map((m) => m.size[k!]!)) }));
  return all.map((_, i) => {
    const have = parts.filter((p) => p.r[i] !== null);
    return have.length < 2 ? null : have.reduce((a, p) => a + p.r[i]! * p.w, 0) / have.reduce((a, p) => a + p.w, 0);
  });
}

/** One line for several markets, each with the same weight every day; starts at 1. Only days that all have. */
export function basket(series: readonly (readonly Candle[])[]): Candle[] {
  const same = align(series);
  let level = 1;
  return (same[0] ?? []).map((c, k) => {
    if (k) level *= same.reduce((a, s) => a + s[k]!.close / s[k - 1]!.close, 0) / same.length;
    return { time: c.time, open: level, high: level, low: level, close: level };
  });
}

export interface Turn { /** Ahead of the average over the long window, in usual moves. */ x: number; /** How that changed lately. */ y: number }
export const LONG = 50, RECENT = 10, TAIL = [20, 15, 10, 5, 0];
/**
 * Where each market stands against the average of all: right is stronger over 50 days, up is gaining strength over the
 * last 10. The tail shows the same 5, 10, 15 and 20 days earlier. Null where the history is too short.
 */
export function rotation(series: readonly (readonly Candle[])[]): (Turn[] | null)[] {
  const need = LONG + RECENT + TAIL[0]! + 1, enough = series.map((s) => s.length > need), used = series.filter((_, i) => enough[i]);
  if (used.length < 3) return series.map(() => null);
  const same = align(used.map((s) => s.slice(-(need + 5), -1))), n = same[0]!.length;
  if (n < need) return series.map(() => null);
  const logs = same.map((s) => s.map((c) => Math.log(c.close))), average = logs[0]!.map((_, k) => logs.reduce((a, l) => a + l[k]! - l[0]!, 0) / logs.length);
  // Distance to the average, and its usual daily change.
  const ahead = logs.map((l) => l.map((v, k) => v - l[0]! - average[k]!));
  const out = ahead.map((a) => {
    const steps = a.slice(1).map((v, k) => v - a[k]!), usual = Math.sqrt(steps.reduce((x, v) => x + v * v, 0) / steps.length) || 1;
    const x = (back: number) => (a[n - 1 - back]! - a[n - 1 - back - LONG]!) / (usual * Math.sqrt(LONG));
    return TAIL.map((back) => ({ x: x(back), y: x(back) - x(back + RECENT) }));
  });
  let k = 0;
  return enough.map((e) => (e ? out[k++]! : null));
}
