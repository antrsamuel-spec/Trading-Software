/** The chart's own grid lines (D-200), drawn when a thickness or a spacing was chosen that the chart library has no setting
 * for. Under everything else, so that bars, cells and candles cover them. */
import type { IChartApi, IPanePrimitivePaneView, IPrimitivePaneRenderer, IPanePrimitive, ISeriesApi, PaneAttachedParameter, SeriesType, Time } from "lightweight-charts";

import { niceStep } from "./volumeProfile";

/** One direction of lines. `every`: a price step (horizontal) or a number of candles (vertical); 0 chooses one to suit the view. */
export interface GridLine { on: boolean; color: string; width: number; style: number; every: number }
export interface GridLines { vert: GridLine; horz: GridLine }

/** Room between lines when the spacing is left to the chart, and the closest that lines are ever drawn, in CSS pixels. */
const ROOM = { vert: 90, horz: 55 }, CLOSEST = 4;

/** The chart library's line styles as canvas dashes, for a line `w` wide. */
export function dashes(style: number, w: number): number[] {
  return style === 1 ? [w, w] : style === 2 ? [2 * w, 2 * w] : style === 3 ? [6 * w, 6 * w] : style === 4 ? [w, 4 * w] : [];
}

/** Every how many candles, or which price step: the chosen one, widened until the lines stand apart. */
export function spacing(chosen: number, perUnit: number, room: number): number {
  if (!(perUnit > 0)) return 0;
  if (!(chosen > 0)) return niceStep(room / perUnit);
  return chosen * Math.max(1, Math.ceil(CLOSEST / (chosen * perUnit)));
}

export class GridLayer implements IPanePrimitive<Time> {
  private requestUpdate: (() => void) | null = null;
  private lines: GridLines | null = null;
  private readonly views: IPanePrimitivePaneView[];

  /** `series`: the one whose values the horizontal lines follow in this pane. `stepped`: this is the price pane, where a chosen
   * price step applies; in the panes below the spacing is the chart's own. */
  constructor(private readonly chart: IChartApi, private readonly series: () => ISeriesApi<SeriesType> | undefined, private readonly times: () => readonly number[], private readonly stepped: boolean) {
    const renderer: IPrimitivePaneRenderer = { draw: () => {}, drawBackground: (t) => this.paint(t) };
    this.views = [{ zOrder: () => "bottom", renderer: () => renderer }];
  }

  attached(param: PaneAttachedParameter<Time>): void { this.requestUpdate = param.requestUpdate; }
  detached(): void { this.requestUpdate = null; }
  paneViews(): readonly IPanePrimitivePaneView[] { return this.views; }
  updateAllViews(): void {}
  set(lines: GridLines): void { this.lines = lines; this.requestUpdate?.(); }

  private paint(target: Parameters<IPrimitivePaneRenderer["draw"]>[0]): void {
    const lines = this.lines;
    if (!lines || (!lines.vert.on && !lines.horz.on)) return;
    target.useBitmapCoordinateSpace(({ context: ctx, bitmapSize, mediaSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      ctx.save();
      const stroke = (l: GridLine, w: number) => { ctx.strokeStyle = l.color; ctx.lineWidth = w; ctx.setLineDash(dashes(l.style, w)); };
      const { vert, horz } = lines, times = this.times(), scale = this.chart.timeScale(), view = scale.getVisibleLogicalRange();
      if (vert.on && view && times.length > 1) {
        const last = times.length - 1, step = times[last]! - times[last - 1]!, every = Math.round(spacing(vert.every, scale.width() / Math.max(1, view.to - view.from), ROOM.vert)) || 1;
        const w = Math.max(1, Math.round(vert.width * hr));
        stroke(vert, w);
        for (let i = Math.max(0, Math.floor(view.from)); i <= view.to; i++) {
          // Counted from the clock, so that a line stays on its candle when older ones are loaded.
          const time = i <= last ? times[i]! : times[last]! + (i - last) * step;
          if (Math.round(time / step) % every !== 0) continue;
          const x = scale.logicalToCoordinate(i as never);
          if (x === null) continue;
          const at = Math.round(x * hr) + (w % 2) / 2;
          ctx.beginPath(); ctx.moveTo(at, 0); ctx.lineTo(at, bitmapSize.height); ctx.stroke();
        }
      }
      const series = horz.on ? this.series() : undefined, top = series?.coordinateToPrice(0), floor = series?.coordinateToPrice(mediaSize.height);
      if (top != null && floor != null && top !== floor) {
        const lo = Math.min(top, floor), hi = Math.max(top, floor), every = spacing(this.stepped ? horz.every : 0, mediaSize.height / (hi - lo), ROOM.horz), w = Math.max(1, Math.round(horz.width * vr));
        stroke(horz, w);
        for (let k = Math.ceil(lo / every); every > 0 && k * every <= hi; k++) {
          const y = series!.priceToCoordinate(k * every);
          if (y === null) continue;
          const at = Math.round(y * vr) + (w % 2) / 2;
          ctx.beginPath(); ctx.moveTo(0, at); ctx.lineTo(bitmapSize.width, at); ctx.stroke();
        }
      }
      ctx.restore();
    });
  }
}
