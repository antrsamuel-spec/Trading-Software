// Academy highlights (D-090): shaded bar ranges and price zones drawn into a chart pane.
import type {
  IChartApi,
  IPrimitivePaneRenderer,
  IPrimitivePaneView,
  ISeriesApi,
  ISeriesPrimitive,
  SeriesAttachedParameter,
  SeriesType,
  Time,
} from "lightweight-charts";

import type { DemoBand, DemoZone, Tone } from "../academy/demos";
import { palette, rgba } from "../theme";

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];

export function toneColor(tone: Tone): string {
  return tone === "text" ? palette.text : palette[tone];
}

/** Index of the first time >= t (times sorted ascending). */
function firstAtOrAfter(times: readonly number[], t: number): number {
  let lo = 0, hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid]! < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Bar index range [first, last] covering times from..to, or null if none on the chart. */
export function indexRange(times: readonly number[], from: number, to: number): [number, number] | null {
  const first = firstAtOrAfter(times, from);
  let last = firstAtOrAfter(times, to);
  if (last >= times.length || times[last]! > to) last -= 1;
  return first <= last && first < times.length ? [first, last] : null;
}

export class Highlight implements ISeriesPrimitive<Time> {
  private chart: IChartApi | null = null;
  private series: ISeriesApi<SeriesType> | null = null;
  private requestUpdate: (() => void) | null = null;
  private times: number[] = [];
  private bands: DemoBand[] = [];
  private zones: DemoZone[] = [];
  private readonly view: IPrimitivePaneView;
  private readonly strong: boolean;

  constructor(order: "bottom" | "top" = "bottom") {
    // Drawn on top (footprints): the zones must stand out against the coloured cells.
    this.strong = order === "top";
    const renderer: IPrimitivePaneRenderer = { draw: (target) => this.draw(target) };
    this.view = { zOrder: () => order, renderer: () => renderer };
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this.chart = param.chart;
    this.series = param.series;
    this.requestUpdate = param.requestUpdate;
  }

  detached(): void {
    this.chart = null;
    this.series = null;
    this.requestUpdate = null;
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return [this.view];
  }

  updateAllViews(): void {}

  setTimes(times: number[]): void {
    this.times = times;
    this.requestUpdate?.();
  }

  setShapes(bands: DemoBand[], zones: DemoZone[]): void {
    this.bands = bands;
    this.zones = zones;
    this.requestUpdate?.();
  }

  private draw(target: DrawTarget): void {
    if (!this.chart || !this.series || (!this.bands.length && !this.zones.length)) return;
    const scale = this.chart.timeScale();
    // Whole logical positions only (F-008), half a bar spacing either side.
    const origin = scale.logicalToCoordinate(0 as never);
    const next = scale.logicalToCoordinate(1 as never);
    if (origin === null || next === null) return;
    const half = (next - origin) / 2;
    const span = (from: number, to: number): [number, number] | null => {
      const r = indexRange(this.times, from, to);
      if (!r) return null;
      const left = scale.logicalToCoordinate(r[0] as never), right = scale.logicalToCoordinate(r[1] as never);
      return left === null || right === null ? null : [left - half, right + half];
    };
    target.useBitmapCoordinateSpace(({ context, bitmapSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      for (const band of this.bands) {
        const x = span(band.from, band.to);
        if (!x) continue;
        const color = toneColor(band.tone);
        context.fillStyle = rgba(color, 0.12);
        context.fillRect(Math.round(x[0] * hr), 0, Math.max(1, Math.round((x[1] - x[0]) * hr)), bitmapSize.height);
        context.fillStyle = rgba(color, 0.55);
        context.fillRect(Math.round(x[0] * hr), 0, Math.max(1, Math.round(hr)), bitmapSize.height);
        context.fillRect(Math.round(x[1] * hr) - Math.max(1, Math.round(hr)), 0, Math.max(1, Math.round(hr)), bitmapSize.height);
      }
      for (const zone of this.zones) {
        const x = span(zone.from, zone.to);
        const top = this.series!.priceToCoordinate(zone.top), bottom = this.series!.priceToCoordinate(zone.bottom);
        if (!x || top === null || bottom === null) continue;
        const color = toneColor(zone.tone);
        const x0 = Math.round(x[0] * hr), w = Math.max(1, Math.round((x[1] - x[0]) * hr));
        const y0 = Math.round(Math.min(top, bottom) * vr), h = Math.max(1, Math.round(Math.abs(bottom - top) * vr));
        context.fillStyle = rgba(color, this.strong ? 0.3 : 0.16);
        context.fillRect(x0, y0, w, h);
        context.strokeStyle = rgba(color, this.strong ? 1 : 0.8);
        context.lineWidth = Math.max(1, Math.round(hr * (this.strong ? 2 : 1)));
        context.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
      }
    });
  }
}
