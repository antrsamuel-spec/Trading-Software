/**
 * Option prices and Greeks (D-127): Black's formula on the futures price of the same expiry, interest rate zero,
 * 365-day years. That is how Deribit marks its options, so the numbers can be compared with the exchange's.
 * Prices are in dollars for an option on one coin.
 */
export type Kind = "call" | "put";
export const YEAR_MS = 365 * 86_400_000;

/** Normal distribution function (West 2005, after Hart: exact to about 15 digits). */
export function ncdf(x: number): number {
  const z = Math.abs(x);
  if (z > 37) return x > 0 ? 1 : 0;
  const e = Math.exp(-z * z / 2);
  let p: number;
  if (z < 7.07106781186547) {
    const a = ((((((3.52624965998911e-2 * z + 0.700383064443688) * z + 6.37396220353165) * z + 33.912866078383) * z + 112.079291497871) * z + 221.213596169931) * z + 220.206867912376);
    const b = (((((((8.83883476483184e-2 * z + 1.75566716318264) * z + 16.064177579207) * z + 86.7807322029461) * z + 296.564248779674) * z + 637.333633378831) * z + 793.826512519948) * z + 440.413735824752);
    p = e * a / b;
  } else p = e / (z + 1 / (z + 2 / (z + 3 / (z + 4 / (z + 0.65))))) / 2.506628274631;
  return x > 0 ? 1 - p : p;
}
const npdf = (x: number) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

export interface Greeks {
  price: number;
  /** Dollars per 1 $ move of the coin. */
  delta: number;
  /** Change of delta per 1 $ move. */
  gamma: number;
  /** Dollars per percentage point of volatility. */
  vega: number;
  /** Dollars per day that passes. */
  theta: number;
  /** Change of delta per percentage point of volatility. */
  vanna: number;
  /** Change of delta per day that passes. */
  charm: number;
}

/** `forward` is the futures price for the expiry, `vol` 0.6 = 60 % a year, `years` the time left. */
export function greeks(kind: Kind, forward: number, strike: number, vol: number, years: number): Greeks {
  const call = kind === "call", inside = Math.max(0, call ? forward - strike : strike - forward);
  if (!(years > 0) || !(vol > 0) || !(forward > 0)) return { price: inside, delta: inside > 0 ? (call ? 1 : -1) : 0, gamma: 0, vega: 0, theta: 0, vanna: 0, charm: 0 };
  const root = vol * Math.sqrt(years), d1 = Math.log(forward / strike) / root + root / 2, d2 = d1 - root, s = call ? 1 : -1, n = npdf(d1);
  return {
    price: s * (forward * ncdf(s * d1) - strike * ncdf(s * d2)), delta: s * ncdf(s * d1), gamma: n / (forward * root),
    vega: forward * n * Math.sqrt(years) / 100, theta: -forward * n * vol / (2 * Math.sqrt(years)) / 365,
    vanna: -n * d2 / vol / 100, charm: n * d2 / (2 * years) / 365,
  };
}
export const price = (kind: Kind, forward: number, strike: number, vol: number, years: number): number => greeks(kind, forward, strike, vol, years).price;

/** The volatility at which the formula gives this price; null if no volatility does. */
export function impliedVol(kind: Kind, value: number, forward: number, strike: number, years: number): number | null {
  const inside = Math.max(0, kind === "call" ? forward - strike : strike - forward), most = kind === "call" ? forward : strike;
  if (!(years > 0) || !(value > inside) || !(value < most)) return null;
  let low = 1e-4, high = 20;
  if (price(kind, forward, strike, high, years) < value) return null;
  for (let k = 0; k < 80; k++) { const mid = (low + high) / 2; if (price(kind, forward, strike, mid, years) < value) low = mid; else high = mid; }
  return (low + high) / 2;
}
