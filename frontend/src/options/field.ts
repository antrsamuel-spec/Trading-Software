/** The strength of every strike over time, and the levels that follow from it (D-144). Estimates, like everything in exposure.ts. */
import type { Work } from "../gradual";
import { byStrike, effect, flipOf, sweep, wallsOf, type Measure, type Open } from "./exposure";

const DAY = 86_400_000;
/** Options that end within a time from `at`: "NEXT" (those that end soonest), "7D", "30D", "90D" or "ALL". */
export function within(list: readonly Open[], span: string, at: number): Open[] {
  const open = list.filter((o) => o.expiry > at);
  if (span === "ALL") return open;
  const until = span === "NEXT" ? open.reduce((a, o) => Math.min(a, o.expiry), Infinity) : at + parseInt(span || "90") * DAY;
  return open.filter((o) => o.expiry <= until);
}
/** The price at which the state changes: the same as flipOf(curveOf()). It looks within 5 % of the price first, which is mostly enough. */
export function flipNear(list: readonly Open[], price: number, now: number): number | null {
  for (const reach of [20, 80]) {
    const p = Array.from({ length: 2 * reach + 1 }, (_, k) => price * (0.8 + 0.4 * (80 - reach + k) / 160)), t = sweep("gamma", list, p)(now), flip = flipOf(p.map((v, k) => ({ price: v, total: t[k]! })), price);
    if (flip !== null) return flip;
  }
  return null;
}

/** A level that moves further than this from one look to the next is another one: the line starts anew there. */
export const JUMP = 0.015;

export interface Moment { /** ms */ time: number; price: number }
export interface Field {
  strikes: number[];
  /** values[strike][moment] */
  values: Float64Array[];
  /** Nearly the largest value: rare peaks do not make everything else dark. */
  peak: number;
  /** Net gamma at every moment; null where nothing is known about the open options. */
  total: (number | null)[];
  /** Zero gamma at every moment; null where there is none, or where nothing is known. */
  flip: (number | null)[];
  /** calls[rank][moment]: the strikes with the most call gamma, and with the most put gamma. */
  calls: (number | null)[][]; puts: (number | null)[][];
}
/** Moment by moment, for useGradual(). `book` gives the options that were open at a moment, or null if nobody knows. */
export function* fieldSteps(m: Measure, moments: readonly Moment[], book: (time: number) => readonly Open[] | null, flipEvery = 6): Work<Field> {
  const n = moments.length, rows = new Map<number, Float64Array>(), blank = (): (number | null)[] => Array.from({ length: n }, () => null), total = blank(), flip = blank(), calls = [blank(), blank(), blank()], puts = [blank(), blank(), blank()];
  // Zero gamma is looked for at every sixth moment. In between it moved steadily; where it went far, the moments between are looked at too, until the jump is found.
  const look = (k: number) => { const { time, price } = moments[k]!; flip[k] = flipNear(book(time) ?? [], price, time); };
  function* fill(a: number, b: number): Work<void> {
    const from = flip[a]!, to = flip[b]!, mid = (a + b) >> 1;
    if (b - a < 2 || (from === null && to === null)) return;
    if (from !== null && to !== null && Math.abs(to / from - 1) <= JUMP) { for (let j = a + 1; j < b; j++) flip[j] = from + (to - from) * (j - a) / (b - a); return; }
    yield; look(mid);
    yield* fill(a, mid); yield* fill(mid, b);
  }
  let looked = -1;
  function* upTo(k: number): Work<void> { if (k > looked) look(k); if (looked >= 0) yield* fill(looked, k); looked = k; }
  for (const [k, { time, price }] of moments.entries()) {
    yield;
    const list = book(time);
    if (!list) { if (looked >= 0) yield* upTo(k - 1); looked = -1; continue; }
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
    if (looked < 0 || k - looked >= flipEvery || k === n - 1) yield* upTo(k);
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
