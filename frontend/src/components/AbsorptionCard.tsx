/** The numbers behind a heavy absorption mark (D-143), beside the candle under the mouse. */
import type { FootprintBar } from "../api";
import { compactUsd } from "../chart/liveHeatmap";
import type { Absorbed } from "../chart/volumeNodes";
import { compact } from "../footprintGrid";
import { usePid } from "../ids";

interface Props {
  /** `after`: candles until the low or high was broken, or candles it has held so far. */
  marks: (Absorbed & { broken: boolean; after: number })[];
  bar: FootprintBar | undefined;
  coin: string;
  digits: number;
  at: () => { x: number; y: number; width: number; height: number } | null;
}
const WIDTH = 304, HEIGHT = 200;
const candles = (n: number) => `${n} ${n === 1 ? "candle" : "candles"}`;

export function AbsorptionCard({ marks, bar, coin, digits, at }: Props) {
  const pid = usePid(), m = marks[0], place = m && bar ? at() : null;
  if (!m || !bar || !place) return null;
  const sell = m.side === "sell", end = sell ? "low" : "high", range = bar.high - bar.low;
  // Beside the candle, on the side with room, inside the chart.
  const left = place.x + 40 + WIDTH < place.width - 70 ? place.x + 40 : Math.max(4, place.x - 40 - WIDTH), top = Math.max(34, Math.min(place.y, place.height - HEIGHT - 8));
  const rows: [string, string][] = [
    [sell ? "Sold there" : "Bought there", `${compact(m.volume)} ${coin} (${compactUsd(m.volume * m.price)})`],
    ["Usual there", `${compact(m.usual)}, so ${m.times.toFixed(1)}×`],
    [sell ? "Bought in the same rows" : "Sold in the same rows", m.other > 0 ? `${compact(m.other)}, ${(m.volume / m.other).toFixed(1)} to 1` : "nothing"],
    ["Part of the candle's volume", `${((100 * m.volume) / bar.volume).toFixed(0)}%`],
    ["Busiest price", m.price.toFixed(digits)],
    ["Closed", range > 0 ? `${((100 * (sell ? bar.close - bar.low : bar.high - bar.close)) / range).toFixed(0)}% of the range away` : "–"],
    [`The ${end} ${(sell ? bar.low : bar.high).toFixed(digits)}`, m.broken ? `broken after ${candles(m.after)}` : m.after ? `has held for ${candles(m.after)}` : "newest candle"],
  ];
  return (
    <div id={pid("absorption-card")} className="absorption-card" data-side={m.side} style={{ left, top, width: WIDTH }}>
      <b className={sell ? "up" : "down"}>{sell ? "Selling absorbed at the low" : "Buying absorbed at the high"}</b>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  );
}
