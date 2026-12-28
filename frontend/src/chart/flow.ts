/** Where footprint data is missing (OBRIUM item 3): lines break there, and the candles are hatched. */
import type { IChartApi, IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesPrimitive, SeriesAttachedParameter, Time, UTCTimestamp } from "lightweight-charts";

import type { FootprintBar } from "../api";
import { palette, rgba } from "../theme";

/** Times of the bars after which a line must not go on: the next candle is missing, or the running total starts again. */
export function breaksAfter(bars: readonly FootprintBar[], intervalSec: number): Set<number> {
  const out = new Set<number>();
  for (let k = 0; k + 1 < bars.length; k++) {
    const a = bars[k]!, b = bars[k + 1]!;
    if (b.time - a.time > intervalSec || a.cumulative_from !== b.cumulative_from) out.add(a.time);
  }
  return out;
}

/** Candles (by time) that should have trades and have none. `times`: the candles of the loaded window, oldest first; the newest is still forming. */
export function missingTimes(times: readonly number[], bars: readonly FootprintBar[]): number[] {
  const have = new Set(bars.map((b) => b.time));
  return times.slice(0, -1).filter((t) => !have.has(t));
}

/** Candles that have no trade data are hatched, so that their empty place is not read as "nothing happened". */
export class HatchLayer implements ISeriesPrimitive<Time> {
  private chart: IChartApi | null = null;
  private requestUpdate: (() => void) | null = null;
  private times: readonly number[] = [];
  private readonly views: IPrimitivePaneView[];

  constructor() {
    const renderer: IPrimitivePaneRenderer = { draw: (target) => this.paint(target) };
    this.views = [{ zOrder: () => "bottom", renderer: () => renderer }];
  }
  attached(param: SeriesAttachedParameter<Time>): void { this.chart = param.chart; this.requestUpdate = param.requestUpdate; }
  detached(): void { this.chart = null; this.requestUpdate = null; }
  paneViews(): readonly IPrimitivePaneView[] { return this.views; }
  updateAllViews(): void {}
  set(times: readonly number[]): void { this.times = times; this.requestUpdate?.(); }

  private paint(target: Parameters<IPrimitivePaneRenderer["draw"]>[0]): void {
    const scale = this.chart?.timeScale();
    if (!scale || !this.times.length) return;
    const wide = scale.options().barSpacing;
    target.useBitmapCoordinateSpace(({ context: ctx, bitmapSize, horizontalPixelRatio: hr }) => {
      ctx.save();
      ctx.strokeStyle = rgba(palette.muted, 0.28);
      ctx.lineWidth = Math.max(1, Math.floor(hr));
      ctx.beginPath();
      for (const time of this.times) {
        const x = scale.timeToCoordinate(time as UTCTimestamp);
        if (x === null) continue;
        const left = Math.round((x - wide / 2) * hr), right = Math.round((x + wide / 2) * hr), step = 9 * hr;
        if (right < 0 || left > bitmapSize.width) continue;
        // Slanted strokes, cut to the candle's own column.
        for (let y = 0; y < bitmapSize.height + (right - left); y += step) { ctx.moveTo(left, y); ctx.lineTo(right, y - (right - left)); }
      }
      ctx.stroke();
      ctx.restore();
    });
  }
}
