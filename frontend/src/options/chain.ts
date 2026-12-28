/** The options of one coin as Deribit lists them (D-127), and its volatility by strike and expiry. Pure functions. */
import { greeks, price, YEAR_MS, type Kind } from "./pricing";

/** Coins with options on Deribit. BTC and ETH options are paid in the coin, the others in USDC. */
export const OPTION_COINS = ["BTC", "ETH", "SOL", "XRP", "HYPE", "AVAX", "TRX"] as const;
export const hasOptions = (coin: string): boolean => (OPTION_COINS as readonly string[]).includes(coin);
export const paidInCoin = (coin: string): boolean => coin === "BTC" || coin === "ETH";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** "29JAN27" -> 08:00 UTC that day; null if it is no date. */
export function expiryTime(label: string): number | null {
  const m = /^(\d{1,2})([A-Z]{3})(\d{2})$/.exec(label), month = m ? MONTHS.indexOf(m[2]!) : -1;
  if (!m || month < 0) return null;
  const t = new Date(Date.UTC(2000 + +m[3]!, month, +m[1]!, 8));
  return t.getUTCDate() === +m[1]! ? t.getTime() : null;
}
export const expiryLabel = (t: number): string => { const d = new Date(t); return `${d.getUTCDate()}${MONTHS[d.getUTCMonth()]}${String(d.getUTCFullYear() % 100).padStart(2, "0")}`; };

export interface Parsed { coin: string; label: string; expiry: number; strike: number; kind: Kind }
/** "BTC-29JAN27-42000-C" and "XRP_USDC-25DEC26-1d95-P" (the d is a decimal point). */
export function parseName(name: string): Parsed | null {
  const m = /^([A-Z0-9]+)(?:_USDC)?-(\d{1,2}[A-Z]{3}\d{2})-(\d+(?:d\d+)?)-([CP])$/.exec(name), expiry = m ? expiryTime(m[2]!) : null;
  return m && expiry ? { coin: m[1]!, label: m[2]!, expiry, strike: Number(m[3]!.replace("d", ".")), kind: m[4] === "C" ? "call" : "put" } : null;
}

/** One line of Deribit's overview. Prices of BTC and ETH options are in the coin. */
export interface Summary {
  instrument_name: string; bid_price: number | null; ask_price: number | null; mark_iv: number; mark_price: number; open_interest: number; volume: number;
  underlying_price: number; estimated_delivery_price: number; creation_timestamp: number;
}
export interface Option extends Parsed {
  name: string;
  /** Dollars per coin, as everything below. */
  bid: number | null; ask: number | null;
  /** Volatility at which the exchange marks it, 0.6 = 60 %. */
  iv: number;
  /** Coins open, and coins traded in 24 hours. */
  open: number; volume: number;
}
export interface Expiry {
  label: string; time: number; years: number;
  /** Futures price for this expiry. */
  forward: number;
  strikes: number[];
  calls: Map<number, Option>; puts: Map<number, Option>;
}
export interface Chain { coin: string; index: number; /** When the index price was received (ms). */ indexAt: number; time: number; expiries: Expiry[] }

const middle = (v: number[]): number => { const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k]! : (s[k - 1]! + s[k]!) / 2; };

/**
 * Builds the chain from the overview. `live` holds newer volatilities (and best prices), `index` the newest index
 * price: the futures prices move along with it until the next overview.
 */
export function buildChain(coin: string, rows: readonly Summary[], now: number, live?: { iv: ReadonlyMap<string, number>; quotes: ReadonlyMap<string, { bid: number | null; ask: number | null }>; index: number | null; indexAt?: number }): Chain | null {
  const by = new Map<string, { p: Parsed; r: Summary }[]>();
  for (const r of rows) {
    const p = parseName(r.instrument_name);
    // Both families exist for BTC and ETH; the one paid in the coin is by far the larger.
    if (!p || p.coin !== coin || r.instrument_name.includes("_USDC") === paidInCoin(coin) || p.expiry <= now || !(r.mark_iv > 0) || !(r.underlying_price > 0)) continue;
    const list = by.get(p.label); if (list) list.push({ p, r }); else by.set(p.label, [{ p, r }]);
  }
  if (!by.size) return null;
  const all = [...by.values()].flat(), old = middle(all.map((x) => x.r.estimated_delivery_price)), index = live?.index ?? old, moved = index / old;
  const expiries = [...by].map(([label, list]): Expiry => {
    const time = list[0]!.p.expiry, forward = middle(list.map((x) => x.r.underlying_price)) * moved, unit = paidInCoin(coin) ? forward : 1;
    const calls = new Map<number, Option>(), puts = new Map<number, Option>();
    for (const { p, r } of list) {
      const q = live?.quotes.get(r.instrument_name) ?? { bid: r.bid_price, ask: r.ask_price };
      (p.kind === "call" ? calls : puts).set(p.strike, { ...p, name: r.instrument_name, bid: q.bid === null ? null : q.bid * unit, ask: q.ask === null ? null : q.ask * unit,
        iv: live?.iv.get(r.instrument_name) ?? r.mark_iv / 100, open: r.open_interest || 0, volume: r.volume || 0 });
    }
    return { label, time, years: (time - now) / YEAR_MS, forward, strikes: [...new Set(list.map((x) => x.p.strike))].sort((a, b) => a - b), calls, puts };
  }).sort((a, b) => a.time - b.time);
  const time = Math.max(...all.map((x) => x.r.creation_timestamp));
  return { coin, index, indexAt: live?.index != null && live.indexAt ? live.indexAt : time, time, expiries };
}

export const optionAt = (e: Expiry, strike: number, kind: Kind): Option | undefined => (kind === "call" ? e.calls : e.puts).get(strike);
export const greeksOf = (e: Expiry, o: Option) => greeks(o.kind, e.forward, o.strike, o.iv, e.years);
/** The strike nearest to a price. */
export const nearest = (strikes: readonly number[], at: number): number => strikes.reduce((b, s) => (Math.abs(s - at) < Math.abs(b - at) ? s : b), strikes[0]!);

// ---- volatility by strike -----------------------------------------------------------------------

/** Call and put of one strike share their volatility on Deribit. */
export const ivAt = (e: Expiry, strike: number): number | null => (e.calls.get(strike) ?? e.puts.get(strike))?.iv ?? null;

/** Volatility for any strike: straight line between the listed strikes (on a logarithmic scale), level beyond the outermost. */
export function volAt(e: Expiry, strike: number): number {
  const s = e.strikes;
  let k = s.findIndex((x) => x >= strike);
  if (k < 0) return ivAt(e, s[s.length - 1]!)!;
  if (k === 0 || s[k] === strike) return ivAt(e, s[k]!)!;
  k -= 1;
  const w = Math.log(strike / s[k]!) / Math.log(s[k + 1]! / s[k]!);
  return ivAt(e, s[k]!)! * (1 - w) + ivAt(e, s[k + 1]!)! * w;
}
export const atmVol = (e: Expiry): number => volAt(e, e.forward);

const callDelta = (e: Expiry, strike: number): number => greeks("call", e.forward, strike, volAt(e, strike), e.years).delta;
/** The strike whose call has this delta (a 25-delta put is the strike of the 75-delta call); null beyond the listed strikes. */
export function strikeAtDelta(e: Expiry, delta: number): number | null {
  const low = Math.log(e.strikes[0]!), high = Math.log(e.strikes[e.strikes.length - 1]!), STEPS = 160;
  let a = e.strikes[0]!, da = callDelta(e, a);
  for (let k = 1; k <= STEPS; k++) {
    const b = Math.exp(low + (high - low) * k / STEPS), db = callDelta(e, b);
    if (da >= delta && db < delta) return a + (b - a) * (da - delta) / (da - db);
    a = b; da = db;
  }
  return null;
}
export const volAtDelta = (e: Expiry, delta: number): number | null => { const k = strikeAtDelta(e, delta); return k === null ? null : volAt(e, k); };

export interface Skew { atm: number; put25: number | null; call25: number | null; put10: number | null; call10: number | null; /** Calls minus puts. */ tilt: number | null; /** Wings above the middle. */ wings: number | null }
export function skewOf(e: Expiry): Skew {
  const atm = atmVol(e), put25 = volAtDelta(e, 0.75), call25 = volAtDelta(e, 0.25);
  return { atm, put25, call25, put10: volAtDelta(e, 0.9), call10: volAtDelta(e, 0.1), tilt: put25 === null || call25 === null ? null : call25 - put25, wings: put25 === null || call25 === null ? null : (call25 + put25) / 2 - atm };
}

/** At-the-money volatility for any length: variance grows evenly between two expiries. Null outside of them. */
export function atmFor(c: Chain, years: number): number | null {
  const list = c.expiries, k = list.findIndex((e) => e.years >= years);
  if (k < 0) return null;
  const b = list[k]!;
  if (k === 0) return b.years - years < 1 / 365 ? atmVol(b) : null;
  const a = list[k - 1]!, va = atmVol(a) ** 2 * a.years, vb = atmVol(b) ** 2 * b.years;
  return Math.sqrt((va + (vb - va) * (years - a.years) / (b.years - a.years)) / years);
}

/**
 * How likely option prices make a price above `strike` at expiry: the slope of call prices between two close strikes.
 * It contains what buyers pay for safety, so it is no forecast.
 */
export function chanceAbove(e: Expiry, strike: number): number {
  // Far below every listed strike the two call prices differ by less than the computer's precision.
  if (strike <= e.strikes[0]! * 0.01) return 1;
  const h = strike * 0.005, at = (k: number) => price("call", e.forward, k, volAt(e, k), e.years);
  // Next to a kink of the interpolated line the slope can leave the range slightly.
  return Math.min(1, Math.max(0, (at(strike - h) - at(strike + h)) / (2 * h)));
}

/** The price moves one standard deviation by expiry, as a share. */
export const expectedMove = (e: Expiry): number => atmVol(e) * Math.sqrt(e.years);
export const totals = (e: Expiry): { calls: number; puts: number; callVolume: number; putVolume: number } => {
  const sum = (m: Map<number, Option>, key: "open" | "volume") => [...m.values()].reduce((a, o) => a + o[key], 0);
  return { calls: sum(e.calls, "open"), puts: sum(e.puts, "open"), callVolume: sum(e.calls, "volume"), putVolume: sum(e.puts, "volume") };
};
/** The expiry closest to a month away: long enough to be traded well, short enough to mean something. */
export const usual = (c: Chain): Expiry => c.expiries.reduce((b, e) => (Math.abs(e.years * 365 - 30) < Math.abs(b.years * 365 - 30) ? e : b), c.expiries[0]!);
