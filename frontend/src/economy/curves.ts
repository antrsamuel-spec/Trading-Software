/** Yield curves over time: moves, gaps between lengths, inflation that is priced in, and where short rates may go (D-144). Pure functions. */
import { DAY, valueAt, yieldOf, type Curve, type CurveDay, type Point } from "./measures";

/** How much a number moved, in its own unit; null where there is nothing old enough to compare with. */
export interface Moves { now: number; time: number; day: number | null; week: number | null; month: number | null; quarter: number | null; year: number | null; low: number; high: number }
/** `share`: moves as a part of the old value (prices), else as a difference (rates). Low and high over `range` days. */
export function movesOf(s: readonly Point[], share = false, range = 365): Moves | null {
  const last = s[s.length - 1];
  if (!last) return null;
  const by = (from: number | undefined) => (from === undefined ? null : share ? last.value / from - 1 : last.value - from), ago = (days: number) => { const p = valueAt(s, last.time - days * DAY); return by(p && last.time - days * DAY - p.time < 10 * DAY ? p.value : undefined); };
  const seen = s.filter((p) => p.time >= last.time - range * DAY).map((p) => p.value);
  return { now: last.value, time: last.time, day: by(s[s.length - 2]?.value), week: ago(7), month: ago(30), quarter: ago(91), year: ago(365), low: Math.min(...seen), high: Math.max(...seen) };
}
/** One length of a curve, day by day. */
export const lengthOf = (c: Curve, years: number): Point[] => c.days.flatMap((d) => { const value = yieldOf(c, d, years); return value === null ? [] : [{ time: d.time, value }]; });

export const GAPS: [string, number, number][] = [["10Y − 2Y", 10, 2], ["10Y − 3M", 10, 0.25], ["5Y − 2Y", 5, 2], ["30Y − 5Y", 30, 5], ["30Y − 10Y", 30, 10], ["30Y − 2Y", 30, 2]];

/** Ordinary minus inflation-protected yields: the inflation at which both pay the same. Only days and lengths that both have. */
export function breakeven(nominal: Curve, real: Curve): Curve {
  const both = real.maturities.filter((m) => nominal.maturities.some((n) => n.label === m.label)), by = new Map(nominal.days.map((d) => [d.time, d]));
  return { maturities: both, days: real.days.flatMap((d) => { const n = by.get(d.time); return n ? [{ time: d.time, values: both.map((m) => { const a = yieldOf(nominal, n, m.years), b = yieldOf(real, d, m.years); return a === null || b === null ? null : Math.round((a - b) * 100) / 100; }) }] : []; }) };
}

/** Rows and columns for a surface: at most `most` rows (each the average of a few days, the last one the newest day), only lengths that nearly every day has. */
export function sheetOf(c: Curve, most: number): { days: number[]; maturities: { years: number; label: string }[]; values: number[][] } {
  const every = Math.max(1, Math.ceil(c.days.length / most)), mean = (list: CurveDay[]): CurveDay => ({ time: list[list.length - 1]!.time, values: c.maturities.map((_, i) => { const v = list.flatMap((d) => d.values[i] ?? []); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }) });
  const last = c.days.length - 1, days = [...Array.from({ length: Math.ceil(last / every) }, (_, k) => c.days.slice(Math.max(0, last - (k + 1) * every), last - k * every)).reverse().map(mean), ...c.days.slice(last)], keep = c.maturities.map((_, i) => i).filter((i) => days.filter((d) => d.values[i] == null).length <= days.length * 0.02);
  const values = days.map((d) => keep.map((i) => d.values[i] ?? null));
  // The few missing numbers repeat the day before (or the first one after).
  keep.forEach((_, k) => { let seen = values.find((r) => r[k] !== null)?.[k] ?? 0; for (const r of values) { if (r[k] === null) r[k] = seen; else seen = r[k]!; } });
  return { days: days.map((d) => d.time), maturities: keep.map((i) => c.maturities[i]!), values: values as number[][] };
}

/** A smooth line through points that never swings beyond them (Fritsch-Carlson). */
export function smoothLine(xs: readonly number[], ys: readonly number[]): (x: number) => number {
  const n = xs.length, h = xs.slice(1).map((x, k) => x - xs[k]!), slope = h.map((d, k) => (ys[k + 1]! - ys[k]!) / d);
  const m = xs.map((_, k) => { if (k === 0) return slope[0] ?? 0; if (k === n - 1) return slope[n - 2] ?? 0; const a = slope[k - 1]!, b = slope[k]!; if (a * b <= 0) return 0; const w1 = 2 * h[k]! + h[k - 1]!, w2 = h[k]! + 2 * h[k - 1]!; return (w1 + w2) / (w1 / a + w2 / b); });
  return (x) => {
    if (x <= xs[0]! || n === 1) return ys[0]!;
    if (x >= xs[n - 1]!) return ys[n - 1]!;
    let k = 0;
    while (xs[k + 1]! < x) k++;
    const t = (x - xs[k]!) / h[k]!, u = 1 - t;
    return ys[k]! * (1 + 2 * t) * u * u + m[k]! * h[k]! * t * u * u + ys[k + 1]! * t * t * (3 - 2 * t) - m[k + 1]! * h[k]! * t * t * u;
  };
}

export interface PathStep { /** ms */ time: number; rate: number; change: number }
/**
 * ESTIMATE of the key rate after each coming decision, read from what the Treasury pays for loans of one month to two years. A loan
 * until T pays the average of the rates until then, so two lengths give the average between them. What a one-month loan pays above or
 * below the key rate today (`gap`) is assumed to stay the same for all lengths; in truth lenders also want something for waiting longer.
 */
export function ratePath(c: Curve, key: number, decisions: readonly number[], now: number): { gap: number; steps: PathStep[] } | null {
  const day = c.days[c.days.length - 1], list = c.maturities.flatMap((m, k) => { const v = day?.values[k]; return v == null || m.years > 2.01 || m.years < 0.08 ? [] : [{ x: m.years, y: v }]; });
  if (!day || list.length < 4) return null;
  const y = smoothLine(list.map((p) => p.x), list.map((p) => p.y)), gap = list[0]!.y - key, years = (t: number) => (t / 1000 - day.time) / (365 * DAY), end = list[list.length - 1]!.x;
  const steps = decisions.filter((t) => t > now && years(t) < end - 0.1).map((t, k, all) => {
    const a = Math.max(0.001, years(t)), b = Math.min(end, all[k + 1] ? years(all[k + 1]!) : a + 0.125), rate = (b * y(b) - a * y(a)) / (b - a) - gap;
    return { time: t, rate, change: rate - key };
  });
  return { gap, steps };
}

/** What the curve of a past day `t` said the key rate would be `days` later, with the same method; null without that day's numbers. */
export function expectedLater(c: Curve, key: readonly Point[], t: number, days: number): number | null {
  let k = c.days.length - 1;
  while (k >= 0 && c.days[k]!.time > t) k--;
  const then = valueAt(key, t);
  if (k < 0 || !then || t - c.days[k]!.time > 10 * DAY) return null;
  const old: Curve = { maturities: c.maturities, days: c.days.slice(0, k + 1) }, meet = t + (days - 21) * DAY;
  return ratePath(old, then.value, [meet * 1000, (meet + 42 * DAY) * 1000], t * 1000)?.steps[0]?.rate ?? null;
}
