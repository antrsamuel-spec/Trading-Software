/**
 * What open options mean for the firms that must hedge them (D-144). EVERY NUMBER IS AN ESTIMATE: who holds an option
 * is not public. The assumptions are those of src/tradinglab/options/gamma.py, and so are the results (both are tested
 * against gammaGolden.json): the price is Deribit's index, every expiry is priced on its own futures price (basis), calls
 * count plus and puts minus, volatility stays as it is.
 */
import type { Chain } from "./chain";
import { ncdf, YEAR_MS } from "./pricing";

export const MEASURES = ["gamma", "gross", "delta", "vanna", "charm", "theta"] as const;
export type Measure = (typeof MEASURES)[number];
/** Options of one strike, side and expiry that are open. */
export interface Open { strike: number; call: boolean; iv: number; expiry: number; open: number; /** Futures price of its expiry ÷ index price; 1 if not known. */ basis?: number }

const ROOT = Math.sqrt(2 * Math.PI);
/**
 * One line of the book in dollars, seen by somebody who owns it. gamma: worth of coins to trade when the price moves 1 %.
 * delta: worth of the hedge. vanna: change of the hedge per percentage point of volatility. charm: change of the hedge per
 * day. theta: gained or lost per day.
 */
export function owned(m: Measure, o: Open, price: number, now: number): number {
  const years = (o.expiry - now) / YEAR_MS;
  if (!(years > 0) || !(o.iv > 0) || !(o.open > 0) || !(price > 0)) return 0;
  price *= o.basis ?? 1;   // from here on: the futures price of this option's expiry
  const root = o.iv * Math.sqrt(years), d1 = Math.log(price / o.strike) / root + root / 2, n = Math.exp(-d1 * d1 / 2) / ROOT;
  switch (m) {
    case "gamma": case "gross": return o.open * n / root * price * 0.01;
    case "delta": return o.open * price * (o.call ? ncdf(d1) : -ncdf(-d1));
    case "vanna": return -o.open * n * (d1 - root) / o.iv / 100 * price;
    case "charm": return o.open * n * (d1 - root) / (2 * years) / 365 * price;
    case "theta": return -o.open * price * n * o.iv / (2 * Math.sqrt(years)) / 365;
  }
}
/** Gamma, size and theta belong to the firms' options. Delta, vanna and charm are shown as the coins they hold or trade against them: the opposite sign. */
export const HEDGE: Record<Measure, 1 | -1> = { gamma: 1, gross: 1, theta: 1, delta: -1, vanna: -1, charm: -1 };
/** The same with the assumption about who holds what: the firms own the calls and have sold the puts. "gross" leaves it out. */
export const effect = (m: Measure, o: Open, price: number, now: number): number => HEDGE[m] * (m === "gross" || o.call ? 1 : -1) * owned(m, o, price, now) + 0;
export const sum = (m: Measure, list: readonly Open[], price: number, now: number): number => { let v = 0; for (const o of list) v += effect(m, o, price, now); return v; };
/**
 * sum() for many prices, many times faster: sweep(m, list, prices)(now). A call and a put of one strike and expiry at the same
 * volatility are one line; what does not depend on the price is worked out once per line; prices at which nothing is left of an
 * option (eight standard deviations away) are skipped.
 */
export function sweep(m: Measure, list: readonly Open[], prices: readonly number[]): (now: number) => Float64Array {
  const n = prices.length, logs = Float64Array.from(prices, Math.log), lines = new Map<string, { strike: number; iv: number; expiry: number; basis: number; size: number; puts: number }>();
  for (const o of list) {
    if (!(o.iv > 0) || !(o.open > 0)) continue;
    const basis = o.basis ?? 1, id = `${o.expiry} ${o.strike} ${o.iv} ${basis}`, size = HEDGE[m] * (m === "gross" || o.call ? 1 : -1) * o.open;
    let l = lines.get(id);
    if (!l) lines.set(id, l = { strike: Math.log(o.strike), iv: o.iv, expiry: o.expiry, basis, size: 0, puts: 0 });
    l.size += size;
    if (!o.call) l.puts += size;
  }
  return (now) => {
    const out = new Float64Array(n);
    for (const { strike: at, iv, expiry, basis, size, puts } of lines.values()) {
      const years = (expiry - now) / YEAR_MS;
      if (!(years > 0)) continue;
      const time = Math.sqrt(years), root = iv * time, half = root / 2, strike = at - Math.log(basis), held = size * basis, sold = puts * basis;
      if (m === "delta") {
        for (let k = 0; k < n; k++) { const d1 = (logs[k]! - strike) / root + half; out[k]! += prices[k]! * (held * (d1 > 8 ? 1 : d1 < -8 ? 0 : ncdf(d1)) - sold); }
        continue;
      }
      // Every other measure is the bell curve times a straight line: density * (a + b * d1).
      const b = m === "vanna" ? -1 / iv / 100 : m === "charm" ? 1 / (2 * years) / 365 : 0;
      const a = m === "vanna" || m === "charm" ? -b * root : m === "theta" ? -iv / (2 * time) / 365 : 0.01 / root;
      for (let k = 0; k < n; k++) {
        const d1 = (logs[k]! - strike) / root + half;
        if (d1 < 8 && d1 > -8) out[k]! += held * prices[k]! * Math.exp(-d1 * d1 / 2) / ROOT * (a + b * d1);
      }
    }
    return out;
  };
}

/** The reference price of the hedging screens: Deribit's index, the average of the spot exchanges. */
export const priceOf = (c: Chain): number => c.index;
/** The open options, up to a last expiry (ms) or only of some expiries. */
export function openOf(c: Chain, until = Infinity, only?: ReadonlySet<number>): Open[] {
  return c.expiries.filter((e) => e.time <= until && (!only || only.has(e.time)))
    .flatMap((e) => [...e.calls.values(), ...e.puts.values()].filter((o) => o.open > 0).map((o) => ({ strike: o.strike, call: o.kind === "call", iv: o.iv, expiry: o.expiry, open: o.open, basis: e.forward / c.index })));
}

export interface Row { strike: number; call: number; put: number; net: number; callOpen: number; putOpen: number }
/** One line per strike, lowest first. */
export function byStrike(list: readonly Open[], m: Measure, price: number, now: number): Row[] {
  const rows = new Map<number, Row>();
  for (const o of list) {
    let r = rows.get(o.strike);
    if (!r) rows.set(o.strike, r = { strike: o.strike, call: 0, put: 0, net: 0, callOpen: 0, putOpen: 0 });
    const v = effect(m, o, price, now);
    if (o.call) { r.call += v; r.callOpen += o.open; } else { r.put += v; r.putOpen += o.open; }
    r.net += v;
  }
  return [...rows.values()].sort((a, b) => a.strike - b.strike);
}

export interface CurvePoint { price: number; total: number }
/** Net gamma if the price were somewhere else, from 20 % below to 20 % above. */
export function curveOf(list: readonly Open[], price: number, now: number, span = 0.2, steps = 161): CurvePoint[] {
  const prices = Array.from({ length: steps }, (_, k) => price * (1 - span + 2 * span * k / (steps - 1))), totals = sweep("gamma", list, prices)(now);
  return prices.map((at, k) => ({ price: at, total: totals[k]! }));
}
/** Every price at which net gamma changes its sign, lowest first. */
export const zerosOf = (curve: readonly CurvePoint[]): number[] => curve.flatMap((a, k) => { const b = curve[k + 1]; return b && Math.sign(a.total) * Math.sign(b.total) < 0 ? [a.price - a.total * (b.price - a.price) / (b.total - a.total)] : []; });
const nearest = (list: readonly number[], price: number): number | null => list.reduce<number | null>((best, v) => (best === null || Math.abs(v - price) < Math.abs(best - price) ? v : best), null);
/** The one nearest to the price; null if there is none within the curve. */
export const flipOf = (curve: readonly CurvePoint[], price: number): number | null => nearest(zerosOf(curve), price);

export interface Levels {
  price: number;
  /** Net gamma, dollars per 1 % move. */
  total: number;
  flip: number | null;
  /** The nearest one on the other side of the price: shortly before a large expiry there can be one on each side. */
  other: number | null;
  /** The three strikes with the most call gamma and the most put gamma, largest first. */
  calls: number[]; puts: number[];
}
export function wallsOf(rows: readonly Row[], most = 3): { calls: number[]; puts: number[] } {
  return { calls: rows.filter((r) => r.call > 0).sort((a, b) => b.call - a.call).slice(0, most).map((r) => r.strike), puts: rows.filter((r) => r.put < 0).sort((a, b) => a.put - b.put).slice(0, most).map((r) => r.strike) };
}
export function levelsOf(list: readonly Open[], price: number, now: number): Levels {
  const zeros = zerosOf(curveOf(list, price, now)), flip = nearest(zeros, price);
  return { price, total: sum("gamma", list, price, now), flip, other: flip === null ? null : nearest(zeros.filter((z) => z > price !== flip > price), price), ...wallsOf(byStrike(list, "gamma", price, now)) };
}

/** The price at expiry at which all open options together would pay out least. */
export function maxPain(list: readonly Open[]): number | null {
  const strikes = [...new Set(list.map((o) => o.strike))].sort((a, b) => a - b);
  let best: number | null = null, least = Infinity;
  for (const at of strikes) {
    let pays = 0;
    for (const o of list) pays += o.open * Math.max(0, o.call ? at - o.strike : o.strike - at);
    if (pays < least) { least = pays; best = at; }
  }
  return best;
}

/** One measure at every strike (rows) for many moments (columns). `book` gives the options that were open at a moment. */
export function fieldOf(m: Measure, strikes: readonly number[], moments: readonly { time: number; price: number }[], book: (time: number) => readonly Open[]): Float64Array[] {
  const row = new Map(strikes.map((s, k) => [s, k])), out = strikes.map(() => new Float64Array(moments.length));
  moments.forEach((at, k) => { for (const o of book(at.time)) { const r = row.get(o.strike); if (r !== undefined) out[r]![k]! += effect(m, o, at.price, at.time); } });
  return out;
}

/** Strikes for a screen: those within `share` of the price; at most `most`, the heaviest ones kept. */
export function strikesNear(rows: readonly Row[], price: number, share: number, most: number): number[] {
  const near = rows.filter((r) => Math.abs(r.strike / price - 1) <= share);
  if (near.length <= most) return near.map((r) => r.strike);
  const weight = (r: Row) => Math.abs(r.call) + Math.abs(r.put);
  return [...near].sort((a, b) => weight(b) - weight(a)).slice(0, most).map((r) => r.strike).sort((a, b) => a - b);
}
