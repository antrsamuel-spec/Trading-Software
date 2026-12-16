/** Daily prices since a market opened, and what past volatility looked like (D-127). */
import { candles } from "../live/oneMarket";
import { changes, volatility, type Candle } from "../terminal/compare";
import type { Day } from "./feed";

const DAY = 86_400, kept = new Map<string, { at: number; data: Promise<Candle[]> }>();
/** Every daily candle of a market (UTC days), oldest first; the last one is still forming. */
export function dailyHistory(binance: string): Promise<Candle[]> {
  const have = kept.get(binance);
  if (have && Date.now() - have.at < 600_000) return have.data;
  const load = async () => {
    const all: Candle[] = [];
    for (let from = Date.UTC(2019, 8, 1), n = 0; n < 8; n++) {
      const part = await candles(binance, "1d", 1500, from);
      all.push(...part);
      if (part.length < 1500) break;
      from = (part[part.length - 1]!.time + DAY) * 1000;
    }
    return all;
  };
  const data = load();
  kept.set(binance, { at: Date.now(), data });
  data.catch(() => kept.delete(binance));
  return data;
}

/** Volatility of the past `days` days, for every day, in percent a year. Only finished days count. */
export function realised(daily: readonly Candle[], days: number): Day[] {
  const done = daily.slice(0, -1), moves = changes(done.map((c) => c.close)), out: Day[] = [];
  for (let k = days; k <= moves.length; k++) { const v = volatility(moves.slice(k - days, k), DAY); if (v !== null) out.push({ time: done[k]!.time, value: v * 100 }); }
  return out;
}
export interface Band { days: number; now: number; low: number; middle: number; high: number; /** Share of days that were calmer than now. */ rank: number }
/** For each length: volatility now against its range since `from` (seconds). */
export function bands(daily: readonly Candle[], lengths: readonly number[], from: number): Band[] {
  return lengths.flatMap((days) => {
    const all = realised(daily, days).filter((d) => d.time >= from).map((d) => d.value);
    if (all.length < 30) return [];
    const now = all[all.length - 1]!, s = [...all].sort((a, b) => a - b);
    return [{ days, now, low: s[0]!, middle: s[Math.floor((s.length - 1) / 2)]!, high: s[s.length - 1]!, rank: s.filter((v) => v < now).length / s.length }];
  });
}
/** What options expected (DVOL, 30 days) against what followed: pairs of days 30 days apart. */
export function expectedAndCame(index: readonly Day[], daily: readonly Candle[], from: number): { days: number; average: number; share: number } | null {
  const later = new Map(realised(daily, 30).map((d) => [d.time - 30 * DAY, d.value]));
  const gaps = index.flatMap((d) => { const came = later.get(d.time); return d.time >= from && came !== undefined ? [d.value - came] : []; });
  return gaps.length < 60 ? null : { days: gaps.length, average: gaps.reduce((a, v) => a + v, 0) / gaps.length, share: gaps.filter((g) => g > 0).length / gaps.length };
}
