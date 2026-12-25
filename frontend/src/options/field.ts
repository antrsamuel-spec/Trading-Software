/** The strength of every strike over time, and the levels that follow from it (D-144). Estimates, like everything in exposure.ts. */
import type { Work } from "../gradual";
import { byStrike, effect, flipOf, sweep, wallsOf, type CurvePoint, type Measure, type Open } from "./exposure";

const DAY = 86_400_000;
/** Options that end within a time from `at`: "NEXT" (those that end soonest), "7D", "30D", "90D" or "ALL". */
export function within(list: readonly Open[], span: string, at: number): Open[] {
  const open = list.filter((o) => o.expiry > at);
  if (span === "ALL") return open;
  const until = span === "NEXT" ? open.reduce((a, o) => Math.min(a, o.expiry), Infinity) : at + parseInt(span || "90") * DAY;
  return open.filter((o) => o.expiry <= until);
}
/** The price at which the state changes: the same as flipOf(curveOf()), with a quarter of the work. */
export function flipNear(list: readonly Open[], price: number, now: number): number | null {
  const at = (steps: readonly number[]): CurvePoint[] => { const p = steps.map((k) => price * (0.8 + 0.4 * k / 160)), t = sweep("gamma", list, p)(now); return p.map((v, k) => ({ price: v, total: t[k]! })); }, coarse = at(Array.from({ length: 41 }, (_, k) => k * 4));
  let best = -1;
  for (let k = 0; k < 40; k++) if (Math.sign(coarse[k]!.total) * Math.sign(coarse[k + 1]!.total) < 0 && (best < 0 || Math.abs(coarse[k]!.price - price) < Math.abs(coarse[best]!.price - price))) best = k;
  return best < 0 ? null : flipOf(at([0, 1, 2, 3, 4].map((k) => best * 4 + k)), price);
}

export interface Moment { /** ms */ time: number; price: number }
export interface Field {
  strikes: number[];
  /** values[strike][moment] */
  values: Float64Array[];
  /** Nearly the largest value: rare peaks do not make everything else dark. */
  peak: number;
  /** Net gamma at every moment; null where nothing is known about the open options. */
  total: (number | null)[];
  flip: (number | null)[];
  /** calls[rank][moment]: the strikes with the most call gamma, and with the most put gamma. */
  calls: (number | null)[][]; puts: (number | null)[][];
}
/** Moment by moment, for useGradual(). `book` gives the options that were open at a moment, or null if nobody knows. */
export function* fieldSteps(m: Measure, moments: readonly Moment[], book: (time: number) => readonly Open[] | null, flipEvery = 6): Work<Field> {
  const n = moments.length, rows = new Map<number, Float64Array>(), blank = (): (number | null)[] => Array.from({ length: n }, () => null), total = blank(), flip = blank(), calls = [blank(), blank(), blank()], puts = [blank(), blank(), blank()];
  let sinceFlip = Infinity;
  for (const [k, { time, price }] of moments.entries()) {
    yield;
    const list = book(time);
    if (!list) { sinceFlip = Infinity; continue; }
    let t = 0;
    for (const o of list) {
      if (Math.abs(o.strike / price - 1) > 0.3) continue;
      let row = rows.get(o.strike);
      if (!row) rows.set(o.strike, row = new Float64Array(n));
      row[k]! += effect(m, o, price, time);
    }
    const gamma = byStrike(list, "gamma", price, time), w = wallsOf(gamma);
    for (const r of gamma) t += r.net;
    total[k] = t;
    for (let q = 0; q < 3; q++) { calls[q]![k] = w.calls[q] ?? null; puts[q]![k] = w.puts[q] ?? null; }
    sinceFlip += 1;
    if (sinceFlip >= flipEvery || k === n - 1) { flip[k] = flipNear(list, price, time); sinceFlip = 0; }
  }
  const strikes = [...rows.keys()].sort((a, b) => a - b), values = strikes.map((s) => rows.get(s)!), sizes = values.flatMap((r) => Array.from(r, Math.abs)).filter((v) => v > 0).sort((a, b) => a - b);
  return { strikes, values, peak: sizes[Math.floor(sizes.length * 0.992)] ?? 0, total, flip, calls, puts };
}

/** One measure for all options at every price and moment, for useGradual(): what it would be if the price were there then. */
export function* mapSteps(m: Measure, list: readonly Open[], times: readonly number[], prices: readonly number[]): Work<{ values: Float64Array[]; peak: number }> {
  const values = prices.map(() => new Float64Array(times.length)), at = sweep(m, list, prices);
  for (const [k, t] of times.entries()) { yield; at(t).forEach((v, r) => { values[r]![k] = v; }); }
  const sizes = values.flatMap((r) => Array.from(r, Math.abs)).sort((a, b) => a - b);
  return { values, peak: sizes[Math.floor(sizes.length * 0.985)] ?? 0 };
}
/** Where a column of the map changes its sign, nearest to a price. */
export function zeroIn(values: readonly ArrayLike<number>[], prices: readonly number[], column: number, near: number): number | null {
  return flipOf(prices.map((price, r) => ({ price, total: values[r]![column]! })), near);
}
