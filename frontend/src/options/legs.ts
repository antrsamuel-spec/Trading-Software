/**
 * Positions made of options and perpetuals (D-127): value now, at another price, volatility and day, and at expiry.
 * The calculator (OVME) writes its legs as text, for example "29JAN27 +45000C -2x50000C" (the expiry holds for the
 * legs after it), so that a structure can be typed, saved in a view and reached with Back.
 */
import { expiryLabel, expiryTime, nearest, optionAt, strikeAtDelta, volAt, atmVol, chanceAbove, usual, type Chain, type Expiry } from "./chain";
import { greeks, type Greeks, type Kind } from "./pricing";

export interface Leg {
  kind: Kind | "perp";
  /** Coins; below zero is sold. */
  qty: number;
  strike: number;
  /** Expiry in ms; 0 for a perpetual. */
  expiry: number;
  /** Own volatility instead of the market's, 0.6 = 60 %. */
  vol?: number;
  /** Price paid or received per coin, in dollars; without it the price of now counts. */
  entry?: number;
}

const plain = (v: number): string => String(Number(v.toPrecision(12)));
const MOST = 1e9;
export const MOST_LEGS = 8;

export function readLegs(text: string): { legs: Leg[]; bad: string[] } {
  const legs: Leg[] = [], bad: string[] = [];
  let expiry = 0;
  for (const word of text.trim().toUpperCase().split(/[\s,;]+/).filter(Boolean)) {
    const day = expiryTime(word);
    if (day) { expiry = day; continue; }
    const m = /^([+-]?)(?:(\d*\.?\d+)X)?(?:(\d*\.?\d+)([CP])|(PERP))(?:@(\d*\.?\d+))?(?:=(\d*\.?\d+))?$/.exec(word), qty = Number(m?.[2] ?? 1) * (m?.[1] === "-" ? -1 : 1), strike = Number(m?.[3] ?? 0), vol = Number(m?.[6] ?? 0);
    const perp = m?.[5] === "PERP";
    if (!m || legs.length >= MOST_LEGS || !(Math.abs(qty) > 0) || Math.abs(qty) > MOST || (!perp && (!expiry || !(strike > 0))) || vol > 1000) { bad.push(word); continue; }
    legs.push({ kind: perp ? "perp" : m[4] === "C" ? "call" : "put", qty, strike: perp ? 0 : strike, expiry: perp ? 0 : expiry, ...(vol && !perp ? { vol: vol / 100 } : {}), ...(m[7] ? { entry: Number(m[7]) } : {}) });
  }
  return { legs, bad };
}
export function writeLegs(legs: readonly Leg[]): string {
  const out: string[] = [];
  let expiry = 0;
  for (const l of legs) {
    if (l.kind !== "perp" && l.expiry !== expiry) { expiry = l.expiry; out.push(expiryLabel(expiry)); }
    const q = Math.abs(l.qty);
    out.push(`${l.qty < 0 ? "-" : "+"}${q === 1 ? "" : `${plain(q)}x`}${l.kind === "perp" ? "PERP" : `${plain(l.strike)}${l.kind === "call" ? "C" : "P"}`}${l.vol ? `@${plain(Math.round(l.vol * 1e4) / 100)}` : ""}${l.entry ? `=${plain(l.entry)}` : ""}`);
  }
  return out.join(" ");
}
export const legName = (l: Leg): string => (l.kind === "perp" ? "Perpetual" : `${expiryLabel(l.expiry)} ${plain(l.strike)} ${l.kind}`);

// ---- value ---------------------------------------------------------------------------------------

/** What the market says about a leg: the futures price it follows, its volatility and the time left. */
export interface Quote { forward: number; vol: number; years: number; /** The expiry is listed. */ listed: boolean }
export function quoteOf(l: Leg, chain: Chain | null, perp: number | null, now: number): Quote | null {
  if (l.kind === "perp") return perp ? { forward: perp, vol: 0, years: 0, listed: true } : null;
  const e = chain?.expiries.find((x) => x.time === l.expiry);
  if (e) return { forward: e.forward, vol: l.vol ?? volAt(e, l.strike), years: e.years, listed: !!optionAt(e, l.strike, l.kind) };
  return l.expiry <= now && chain ? { forward: chain.index, vol: 0, years: 0, listed: false } : null;
}

/** A change of the market: price as a share (-0.2 = 20 % lower), volatility in points (0.1 = 10 points), days that pass. */
export interface Shift { price: number; vol: number; days: number }
export const NO_SHIFT: Shift = { price: 0, vol: 0, days: 0 };

/** One coin's worth of a leg after a change. Volatility stays with the strike. */
export function legGreeks(l: Leg, q: Quote, s: Shift = NO_SHIFT): Greeks {
  const at = q.forward * (1 + s.price);
  if (l.kind === "perp") return { price: at, delta: 1, gamma: 0, vega: 0, theta: 0, vanna: 0, charm: 0 };
  return greeks(l.kind, at, l.strike, Math.max(0.01, q.vol + s.vol), Math.max(0, q.years - s.days / 365));
}
export const entryOf = (l: Leg, q: Quote): number => l.entry ?? legGreeks(l, q).price;
/** Profit in dollars against the entry prices. */
export const profit = (legs: readonly Leg[], quotes: readonly Quote[], s: Shift): number =>
  legs.reduce((a, l, i) => a + l.qty * (legGreeks(l, quotes[i]!, s).price - entryOf(l, quotes[i]!)), 0);
export function sumGreeks(legs: readonly Leg[], quotes: readonly Quote[], s: Shift = NO_SHIFT): Greeks {
  const t: Greeks = { price: 0, delta: 0, gamma: 0, vega: 0, theta: 0, vanna: 0, charm: 0 };
  legs.forEach((l, i) => { const g = legGreeks(l, quotes[i]!, s); for (const k of Object.keys(t) as (keyof Greeks)[]) t[k] += l.qty * g[k]; });
  return t;
}

export interface Outcome { /** Infinity without a limit. */ most: number; least: number; even: number[]; chance: number | null }
/**
 * Profit at the first expiry over all prices. With one expiry the profit is a chain of straight lines, so its corners
 * and the slope at the end say everything; later options are valued with the formula, there only the range counts.
 */
export function outcome(legs: readonly Leg[], quotes: readonly Quote[], chain: Chain | null): Outcome | null {
  const options = legs.map((l, i) => ({ l, q: quotes[i]! })).filter((x) => x.l.kind !== "perp");
  if (!legs.length) return null;
  const first = options.length ? Math.min(...options.map((x) => x.q.years)) : 0, spot = quotes.reduce((a, q) => a + q.forward, 0) / quotes.length;
  const at = (price: number): number => legs.reduce((a, l, i) => a + l.qty * (legGreeks(l, quotes[i]!, { price: price / quotes[i]!.forward - 1, vol: 0, days: first * 365 }).price - entryOf(l, quotes[i]!)), 0);
  const single = options.every((x) => x.q.years - first < 1e-6), strikes = options.map((x) => x.l.strike);
  const high = Math.max(spot, ...strikes) * 4, STEPS = 800;
  const xs = [...new Set([1e-9, ...strikes, high, ...(single ? [] : Array.from({ length: STEPS }, (_, k) => high * (k + 1) / STEPS))])].sort((a, b) => a - b), ys = xs.map(at);
  const slope = legs.reduce((a, l) => a + (l.kind === "put" ? 0 : l.qty), 0), flat = Math.abs(slope) < 1e-9, tiny = 1e-9 * spot;
  const even: number[] = [];
  for (let k = 1; k < xs.length; k++) {
    const a = ys[k - 1]!, b = ys[k]!;
    if ((a < -tiny && b > tiny) || (a > tiny && b < -tiny)) {
      let lo = xs[k - 1]!, hi = xs[k]!;
      for (let n = 0; n < 50; n++) { const mid = (lo + hi) / 2; if (Math.sign(at(mid)) === Math.sign(a)) lo = mid; else hi = mid; }
      even.push((lo + hi) / 2);
    }
  }
  // Beyond the last corner the line goes on with its slope.
  const end = ys[ys.length - 1]!;
  if (single && !flat && end * slope < 0) even.push(high - end / slope);
  const e = single && chain && options.length ? chain.expiries.find((x) => x.time === options[0]!.l.expiry) : undefined;
  let chance: number | null = null;
  if (e) {
    const cuts = [0, ...even, Infinity];
    chance = 0;
    for (let k = 1; k < cuts.length; k++) {
      const a = cuts[k - 1]!, b = cuts[k]!, middle = b === Infinity ? Math.max(a, high) * 1.5 : (a + b) / 2;
      if (at(middle) > 0) chance += chanceAbove(e, a) - (b === Infinity ? 0 : chanceAbove(e, b));
    }
    chance = Math.min(1, Math.max(0, chance));
  }
  return { most: slope > 1e-9 ? Infinity : Math.max(...ys), least: slope < -1e-9 ? -Infinity : Math.min(...ys), even, chance };
}

// ---- ready-made structures ------------------------------------------------------------------------

export interface Structure { id: string; name: string; about: string; legs: (e: Expiry, later: Expiry) => Leg[] }
const leg = (e: Expiry, kind: Kind, strike: number, qty: number): Leg => ({ kind, qty, strike, expiry: e.time });
const atm = (e: Expiry) => nearest(e.strikes, e.forward);
/** A listed strike outside of the middle, about where the call has this delta, and never the middle itself. */
function away(e: Expiry, delta: number): number {
  const want = strikeAtDelta(e, delta) ?? e.forward * Math.exp((delta < 0.5 ? 1 : -1) * atmVol(e) * Math.sqrt(e.years)), mid = atm(e), side = e.strikes.filter((s) => (delta < 0.5 ? s > mid : s < mid));
  return side.length ? nearest(side, want) : mid;
}
export const STRUCTURES: Structure[] = [
  { id: "CALL", name: "Call", about: "Gains when the price rises far enough. The most you can lose is what you paid.", legs: (e) => [leg(e, "call", atm(e), 1)] },
  { id: "PUT", name: "Put", about: "Gains when the price falls far enough. The most you can lose is what you paid.", legs: (e) => [leg(e, "put", atm(e), 1)] },
  { id: "CALLSPREAD", name: "Call spread", about: "A call paid for in part by selling a higher one. Cheaper, but the gain has a limit.", legs: (e) => [leg(e, "call", atm(e), 1), leg(e, "call", away(e, 0.25), -1)] },
  { id: "PUTSPREAD", name: "Put spread", about: "A put paid for in part by selling a lower one. Cheaper, but the gain has a limit.", legs: (e) => [leg(e, "put", atm(e), 1), leg(e, "put", away(e, 0.75), -1)] },
  { id: "STRADDLE", name: "Straddle", about: "Call and put at the same strike: gains from a large move in either direction, loses when little happens.", legs: (e) => [leg(e, "call", atm(e), 1), leg(e, "put", atm(e), 1)] },
  { id: "STRANGLE", name: "Strangle", about: "A straddle with strikes further apart: cheaper, and it needs an even larger move.", legs: (e) => [leg(e, "call", away(e, 0.25), 1), leg(e, "put", away(e, 0.75), 1)] },
  { id: "RISKREVERSAL", name: "Risk reversal", about: "Buys a call and sells a put. Like a long position with a quiet zone in the middle; the loss below it is large.", legs: (e) => [leg(e, "call", away(e, 0.25), 1), leg(e, "put", away(e, 0.75), -1)] },
  { id: "COLLAR", name: "Collar", about: "A long position with a floor (bought put), paid for by giving up gains above the sold call.", legs: (e) => [{ kind: "perp", qty: 1, strike: 0, expiry: 0 }, leg(e, "put", away(e, 0.75), 1), leg(e, "call", away(e, 0.25), -1)] },
  { id: "COVEREDCALL", name: "Covered call", about: "A long position with a sold call: earns the premium, gives up gains above the strike, and keeps the risk of a fall.", legs: (e) => [{ kind: "perp", qty: 1, strike: 0, expiry: 0 }, leg(e, "call", away(e, 0.25), -1)] },
  { id: "CONDOR", name: "Iron condor", about: "Sells a call and a put further out, buys ones further still as protection. Earns when the price stays inside.", legs: (e) => {
    const p = away(e, 0.75), c = away(e, 0.25), below = e.strikes.filter((s) => s < p), above = e.strikes.filter((s) => s > c);
    return [...(below.length ? [leg(e, "put", nearest(below, away(e, 0.9)), 1)] : []), leg(e, "put", p, -1), leg(e, "call", c, -1), ...(above.length ? [leg(e, "call", nearest(above, away(e, 0.1)), 1)] : [])]; } },
  { id: "CALENDAR", name: "Calendar spread", about: "Sells a near call and buys a later one at the same strike: earns from the faster decay of the near one.", legs: (e, later) => {
    const shared = e.strikes.filter((s) => later.strikes.includes(s)), k = shared.length ? nearest(shared, e.forward) : atm(e); return [leg(e, "call", k, -1), leg(later, "call", k, 1)]; } },
];
export function build(id: string, c: Chain, expiry?: number): Leg[] {
  const s = STRUCTURES.find((x) => x.id === id), e = c.expiries.find((x) => x.time === expiry) ?? usual(c), k = c.expiries.indexOf(e);
  return s ? s.legs(e, c.expiries[k + 1] ?? e) : [];
}
