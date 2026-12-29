/** Older candles, loaded as the chart is scrolled left (brief item 24). */
import { secondsOf } from "./intervals";

/** The most candles added in front, so that a chart stays quick. */
export const MOST_OLDER = 60_000;
/** Scrolled this close to the first candle, more is asked for. */
export const ASK_AT = 40;

export function chunkDays(interval: string): number {
  return Math.min(730, Math.max(2, Math.ceil(2000 * (secondsOf(interval) ?? 60) / 86_400)));
}

export function joinOlder<T extends { time: number }>(older: readonly T[], loaded: T[]): T[] {
  const first = loaded[0]?.time ?? Infinity;
  return older.length ? [...older.filter((b) => b.time < first), ...loaded] : loaded;
}

/** How many candles now stand before the one that was first. */
export function shifted(wasFirst: number | undefined, bars: readonly { time: number }[]): number {
  return wasFirst === undefined ? 0 : Math.max(0, bars.findIndex((b) => b.time === wasFirst));
}
