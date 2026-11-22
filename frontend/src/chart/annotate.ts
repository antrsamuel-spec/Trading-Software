// Draws Academy annotations (D-090) on a lightweight-charts chart: overlay lines, price lines,
// shaded ranges and zones, markers, and scrolling the demonstrated bars into view.
import {
  LineSeries,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type SeriesMarker,
  type SeriesType,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";

import type { Annotations, DemoMarker } from "../academy/demos";
import { Highlight, indexRange, toneColor } from "./highlight";

const POSITION = { above: "aboveBar", below: "belowBar", price: "atPriceMiddle" } as const;

export function toSeriesMarker(m: DemoMarker): SeriesMarker<Time> {
  const base = { time: m.time as UTCTimestamp, shape: m.shape, color: toneColor(m.tone), text: m.text };
  return m.position === "price" && m.price !== undefined
    ? { ...base, position: "atPriceMiddle", price: m.price }
    : { ...base, position: POSITION[m.position === "price" ? "above" : m.position] as "aboveBar" | "belowBar" };
}

export class AnnotationLayer {
  readonly highlight: Highlight;
  private overlays: ISeriesApi<"Line">[] = [];
  private lines: IPriceLine[] = [];
  private focusedKey: string | null = null;

  constructor(private readonly chart: IChartApi, private readonly series: ISeriesApi<SeriesType>, order: "bottom" | "top" = "bottom") {
    this.highlight = new Highlight(order);
    series.attachPrimitive(this.highlight);
  }

  /** Draw (or clear, with null) everything except markers; returns the markers to merge. */
  apply(a: Annotations | null, times: number[]): SeriesMarker<Time>[] {
    for (const s of this.overlays) this.chart.removeSeries(s);
    for (const l of this.lines) this.series.removePriceLine(l);
    this.overlays = (a?.overlays ?? []).map((o) => {
      const s = this.chart.addSeries(LineSeries, {
        color: toneColor(o.tone), lineWidth: 2, lineStyle: o.dashed ? 2 : 0, priceLineVisible: false,
        lastValueVisible: true, crosshairMarkerVisible: false, title: o.title,
      }, 0);
      s.setData(o.points.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
      return s;
    });
    this.lines = (a?.lines ?? []).map((l) => this.series.createPriceLine({
      price: l.price, color: toneColor(l.tone), lineWidth: 1, lineStyle: l.dashed ? 2 : 0, axisLabelVisible: true, title: l.title,
    }));
    this.highlight.setTimes(times);
    this.highlight.setShapes(a?.bands ?? [], a?.zones ?? []);
    const known = new Set(times);
    return (a?.markers ?? []).filter((m) => known.has(m.time)).map(toSeriesMarker);
  }

  /** Bring the demonstrated bars into view once per demonstration (key), not on every refresh. */
  focus(a: Annotations | null, times: number[], key: string | null): void {
    if (!a?.focus || !key || key === this.focusedKey) return;
    const r = indexRange(times, a.focus.from, a.focus.to);
    if (!r) return;
    const pad = Math.max(6, Math.round((r[1] - r[0]) * 0.25));
    this.chart.timeScale().setVisibleLogicalRange({ from: r[0] - pad, to: r[1] + pad });
    this.focusedKey = key;
  }

  resetFocus(): void {
    this.focusedKey = null;
  }
}
