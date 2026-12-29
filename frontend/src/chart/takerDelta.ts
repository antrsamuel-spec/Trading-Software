/**
 * Delta from the exchange's own candles, which say how much of each was bought by the side that took the price
 * (brief item 25): for the perpetual contract and the spot market, and where price and the perpetual's running
 * total disagree.
 */
export interface TakerData { perp: Map<number, number>; spot: Map<number, number> | null }

/** Candle rows: open time in place 0, volume in place 5, taker buy volume in place 9. */
export function takerRows(rows: readonly (readonly unknown[])[]): Map<number, number> {
  return new Map(rows.map((r) => [Number(r[0]) / 1000, 2 * Number(r[9]) - Number(r[5])] as [number, number]).filter(([t, d]) => Number.isFinite(t) && Number.isFinite(d)));
}

export function cumulative(bars: readonly { time: number }[], delta: ReadonlyMap<number, number>): (number | null)[] {
  let sum = 0;
  return bars.map((b) => {
    const d = delta.get(b.time);
    if (d === undefined) { sum = 0; return null; }
    return (sum += d);
  });
}

/**
 * "sell": the candle's high is above the highs of the `look` candles before it, but the running delta is below its
 * highest of those candles: the new high came on less buying. "buy" is the mirror image at a new low.
 */
export function divergences(bars: readonly { high: number; low: number }[], cvd: readonly (number | null)[], look: number): { index: number; side: "buy" | "sell" }[] {
  const out: { index: number; side: "buy" | "sell" }[] = [];
  for (let i = look; i < bars.length - 1; i++) {
    const now = cvd[i], before = cvd.slice(i - look, i);
    if (now == null || before.some((v) => v == null)) continue;
    const window = bars.slice(i - look, i);
    if (bars[i]!.high > Math.max(...window.map((b) => b.high)) && now < Math.max(...(before as number[]))) out.push({ index: i, side: "sell" });
    else if (bars[i]!.low < Math.min(...window.map((b) => b.low)) && now > Math.min(...(before as number[]))) out.push({ index: i, side: "buy" });
  }
  return out;
}
