/** Footprint cells drawn over the candles of the normal chart (D-131): zoomed in, each candle with trades opens into price
 * rows tinted by who was aggressive there, with bought and sold volume written in; zoomed out it is an ordinary candle. */
import type { IChartApi, IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesApi, ISeriesPrimitive, SeriesAttachedParameter, SeriesType, Time } from "lightweight-charts";

import type { FootprintBar } from "../api";
import { cellColor, compact } from "../footprintGrid";
import { fonts, palette } from "../theme";
import type { Ohlc } from "./style";

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];

/** Width of one bar on screen from which the cells replace the candle, and from which the numbers fit. */
export const CELLS_FROM_PX = 14, TEXT_FROM_PX = 74;
/** Width of a bar when a footprint chart opens. */
export const OPEN_BAR_PX = 92;
const TEXT_MIN_ROW_PX = 9;

export class FootprintLayer implements ISeriesPrimitive<Time> {
  private chart: IChartApi | null = null;
  private series: ISeriesApi<SeriesType> | null = null;
  private requestUpdate: (() => void) | null = null;
  private readonly view: IPrimitivePaneView;
  private bars: readonly FootprintBar[] = [];
  private rowSize = 1;
  private maxTotal = 0;
  private tip: Ohlc | null = null;

  /** `indexOf` gives a bar's place on the time axis (live bars are added to it as they open). */
  constructor(private readonly indexOf: (time: number) => number | undefined) {
    const renderer: IPrimitivePaneRenderer = { draw: (target) => this.draw(target) };
    this.view = { zOrder: () => "normal", renderer: () => renderer };
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this.chart = param.chart;
    this.series = param.series;
    this.requestUpdate = param.requestUpdate;
  }

  detached(): void { this.chart = null; this.series = null; this.requestUpdate = null; }
  paneViews(): readonly IPrimitivePaneView[] { return [this.view]; }
  updateAllViews(): void {}

  setData(bars: readonly FootprintBar[], rowSize: number): void {
    this.bars = bars;
    this.rowSize = rowSize;
    this.maxTotal = 0;
    for (const b of bars) for (const l of b.levels) if (l.total > this.maxTotal) this.maxTotal = l.total;
    this.requestUpdate?.();
  }

  /** The forming candle as it glides: its thin candle beside the cells moves with it. */
  setTip(tip: Ohlc | null): void { this.tip = tip; }

  /** True when bars are wide enough for cells. */
  opened(): boolean { return (this.chart?.timeScale().options().barSpacing ?? 0) >= CELLS_FROM_PX; }

  private draw(target: DrawTarget): void {
    const chart = this.chart, series = this.series;
    if (!chart || !series || !this.bars.length) return;
    const scale = chart.timeScale(), spacing = scale.options().barSpacing, range = scale.getVisibleLogicalRange();
    if (spacing < CELLS_FROM_PX || !range) return;
    const y = (price: number) => series.priceToCoordinate(price);
    target.useBitmapCoordinateSpace(({ context: ctx, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      const half = spacing * 0.46, size = this.rowSize;
      ctx.save();
      ctx.textBaseline = "middle";
      for (const bar of this.bars) {
        const index = this.indexOf(bar.time);
        if (index === undefined || index < range.from - 1 || index > range.to + 1 || !bar.levels.length) continue;
        const centre = scale.logicalToCoordinate(index as never);
        if (centre === null) continue;
        const left = Math.round((centre - half) * hr), right = Math.round((centre + half) * hr);
        const candleWidth = Math.max(2, Math.round(Math.min(6, spacing * 0.08) * hr)), x0 = left + candleWidth + 2, width = right - x0;
        const now: Ohlc = this.tip?.time === bar.time ? this.tip : bar;

        // The candle underneath gives way to the cells.
        const top = y(Math.max(now.high, bar.levels[0]!.price + size)), floor = y(Math.min(now.low, bar.levels[bar.levels.length - 1]!.price));
        if (top === null || floor === null) continue;
        ctx.fillStyle = palette.surface;
        ctx.fillRect(left - 1, Math.round(top * vr) - 1, right - left + 2, Math.round((floor - top) * vr) + 2);

        for (const level of bar.levels) {
          const a = y(level.price + size), b = y(level.price);
          if (a === null || b === null) continue;
          const y0 = Math.round(a * vr) + 1, height = Math.max(1, Math.round(b * vr) - y0);
          ctx.fillStyle = cellColor({ ...level, isPoc: false }, this.maxTotal, 1.6);
          ctx.fillRect(x0, y0, width, height);
          if (level.price === bar.poc) {
            const line = Math.max(1, Math.round(1.5 * hr));
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = line;
            ctx.strokeRect(x0 + line / 2, y0 + line / 2, width - line, Math.max(1, height - line));
          }
          if (spacing < TEXT_FROM_PX || b - a < TEXT_MIN_ROW_PX) continue;
          const middle = x0 + width / 2, line = y0 + height / 2;
          const bid = compact(level.bid), ask = compact(level.ask);
          // As large as the row and the longer number allow (a digit is 0.6 of the size wide).
          const font = Math.min(11, b - a - 1, (width / hr / 2 - 7) / (0.6 * Math.max(bid.length, ask.length)));
          ctx.font = `500 ${Math.round(font * vr)}px ${fonts.mono}`;
          ctx.fillStyle = palette.text;
          ctx.textAlign = "right";
          ctx.fillText(bid, middle - 6 * hr, line);
          ctx.textAlign = "left";
          ctx.fillText(ask, middle + 6 * hr, line);
          ctx.fillStyle = palette.muted;
          ctx.textAlign = "center";
          ctx.fillText("×", middle, line);
        }

        // Thin candle at the left edge: wick high-low, body open-close.
        const high = y(now.high), low = y(now.low), open = y(now.open), close = y(now.close);
        if (high === null || low === null || open === null || close === null) continue;
        ctx.fillStyle = now.close >= now.open ? palette.up : palette.down;
        const wick = Math.max(1, Math.round(hr));
        ctx.fillRect(left + Math.round((candleWidth - wick) / 2), Math.round(high * vr), wick, Math.max(1, Math.round((low - high) * vr)));
        ctx.fillRect(left, Math.round(Math.min(open, close) * vr), candleWidth, Math.max(1, Math.round(Math.abs(close - open) * vr)));
      }
      ctx.restore();
    });
  }
}
