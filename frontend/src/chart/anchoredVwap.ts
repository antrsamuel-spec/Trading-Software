/** Volume-weighted average price from a candle the user chose (OBRIUM item 21): sum of price × volume ÷ sum of volume. */
export interface VwapBar { time: number; high: number; low: number; close: number; volume: number }
export interface VwapPoint { time: number; mean: number; spread: number }

/** One point per candle from the one holding `from`; null if the history does not reach back that far. */
export function anchoredVwap(bars: readonly VwapBar[], from: number): VwapPoint[] | null {
  if (!bars.length || from < bars[0]!.time) return null;
  let start = 0;
  while (start + 1 < bars.length && bars[start + 1]!.time <= from) start++;
  const out: VwapPoint[] = [];
  let pv = 0, volume = 0, squares = 0;
  for (let i = start; i < bars.length; i++) {
    const b = bars[i]!, price = (b.high + b.low + b.close) / 3;
    pv += price * b.volume;
    squares += price * price * b.volume;
    volume += b.volume;
    if (volume <= 0) continue;
    const mean = pv / volume;
    out.push({ time: b.time, mean, spread: Math.sqrt(Math.max(0, squares / volume - mean * mean)) });
  }
  return out;
}
