/** How a candle chart looks (D-107): candle style, price scale, crosshair and grid, per chart. Display only. */
import { cleanLook, type Look } from "./look";

export type CandleStyle = "candles" | "hollow" | "heikin";
export type PriceScaleKind = "normal" | "log" | "percent";

export interface ChartStyle {
  candle: CandleStyle;
  scale: PriceScaleKind;
  /** The crosshair snaps to the close */
  magnet: boolean;
  grid: boolean;
  /** Every finer setting that was changed (D-168); absent: all as the theme has them. */
  look?: Look;
}

export const DEFAULT_STYLE: ChartStyle = { candle: "candles", scale: "normal", magnet: false, grid: true };
export const CANDLE_STYLES: Record<CandleStyle, string> = { candles: "Candles", hollow: "Hollow candles", heikin: "Heikin-Ashi" };
export const SCALES: Record<PriceScaleKind, string> = { normal: "Price", log: "Logarithmic", percent: "Percent" };

export function cleanStyle(raw: unknown): ChartStyle {
  const r = (raw ?? {}) as Partial<ChartStyle>;
  const look = cleanLook(r.look);
  return {
    ...(Object.keys(look).length ? { look } : {}),
    candle: r.candle && r.candle in CANDLE_STYLES ? r.candle : DEFAULT_STYLE.candle,
    scale: r.scale && r.scale in SCALES ? r.scale : DEFAULT_STYLE.scale,
    magnet: r.magnet === true,
    grid: r.grid !== false,
  };
}

export interface Ohlc { time: number; open: number; high: number; low: number; close: number }

/**
 * Heikin-Ashi candles: close = average of the four prices, open = middle of the previous Heikin-Ashi candle's body.
 * They smooth the picture, so their open and close are not real prices; the readout keeps showing the real ones.
 */
export function heikinAshi<T extends Ohlc>(bars: readonly T[], before: Ohlc | null = null): Ohlc[] {
  const out: Ohlc[] = [];
  let prev = before;
  for (const b of bars) {
    const close = (b.open + b.high + b.low + b.close) / 4;
    const open = prev ? (prev.open + prev.close) / 2 : (b.open + b.close) / 2;
    const ha = { time: b.time, open, high: Math.max(b.high, open, close), low: Math.min(b.low, open, close), close };
    out.push(ha);
    prev = ha;
  }
  return out;
}
