/** Forced orders per candle (OBRIUM item 9). The exchange reports only the largest one per second, so this is a floor. */
import type { Liquidation } from "../live/derivFeed";

/** The span the owner's recorder covered, the holes in it, and what it kept. */
export interface Recorded { from: number; to: number; holes: [number, number][]; list: Liquidation[] }
export interface LiqData { list: readonly Liquidation[]; since: number | null; recorded?: Recorded }
export interface LiqBuckets { perBar: ({ long: number; short: number } | null)[]; long: number; short: number }

/** `since` (ms) is when the stream was first heard: candles that ended before it are unknown, not empty. */
export function liqBuckets(bars: readonly { time: number }[], step: number, list: readonly Liquidation[], since: number | null, minUsd: number, recorded?: Recorded): LiqBuckets {
  const known = (start: number, end: number) => (since !== null && end > since)
    || (!!recorded && end > recorded.from && start <= recorded.to && !recorded.holes.some(([a, b]) => a <= start && b >= end));
  const perBar = bars.map((b) => (known(b.time * 1000, (b.time + step) * 1000) ? { long: 0, short: 0 } : null));
  let long = 0, short = 0;
  for (const x of list) {
    if (x.usd < minUsd) continue;
    const s = x.time / 1000;
    // The last candle that starts at or before the order holds it.
    let lo = 0, hi = bars.length - 1, at = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (bars[mid]!.time <= s) { at = mid; lo = mid + 1; } else hi = mid - 1; }
    const cell = at >= 0 && s < bars[at]!.time + step ? perBar[at] : null;
    if (!cell) continue;
    if (x.long) { cell.long += x.usd; long += x.usd; } else { cell.short += x.usd; short += x.usd; }
  }
  return { perBar, long, short };
}

/** The candles to mark on the price chart: where one side was closed out for at least `from` USDT (0: none). */
export function liqMarks(bars: readonly { time: number }[], buckets: LiqBuckets, from: number): { time: number; side: "long" | "short"; usd: number }[] {
  if (!(from > 0)) return [];
  return buckets.perBar.flatMap((c, i) => (["long", "short"] as const).filter((side) => (c?.[side] ?? 0) >= from).map((side) => ({ time: bars[i]!.time, side, usd: c![side] })));
}
