/**
 * The maths behind COMP, CORR and the performance lines of DES (D-125). Pure functions on candles, so they are
 * tested without a browser. The last candle of a series is the one still forming: it counts for "price now", but
 * not for volatility or correlation.
 */
import type { SymbolInfo } from "../api";
import { assetOf, classOf, isCoin } from "../assets";
import { exactTicker } from "../tickers";

export interface Candle { time: number; open: number; high: number; low: number; close: number; /** In dollars, where it was asked for. */ volume?: number }

const YEAR = 365 * 86_400;

/** Periods of COMP and CORR. One candle more than the period is long: the last one has just begun. */
export const SPANS = [
  { id: "7D", label: "7 days", interval: "1h", candle: "1-hour", limit: 169, step: 3600 },
  { id: "30D", label: "30 days", interval: "4h", candle: "4-hour", limit: 181, step: 14_400 },
  { id: "90D", label: "90 days", interval: "1d", candle: "daily", limit: 91, step: 86_400 },
  { id: "1Y", label: "1 year", interval: "1d", candle: "daily", limit: 366, step: 86_400 },
];
const MOST_OTHERS = 5;

/** "ETH SOL 90D": the markets to compare with `self`, and the period. Without one: Bitcoin for a coin, the S&P 500 for a stock, Ether and Solana for Bitcoin. */
export function compareArgs(arg: string, symbols: readonly SymbolInfo[], self: string): { span: (typeof SPANS)[number]; others: SymbolInfo[] } {
  const words = arg.trim().split(/[\s,]+/).filter(Boolean), list = symbols as SymbolInfo[];
  const span = SPANS.find((s) => words.some((w) => w.toUpperCase() === s.id)) ?? SPANS[1]!;
  const read = (w: readonly string[]) => [...new Set(w.map((x) => exactTicker(list, x)).filter((s): s is SymbolInfo => !!s?.binance_symbol && s.symbol !== self))].slice(0, MOST_OTHERS);
  const typed = read(words.filter((w) => w.toUpperCase() !== span.id));
  const me = symbols.find((s) => s.symbol === self), usual = self === "BTC" ? ["ETH", "SOL"] : !me || isCoin(me) ? ["BTC"] : [...(assetOf(me)?.of ? [assetOf(me)!.of!] : []), ...(classOf(me) === "STOCKS" ? ["SPY", "QQQ"] : ["XAU", "SPY"]), "BTC"];
  return { span, others: typed.length ? typed : read(usual).slice(0, self === "BTC" ? 2 : !me || isCoin(me) ? 1 : 3) };
}

/** Keeps the candles that every series has, so that all lines start at the same moment. */
export function align(series: readonly (readonly Candle[])[]): Candle[][] {
  if (!series.length) return [];
  const maps = series.map((s) => new Map(s.map((c) => [c.time, c])));
  const times = series[0]!.map((c) => c.time).filter((t) => maps.every((m) => m.has(t))).sort((a, b) => a - b);
  return maps.map((m) => times.map((t) => m.get(t)!));
}

/** Logarithmic changes from close to close. */
export const changes = (close: readonly number[]): number[] => close.slice(1).map((c, i) => Math.log(c / close[i]!));

const mean = (v: readonly number[]): number => v.reduce((a, x) => a + x, 0) / v.length;
function spread(a: readonly number[], b: readonly number[]): number {
  const x = mean(a), y = mean(b);
  return a.reduce((s, v, i) => s + (v - x) * (b[i]! - y), 0) / (a.length - 1);
}

/** Correlation of two rows of changes, between -1 and 1; null with fewer than 10 or without any movement. */
export function correlation(a: readonly number[], b: readonly number[]): number | null {
  if (a.length !== b.length || a.length < 10) return null;
  const v = spread(a, a) * spread(b, b);
  return v > 0 ? Math.max(-1, Math.min(1, spread(a, b) / Math.sqrt(v))) : null;
}

/** How far `a` usually moved when `b` moved 1 %. */
export function beta(a: readonly number[], b: readonly number[]): number | null {
  if (a.length !== b.length || a.length < 10) return null;
  const v = spread(b, b);
  return v > 0 ? spread(a, b) / v : null;
}

/** Typical size of the changes, scaled to a year (0.8 = 80 %). `step` is the length of one candle in seconds. */
export function volatility(moves: readonly number[], step: number): number | null {
  return moves.length < 10 ? null : Math.sqrt(spread(moves, moves) * (YEAR / step));
}

/** Deepest fall from an earlier high, as a share below zero. */
export function drawdown(values: readonly number[]): number {
  let top = -Infinity, worst = 0;
  for (const v of values) { top = Math.max(top, v); worst = Math.min(worst, v / top - 1); }
  return worst;
}

export interface Compared { change: number; volatility: number | null; drawdown: number; correlation: number | null; beta: number | null; line: { time: number; value: number }[] }

/**
 * Every series against the first, all from the same start. `now` are live prices that replace the last close.
 * The line is the change since the start, in percent.
 */
export function compareAll(series: readonly (readonly Candle[])[], step: number, now: readonly (number | null)[] = []): { start: number; rows: Compared[] } | null {
  const same = align(series);
  if (!same.length || same[0]!.length < 2) return null;
  const moves = same.map((s) => changes(s.slice(0, -1).map((c) => c.close)));
  return {
    start: same[0]![0]!.time,
    rows: same.map((s, k) => {
      // The opening price of the first candle is the price at the start.
      const first = s[0]!.open, close = s.map((c) => c.close);
      if (now[k] != null) close[close.length - 1] = now[k]!;
      return {
        change: close[close.length - 1]! / first - 1, volatility: volatility(moves[k]!, step), drawdown: drawdown([first, ...close]),
        correlation: k ? correlation(moves[k]!, moves[0]!) : null, beta: k ? beta(moves[k]!, moves[0]!) : null,
        // Every point is the price when its candle opened; the last one is the price now, so no point lies in the future.
        line: s.map((c, i) => ({ time: c.time, value: ((i === s.length - 1 ? close[i]! : c.open) / first - 1) * 100 })),
      };
    }),
  };
}

/** Correlation of every pair, each over the candles both have. */
export function correlations(series: readonly (readonly Candle[])[]): (number | null)[][] {
  return series.map((a, i) => series.map((b, k) => {
    if (i === k) return 1;
    const [x, y] = align([a.slice(0, -1), b.slice(0, -1)]);
    return correlation(changes(x!.map((c) => c.close)), changes(y!.map((c) => c.close)));
  }));
}

export interface Performance { days: number; since: number; change: number }
/** Change from midnight UTC `days` days ago until now; left out when the market did not exist then. `daily` are days, oldest first. */
export function performance(daily: readonly Candle[], price: number, spans: readonly number[]): Performance[] {
  const today = daily[daily.length - 1]?.time ?? 0;
  return spans.flatMap((days) => {
    const c = daily.find((x) => x.time === today - days * 86_400);
    return c ? [{ days, since: c.time, change: price / c.open - 1 }] : [];
  });
}

/** Highest and lowest price of the last 365 days (or since the market opened). */
export function yearRange(daily: readonly Candle[]): { high: number; low: number; days: number } | null {
  const y = daily.slice(-365);
  return y.length ? { high: Math.max(...y.map((c) => c.high)), low: Math.min(...y.map((c) => c.low)), days: y.length } : null;
}
