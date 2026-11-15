// Footprint candles drawn inside a Lightweight Charts pane (a "custom series").
// Each bar becomes a column of price rows tinted by who was aggressive there,
// with "bid × ask" written in when there is room, a thin candle on the left,
// and the point of control outlined. Zoom, pan and crosshair work as usual.
import {
  customSeriesDefaultOptions,
  type CustomData,
  type CustomSeriesOptions,
  type ICustomSeriesPaneRenderer,
  type ICustomSeriesPaneView,
  type PaneRendererCustomData,
  type PriceToCoordinateConverter,
  type Time,
} from "lightweight-charts";

import type { FootprintBar } from "../api";
import { cellColor, compact } from "../footprintGrid";
import { palette } from "../theme";

export interface FootprintPoint extends CustomData<Time> {
  bar: FootprintBar;
  rowSize: number;
  maxTotal: number;
}

type DrawTarget = Parameters<ICustomSeriesPaneRenderer["draw"]>[0];

const UP = palette.up;
const DOWN = palette.down;
const POC = palette.accent;
const TEXT_MIN_BAR_PX = 74;
const TEXT_MIN_ROW_PX = 8;

class FootprintRenderer implements ICustomSeriesPaneRenderer {
  data: PaneRendererCustomData<Time, FootprintPoint> | null = null;

  draw(target: DrawTarget, priceToY: PriceToCoordinateConverter): void {
    const data = this.data;
    if (!data || !data.visibleRange) return;
    target.useBitmapCoordinateSpace(({ context: ctx, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      const half = Math.max(1, data.barSpacing * 0.46);
      const showText = data.barSpacing >= TEXT_MIN_BAR_PX;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `${Math.round(9 * vr)}px system-ui, sans-serif`;
      for (let i = data.visibleRange!.from; i < data.visibleRange!.to; i++) {
        const item = data.bars[i];
        if (!item) continue;
        const { bar, rowSize, maxTotal } = item.originalData;
        const left = Math.round((item.x - half) * hr);
        const right = Math.round((item.x + half) * hr);
        const candleWidth = Math.max(2, Math.round(Math.min(6, data.barSpacing * 0.08) * hr));
        ctx.globalAlpha = bar.complete ? 1 : 0.55;

        for (const level of bar.levels) {
          const top = priceToY(level.price + rowSize);
          const bottom = priceToY(level.price);
          if (top === null || bottom === null) continue;
          const y0 = Math.round(top * vr) + 1;
          const y1 = Math.round(bottom * vr);
          const cell = { bid: level.bid, ask: level.ask, total: level.total, delta: level.delta, isPoc: false };
          ctx.fillStyle = cellColor(cell, maxTotal, 1.6);
          ctx.fillRect(left + candleWidth + 2, y0, right - left - candleWidth - 2, Math.max(1, y1 - y0));
          if (level.price === bar.poc) {
            ctx.strokeStyle = POC;
            ctx.lineWidth = Math.max(1, Math.round(1.5 * hr));
            ctx.strokeRect(left + candleWidth + 2, y0, right - left - candleWidth - 2, Math.max(1, y1 - y0));
          }
          if (showText && (bottom - top) >= TEXT_MIN_ROW_PX) {
            const middle = (left + candleWidth + right) / 2;
            const y = (y0 + y1) / 2;
            ctx.fillStyle = DOWN;
            ctx.textAlign = "right";
            ctx.fillText(compact(level.bid), middle - 4 * hr, y);
            ctx.fillStyle = palette.muted;
            ctx.textAlign = "center";
            ctx.fillText("×", middle, y);
            ctx.fillStyle = UP;
            ctx.textAlign = "left";
            ctx.fillText(compact(level.ask), middle + 4 * hr, y);
            ctx.textAlign = "center";
          }
        }

        // Thin candle at the left edge: wick high-low, body open-close.
        const colour = bar.close >= bar.open ? UP : DOWN;
        const high = priceToY(bar.high), low = priceToY(bar.low);
        const open = priceToY(bar.open), close = priceToY(bar.close);
        if (high !== null && low !== null && open !== null && close !== null) {
          const x = left + Math.round(candleWidth / 2);
          ctx.fillStyle = colour;
          ctx.fillRect(x, Math.round(high * vr), Math.max(1, Math.round(hr)), Math.max(1, Math.round((low - high) * vr)));
          const bodyTop = Math.round(Math.min(open, close) * vr);
          ctx.fillRect(left, bodyTop, candleWidth, Math.max(1, Math.round(Math.abs(close - open) * vr)));
        }
        if (!bar.exact) {
          // Approximate (live, merged trades): dashed outline around the column.
          const top = priceToY(Math.max(...bar.levels.map((l) => l.price)) + rowSize);
          const bottom = priceToY(Math.min(...bar.levels.map((l) => l.price)));
          if (top !== null && bottom !== null) {
            ctx.setLineDash([4 * hr, 3 * hr]);
            ctx.strokeStyle = palette.muted;
            ctx.lineWidth = Math.max(1, Math.round(hr));
            ctx.strokeRect(left, Math.round(top * vr), right - left, Math.round((bottom - top) * vr));
            ctx.setLineDash([]);
          }
        }
        ctx.globalAlpha = 1;
      }
    });
  }
}

export class FootprintSeries implements ICustomSeriesPaneView<Time, FootprintPoint, CustomSeriesOptions> {
  private readonly view = new FootprintRenderer();

  renderer(): ICustomSeriesPaneRenderer {
    return this.view;
  }

  update(data: PaneRendererCustomData<Time, FootprintPoint>): void {
    this.view.data = data;
  }

  /** Price range used for autoscaling and the crosshair: the full height of the column. */
  priceValueBuilder(point: FootprintPoint): number[] {
    const prices = point.bar.levels.map((l) => l.price);
    return [Math.min(...prices, point.bar.low), Math.max(...prices, point.bar.high) + point.rowSize, point.bar.close];
  }

  isWhitespace(point: FootprintPoint | { time: Time }): point is { time: Time } {
    return !("bar" in point);
  }

  defaultOptions(): CustomSeriesOptions {
    return { ...customSeriesDefaultOptions, priceLineVisible: false, lastValueVisible: true };
  }
}
