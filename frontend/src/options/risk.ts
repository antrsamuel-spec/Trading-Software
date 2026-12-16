/**
 * Stress tests of your own positions (D-127): every option is priced again for the changed market. Positions are typed
 * in by the visitor and stay in this browser; nothing is read from an exchange account.
 */
import { align, beta, changes, type Candle } from "../terminal/compare";
import { legGreeks, type Leg, type Quote, type Shift } from "./legs";
import type { Day } from "./feed";

export const RISK_KEY = "risk.v1";
const DAY = 86_400;
export const MOST_POSITIONS = 40;
export interface Position extends Leg { id: string; coin: string; entry: number }

const number = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
/** Accepts only known values: an old or edited entry cannot break the page. */
export function cleanPositions(raw: unknown): Position[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw as Partial<Position>[] : []).flatMap((p) => {
    const perp = p?.kind === "perp";
    if (!p || typeof p.id !== "string" || !p.id || p.id.length > 40 || seen.has(p.id) || typeof p.coin !== "string" || !/^[\p{L}\p{N}_]{1,24}$/u.test(p.coin) || !(perp || p.kind === "call" || p.kind === "put")
      || !number(p.qty) || p.qty === 0 || Math.abs(p.qty) > 1e12 || !number(p.entry) || p.entry < 0 || (!perp && (!number(p.strike) || p.strike <= 0 || !number(p.expiry) || p.expiry <= 0))) return [];
    seen.add(p.id);
    return [{ id: p.id, coin: p.coin, kind: p.kind!, qty: p.qty, entry: p.entry, strike: perp ? 0 : p.strike!, expiry: perp ? 0 : p.expiry! }];
  }).slice(0, MOST_POSITIONS);
}
let state: Position[] | null = null;
const listeners = new Set<() => void>();
export function positions(): Position[] {
  if (!state) { try { state = cleanPositions(JSON.parse(localStorage.getItem(RISK_KEY) ?? "null")); } catch { state = []; } }
  return state;
}
export const subscribePositions = (fn: () => void): (() => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
function put(next: Position[]): void {
  state = next;
  try { localStorage.setItem(RISK_KEY, JSON.stringify(next)); } catch { /* kept until the page closes */ }
  for (const fn of listeners) fn();
}
/** Returns false when there is no room for all of them. */
export function addPositions(list: readonly Omit<Position, "id">[]): boolean {
  if (positions().length + list.length > MOST_POSITIONS) return false;
  const stamp = Date.now().toString(36);
  put([...positions(), ...list.map((p, i) => ({ id: `${stamp}-${i}-${Math.random().toString(36).slice(2, 7)}`, coin: p.coin, kind: p.kind, qty: p.qty, strike: p.strike, expiry: p.expiry, entry: p.entry }))]);
  return true;
}
export const removePosition = (id: string): void => put(positions().filter((p) => p.id !== id));
export const clearPositions = (): void => put([]);
export function resetPositions(): void { state = null; }

// ---- values ----------------------------------------------------------------------------------------

export interface Held { p: Position; q: Quote }
/** Dollars a position is worth; a perpetual has no value of its own, only a profit. */
export const valueOf = ({ p, q }: Held, s?: Shift): number => p.qty * legGreeks(p, q, s).price;
export const profitOf = (h: Held): number => valueOf(h) - h.p.qty * h.p.entry;
/** What a change of the market adds or takes. */
export const gainOf = (h: Held, s: Shift): number => valueOf(h, s) - valueOf(h);

export interface Exposure { /** Dollars gained when the coin rises 1 %, all else equal. */ delta: number; /** Change of that number after a 1 % rise. */ gamma: number; /** Dollars per point of volatility. */ vega: number; /** Dollars per day. */ theta: number; /** Dollars of the coin the position stands for. */ size: number }
export function exposure(h: Held): Exposure {
  const g = legGreeks(h.p, h.q), f = h.q.forward, n = h.p.qty;
  return { delta: n * g.delta * f / 100, gamma: n * g.gamma * f * f / 1e4, vega: n * g.vega, theta: n * g.theta, size: n * g.delta * f };
}
export const total = (list: readonly Exposure[]): Exposure => list.reduce((a, e) => ({ delta: a.delta + e.delta, gamma: a.gamma + e.gamma, vega: a.vega + e.vega, theta: a.theta + e.theta, size: a.size + e.size }), { delta: 0, gamma: 0, vega: 0, theta: 0, size: 0 });

/** A move of 30-day volatility, for an option with `years` left: longer ones move less (square root of time). */
export const volFor = (points: number, years: number): number => points * Math.min(1, Math.sqrt(30 / 365 / Math.max(years, 1e-6)));

// ---- past markets ------------------------------------------------------------------------------------

/** What each coin's past says: daily candles, and for BTC and ETH the 30-day volatility options expected. */
export interface Past { daily: ReadonlyMap<string, readonly Candle[]>; vol: ReadonlyMap<string, readonly Day[]> }
export interface Episode { id: string; name: string; /** Last close before, and last close of the episode (UTC days). */ from: string; to: string }
/** Large moves of Bitcoin or Ether, from close to close. Chosen by size from Binance's daily prices since 2019. */
export const EPISODES: Episode[] = [
  { id: "covid", name: "Covid panic", from: "2020-03-11", to: "2020-03-12" },
  { id: "may21", name: "Sell-off of May 2021", from: "2021-05-16", to: "2021-05-19" },
  { id: "terra", name: "Collapse of Terra", from: "2022-05-04", to: "2022-05-12" },
  { id: "jun22", name: "Crisis of the crypto lenders", from: "2022-06-10", to: "2022-06-18" },
  { id: "ftx", name: "Collapse of FTX", from: "2022-11-05", to: "2022-11-09" },
  { id: "aug24", name: "Sell-off of August 2024", from: "2024-08-01", to: "2024-08-05" },
  { id: "oct25", name: "Liquidations of 10 October 2025", from: "2025-10-09", to: "2025-10-10" },
  { id: "feb26", name: "Sell-off of February 2026", from: "2026-02-02", to: "2026-02-05" },
  { id: "dec26", name: "Sell-off of December 2026", from: "2026-12-02", to: "2026-12-05" },
  { id: "mar23", name: "Rally of March 2023", from: "2023-03-10", to: "2023-03-14" },
  { id: "may25", name: "Ether's rally of May 2025", from: "2025-05-07", to: "2025-05-10" },
  { id: "aug26", name: "Rally of August 2026", from: "2026-08-18", to: "2026-08-21" },
];
const day = (d: string): number => Date.parse(`${d}T00:00:00Z`) / 1000;

/** How far `coin` usually moved per 1 % of Bitcoin over the last year; 1 for Bitcoin, null without enough days. */
export function betaOf(coin: string, past: Past): number | null {
  if (coin === "BTC") return 1;
  const c = past.daily.get(coin), b = past.daily.get("BTC");
  if (!c || !b) return null;
  const [x, y] = align([c.slice(-367, -1), b.slice(-367, -1)]);
  return beta(changes(x!.map((v) => v.close)), changes(y!.map((v) => v.close)));
}

export interface Move { price: number; /** Estimated from Bitcoin's move, because the coin had no price then. */ guessed: boolean }
export function moveOf(coin: string, e: Episode, past: Past): Move | null {
  const at = (c: string): number | null => {
    const list = past.daily.get(c), a = list?.find((x) => x.time === day(e.from)), b = list?.find((x) => x.time === day(e.to));
    return a && b ? b.close / a.close - 1 : null;
  };
  const own = at(coin);
  if (own !== null) return { price: own, guessed: false };
  const b = betaOf(coin, past), btc = at("BTC");
  return b === null || btc === null ? null : { price: Math.max(-0.95, b * btc), guessed: true };
}
/** Change of the volatility options expected, in points (0.1 = 10); null before March 2021. Other coins use Bitcoin's. */
export function volMove(coin: string, e: Episode, past: Past): number | null {
  const list = past.vol.get(coin === "ETH" ? "ETH" : "BTC"), a = list?.find((x) => x.time === day(e.from)), b = list?.find((x) => x.time === day(e.to));
  return a && b ? (b.value - a.value) / 100 : null;
}

export interface Replay { episode: Episode; btc: number | null; vol: number | null; gain: number; guessed: boolean; /** No move known for one of the coins. */ missing: boolean }
/** Today's positions through a past episode. No days pass: the loss of time value is left out. */
export function replay(held: readonly Held[], past: Past): Replay[] {
  return EPISODES.map((e) => {
    const r: Replay = { episode: e, btc: moveOf("BTC", e, past)?.price ?? null, vol: volMove("BTC", e, past), gain: 0, guessed: false, missing: false };
    for (const h of held) {
      const m = moveOf(h.p.coin, e, past);
      if (!m) { r.missing = true; continue; }
      r.guessed ||= m.guessed;
      r.gain += gainOf(h, { price: m.price, vol: volFor(volMove(h.p.coin, e, past) ?? 0, h.q.years), days: 0 });
    }
    return r;
  });
}

export interface Daily { days: number; since: number; /** Results of every day, worst first. */ results: { time: number; gain: number }[] }
/** Today's positions through each of the last `count` finished days that all coins have. */
export function everyDay(held: readonly Held[], past: Past, count: number): Daily | null {
  const coins = [...new Set(held.map((h) => h.p.coin))];
  if (!coins.length || coins.some((c) => !past.daily.get(c)?.length)) return null;
  const rows = align(coins.map((c) => past.daily.get(c)!.slice(0, -1))), times = rows[0]!.map((c) => c.time), from = Math.max(1, times.length - count);
  const vols = new Map((["BTC", "ETH"] as const).map((c) => [c as string, new Map((past.vol.get(c) ?? []).map((d) => [d.time, d.value / 100]))]));
  const results: { time: number; gain: number }[] = [];
  for (let k = from; k < times.length; k++) {
    if (times[k]! - times[k - 1]! !== DAY) continue;
    const gain = held.reduce((a, h) => {
      const s = rows[coins.indexOf(h.p.coin)]!, v = vols.get(h.p.coin === "ETH" ? "ETH" : "BTC")!, now = v.get(times[k]!), before = v.get(times[k - 1]!);
      return a + gainOf(h, { price: s[k]!.close / s[k - 1]!.close - 1, vol: now !== undefined && before !== undefined ? volFor(now - before, h.q.years) : 0, days: 0 });
    }, 0);
    results.push({ time: times[k]!, gain });
  }
  return results.length ? { days: results.length, since: Math.min(...results.map((r) => r.time)), results: results.sort((a, b) => a.gain - b.gain) } : null;
}
/** The loss that only `1 - level` of the days exceeded, and the average of those days. Positive numbers are losses. */
export function valueAtRisk(d: Daily, level: number): { loss: number; beyond: number } {
  const n = Math.max(1, Math.ceil(d.results.length * (1 - level) - 1e-9)), tail = d.results.slice(0, n);
  return { loss: -tail[n - 1]!.gain, beyond: -tail.reduce((a, r) => a + r.gain, 0) / n };
}
