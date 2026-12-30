// Liquidity heatmap drawn behind the candles (Phase 13, D-096).
// Cells come from the engine (/api/heatmap); colours are read from `palette` at draw time (D-087).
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

import type { BookSample, HeatmapResponse } from "../api";
import { mix, palette, rgba } from "../theme";
import { backing } from "./backing";
import { lookValue, type Look, type Value } from "./look";

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];

/** One rectangle: a price range during one bar, with the average resting notional in it. */
export interface HeatCell {
  t: number;
  p0: number;
  p1: number;
  usd: number;
  side: "bid" | "ask";
  density: number;   // USD per unit of price: what the colour shows
}

/** Bars the heatmap is drawn on: open time plus the prices band cells are placed around. */
export interface HeatBar { time: number; high: number; low: number; close: number }

/** The typical price (high + low + close) / 3: the reference band cells are drawn around. */
export function typicalPrice(b: HeatBar): number {
  return (b.high + b.low + b.close) / 3;
}

/** Engine response -> rectangles in price. Band cells need the bars (their prices are relative). */
export function heatCells(r: HeatmapResponse | null, bars: readonly HeatBar[]): HeatCell[] {
  if (!r) return [];
  const out: HeatCell[] = [];
  if (r.source === "book") {
    const { t, k, v } = r.cells;
    for (let i = 0; i < t.length; i++) {
      const p0 = k[i]! * r.row_size, p1 = p0 + r.row_size, usd = Math.abs(v[i]!);
      if (usd <= 0) continue;
      out.push({ t: t[i]!, p0, p1, usd, side: v[i]! < 0 ? "bid" : "ask", density: usd / r.row_size });
    }
    return out;
  }
  const ref = new Map(bars.map((b) => [b.time, typicalPrice(b)]));
  const { t, lo, hi, v } = r.cells;
  for (let i = 0; i < t.length; i++) {
    const price = ref.get(t[i]!);
    if (price === undefined || v[i]! <= 0) continue;
    const p0 = price * (1 + lo[i]! / 100), p1 = price * (1 + hi[i]! / 100);
    if (p1 <= p0) continue;
    out.push({ t: t[i]!, p0, p1, usd: v[i]!, side: hi[i]! <= 0 ? "bid" : "ask", density: v[i]! / (p1 - p0) });
  }
  return out;
}

/** The density that maps to full colour: a high percentile, so one huge order does not wash out the rest. */
export function heatScale(cells: readonly HeatCell[], quantile = 0.97): number {
  if (!cells.length) return 1;
  const d = cells.map((c) => c.density).sort((a, b) => a - b);
  return d[Math.min(d.length - 1, Math.floor(quantile * (d.length - 1)))]! || d[d.length - 1]! || 1;
}

/** 0..1 -> colour: faint accent for thin liquidity, stronger accent for thick, lightened towards the text colour
 * at the very top. Kept translucent (at most 45 %) so the candles stay readable on top of it. */
export function heatColor(x: number, look: Look = {}): string {
  const v = Math.max(0, Math.min(1, x)), own = (lookValue(look, "book.color") as string) || palette.accent;
  const base = v < 0.75 ? own : mix(own, palette.text, ((v - 0.75) / 0.25) * 0.45);
  return rgba(base, Math.min(0.95, (0.04 + 0.41 * v) * ((lookValue(look, "book.strength") as number) / 100)));
}

/** How long the current-book profile stays on screen without a new snapshot. */
export const PROFILE_MAX_AGE_MS = 60_000;

export class HeatmapLayer implements ISeriesPrimitive<Time> {
  private chart: IChartApi | null = null;
  private series: ISeriesApi<SeriesType> | null = null;
  private requestUpdate: (() => void) | null = null;
  private readonly view: IPrimitivePaneView;
  private byTime = new Map<number, HeatCell[]>();
  private times: number[] = [];
  private scale = 1;
  private sample: BookSample | null = null;
  private look: Look = {};
  private cells: readonly HeatCell[] = [];

  /** What the chart's boxes say about the order book behind the price. */
  setLook(look: Look): void {
    this.look = look;
    this.scale = heatScale(this.cells, this.opt<number>("book.clip") / 100);
    this.requestUpdate?.();
  }

  private opt<T extends Value>(key: string): T { return lookValue(this.look, key) as T; }

  constructor() {
    const renderer: IPrimitivePaneRenderer = { draw: (target) => this.draw(target) };
    this.view = { zOrder: () => "bottom", renderer: () => renderer };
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

  /** New cells; `times` are the chart's bar open times in order (cells are placed by bar). */
  setData(cells: readonly HeatCell[], times: readonly number[]): void {
    this.byTime = new Map();
    for (const c of cells) {
      const list = this.byTime.get(c.t);
      if (list) list.push(c); else this.byTime.set(c.t, [c]);
    }
    this.times = [...times];
    this.cells = cells;
    this.scale = heatScale(cells, this.opt<number>("book.clip") / 100);
    this.requestUpdate?.();
  }

  /** The current order book, drawn as a profile at the right edge (book mode only). */
  setSample(sample: BookSample | null): void {
    this.sample = sample;
    this.requestUpdate?.();
  }

  /** Re-draw with the current palette (theme change). */
  refresh(): void {
    this.requestUpdate?.();
  }

  /** The cell under a bar time and price, for the readout. */
  cellAt(time: number, price: number): HeatCell | null {
    return (this.byTime.get(time) ?? []).find((c) => price >= c.p0 && price < c.p1) ?? null;
  }

  get cellCount(): number {
    let n = 0;
    for (const list of this.byTime.values()) n += list.length;
    return n;
  }

  private draw(target: DrawTarget): void {
    const chart = this.chart, series = this.series;
    if (!chart || !series) return;
    const scale = chart.timeScale();
    const range = scale.getVisibleLogicalRange();
    // Whole logical positions only (F-008), half a bar spacing either side.
    const origin = scale.logicalToCoordinate(0 as never), next = scale.logicalToCoordinate(1 as never);
    if (origin === null || next === null) return;
    const half = (next - origin) / 2;
    target.useBitmapCoordinateSpace(({ context, bitmapSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      if (range && this.byTime.size && this.opt<boolean>("book.cells")) {
        const first = Math.max(0, Math.floor(range.from) - 1), last = Math.min(this.times.length - 1, Math.ceil(range.to) + 1);
        for (let i = first; i <= last; i++) {
          const cells = this.byTime.get(this.times[i]!);
          if (!cells) continue;
          const x = scale.logicalToCoordinate(i as never);
          if (x === null) continue;
          const x0 = Math.round((x - half) * hr), x1 = Math.round((x + half) * hr);
          for (const c of cells) {
            const yTop = series.priceToCoordinate(c.p1), yBottom = series.priceToCoordinate(c.p0);
            if (yTop === null || yBottom === null) continue;
            const y0 = Math.round(yTop * vr), y1 = Math.max(Math.round(yBottom * vr), y0 + 1);
            if (y1 < 0 || y0 > bitmapSize.height) continue;
            context.fillStyle = heatColor(Math.sqrt(c.density / this.scale), this.look);
            context.fillRect(x0, y0, Math.max(1, x1 - x0), y1 - y0);
          }
        }
      }
      this.drawProfile(context, bitmapSize.width, bitmapSize.height, hr, vr);
    });
  }

  /** Current book: bars from the right edge, length by quantity (bids in the buyers' colour, asks in the sellers'). */
  private drawProfile(context: CanvasRenderingContext2D, width: number, height: number, hr: number, vr: number): void {
    const s = this.sample, series = this.series;
    if (!s || !series || !this.opt<boolean>("book.now") || Date.now() - Date.parse(s.as_of) > PROFILE_MAX_AGE_MS) return;
    const rows: [number, number, string][] = [
      ...s.bids.map(([p, q]) => [p, q, palette.up] as [number, number, string]),
      ...s.asks.map(([p, q]) => [p, q, palette.down] as [number, number, string]),
    ];
    const most = Math.max(...rows.map((r) => r[1]), 0);
    if (most <= 0) return;
    const maxWidth = this.opt<number>("book.width") * hr;
    for (const [p, q, colour] of rows) {
      const yTop = series.priceToCoordinate(p + s.row_size), yBottom = series.priceToCoordinate(p);
      if (yTop === null || yBottom === null) continue;
      const y0 = Math.round(yTop * vr), y1 = Math.max(Math.round(yBottom * vr) - 1, y0 + 1);
      if (y1 < 0 || y0 > height) continue;
      const w = Math.max(1, Math.round((q / most) * maxWidth));
      if (this.chart) { context.fillStyle = backing(this.chart); context.fillRect(width - w, y0, w, y1 - y0); }
      context.fillStyle = rgba(colour, this.opt<number>("book.opacity") / 100);
      context.fillRect(width - w, y0, w, y1 - y0);
    }
  }
}
