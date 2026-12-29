/** Cumulative volume delta (the CVD window): bought minus sold of each candle, added up. */

/** "day": the total starts again at midnight UTC. "all": it runs over every candle loaded. */
export type Reset = "day" | "all";

/** Delta per candle (open time in seconds) as a running total, oldest first. */
export function running(delta: ReadonlyMap<number, number>, reset: Reset): { time: number; value: number }[] {
  let sum = 0, day = Number.NaN;
  return [...delta].sort((a, b) => a[0] - b[0]).map(([time, d]) => {
    const today = Math.floor(time / 86_400);
    if (reset === "day" && today !== day) { sum = 0; day = today; }
    sum += d;
    return { time, value: sum };
  });
}

/** The newest candles laid over the older ones, or null when candles are missing in between: then all are asked again. */
export function joined(old: ReadonlyMap<number, number>, fresh: ReadonlyMap<number, number>): Map<number, number> | null {
  if (!fresh.size) return new Map(old);
  const from = Math.min(...fresh.keys());
  if (old.size && !old.has(from) && from > Math.max(...old.keys())) return null;
  return new Map([...old, ...fresh]);
}
