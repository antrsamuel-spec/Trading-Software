/** High volume nodes and heavy absorption (D-142): two order-flow readings, worked out and drawn on the price pane.
 * Nodes: the price areas where most of the volume of the last candles traded. A candle says how much traded but not at which
 * price, so its volume is spread evenly from low to high; candles with a footprint use their real rows instead.
 * Absorption: a finished candle whose low (or high) took far more aggressive selling (or buying) than usual without giving way. */
import type { IChartApi, IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesApi, ISeriesPrimitive, SeriesAttachedParameter, SeriesType, Time } from "lightweight-charts";

import type { FootprintBar } from "../api";
import { fonts, palette, rgba } from "../theme";

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];
interface VBar { time: number; high: number; low: number; volume: number }

/** One node: a price area, its busiest price, the share of all counted volume in it, and where the counting starts. */
export interface Node { from: number; to: number; peak: number; share: number; since: number }

/** Rows the counted price range is divided into, about. */
const ROWS = 120;
/** A node's peak is at least this many times the average row; its area reaches while rows hold this share of the peak. */
const PEAK_OVER_AVERAGE = 1.25, AREA_SHARE = 0.75;

/** The next step of 1, 2 or 5 times a power of ten at or above `x`. */
function niceStep(x: number): number {
  const ten = 10 ** Math.floor(Math.log10(x));
  return [1, 2, 5, 10].map((m) => m * ten).find((s) => s >= x * (1 - 1e-9))!;
}

/** Volume per price row over the last `count` candles. Row k covers [first + k, first + k + 1) × step. */
export function volumeByPrice(bars: readonly VBar[], count: number, exact?: ReadonlyMap<number, FootprintBar>, rowSize = 0): { first: number; step: number; volume: number[] } | null {
  const used = bars.slice(-count);
  let low = Infinity, high = -Infinity;
  for (const b of used) { low = Math.min(low, b.low); high = Math.max(high, b.high); }
  if (!(high > low)) return null;
  const step = niceStep((high - low) / ROWS), first = Math.floor(low / step + 1e-9), volume = new Array<number>(Math.floor(high / step + 1e-9) - first + 1).fill(0);
  /** Spreads `v` evenly over the prices lo to hi. */
  const spread = (lo: number, hi: number, v: number) => {
    const a = Math.max(0, lo / step - first), b = Math.min(volume.length, hi / step - first);
    if (b - a < 1e-9) { volume[Math.min(volume.length - 1, Math.max(0, Math.floor(a + 1e-9)))]! += v; return; }
    for (let k = Math.floor(a); k < b; k++) volume[k]! += (v * (Math.min(b, k + 1) - Math.max(a, k))) / (b - a);
  };
  for (const b of used) {
    const rows = rowSize > 0 ? exact?.get(b.time) : undefined;
    if (rows?.levels.length) for (const l of rows.levels) spread(Math.max(l.price, b.low), Math.min(l.price + rowSize, b.high), l.total);
    else spread(b.low, b.high, b.volume);
  }
  return { first, step, volume };
}

/** The strongest `most` nodes of the last `count` candles, highest price first. */
export function highVolumeNodes(bars: readonly VBar[], count: number, most: number, exact?: ReadonlyMap<number, FootprintBar>, rowSize = 0): Node[] {
  const p = volumeByPrice(bars, count, exact, rowSize);
  if (!p) return [];
  const raw = p.volume, at = (k: number) => raw[k] ?? 0, total = raw.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return [];
  // A light smoothing, so one lucky row is not a node and one thin row does not split one.
  const v = raw.map((_, k) => (at(k - 2) + 2 * at(k - 1) + 3 * at(k) + 2 * at(k + 1) + at(k + 2)) / 9);
  const average = total / raw.length, taken = raw.map(() => false), out: Node[] = [];
  const since = bars[Math.max(0, bars.length - count)]!.time;
  for (const k of v.map((_, i) => i).sort((a, b) => v[b]! - v[a]! || a - b)) {
    if (out.length >= most || v[k]! < PEAK_OVER_AVERAGE * average) break;
    // Only real peaks: a row on the slope of a node already found is part of that hill, not a new one.
    if (taken[k] || (v[k - 1] ?? 0) > v[k]! || (v[k + 1] ?? 0) > v[k]!) continue;
    let a = k, b = k;
    while (a > 0 && !taken[a - 1] && v[a - 1]! >= AREA_SHARE * v[k]!) a--;
    while (b < v.length - 1 && !taken[b + 1] && v[b + 1]! >= AREA_SHARE * v[k]!) b++;
    let volume = 0;
    for (let i = a; i <= b; i++) { volume += raw[i]!; taken[i] = true; }
    // A gap of one row stays between two nodes, so they read as two.
    if (a > 0) taken[a - 1] = true;
    if (b < v.length - 1) taken[b + 1] = true;
    out.push({ from: (p.first + a) * p.step, to: (p.first + b + 1) * p.step, peak: (p.first + k + 0.5) * p.step, share: volume / total, since });
  }
  return out.sort((x, y) => y.peak - x.peak);
}

/** Heavy trading that did not move the price on. `side` is the aggressive side that was absorbed. */
export interface Absorbed { time: number; side: "sell" | "buy"; price: number; volume: number; times: number }

/** The outer part of a candle that counts as its low or high, and how one-sided the trading there must be. */
const EDGE = 0.25, ONE_SIDED = 1.5;
/** Fewer earlier candles than this say nothing about what is usual. */
export const MIN_BEFORE = 10;

/** Aggressive volume at one edge of a candle: sells in its lowest quarter of rows, or buys in its highest. */
function edge(bar: FootprintBar, side: "sell" | "buy"): { own: number; other: number; price: number; end: number } {
  const rows = bar.levels, n = Math.max(1, Math.round(rows.length * EDGE)), part = side === "sell" ? rows.slice(-n) : rows.slice(0, n);
  let own = 0, other = 0, best = part[0]!;
  const of = (l: (typeof rows)[number]) => (side === "sell" ? l.bid : l.ask);
  for (const l of part) { own += of(l); other += side === "sell" ? l.ask : l.bid; if (of(l) > of(best)) best = l; }
  return { own, other, price: best.price, end: side === "sell" ? part[0]!.price : part[part.length - 1]!.price };
}

/** Finished candles with heavy absorption: `strength` times the usual edge volume of the `before` candles ahead of them.
 * Uses only the candle itself and earlier ones, and never the forming candle, so a mark never disappears again. */
export function heavyAbsorption(bars: readonly FootprintBar[], strength: number, before: number, rowSize: number): Absorbed[] {
  const done = bars.filter((b) => b.complete && b.levels.length > 0), out: Absorbed[] = [];
  const sells = done.map((b) => edge(b, "sell")), buys = done.map((b) => edge(b, "buy"));
  let sumSell = 0, sumBuy = 0;
  for (let i = 0; i < done.length; i++) {
    const n = Math.min(i, before), b = done[i]!, middle = (b.high + b.low) / 2;
    if (n >= MIN_BEFORE) {
      for (const [side, e, usual] of [["sell", sells[i]!, sumSell / n], ["buy", buys[i]!, sumBuy / n]] as const) {
        // Not given way: the candle closed on the other half of its range, outside the rows that took the volume.
        const held = side === "sell" ? b.close >= middle && b.close >= e.end + rowSize : b.close <= middle && b.close < e.end;
        if (usual > 0 && held && e.own >= strength * usual && e.own >= ONE_SIDED * e.other) out.push({ time: b.time, side, price: e.price, volume: e.own, times: e.own / usual });
      }
    }
    sumSell += sells[i]!.own - (i >= before ? sells[i - before]!.own : 0);
    sumBuy += buys[i]!.own - (i >= before ? buys[i - before]!.own : 0);
  }
  return out;
}

/** Draws the nodes behind the candles and the absorption marks beside them. */
export class VolumeNodeLayer implements ISeriesPrimitive<Time> {
  private chart: IChartApi | null = null;
  private series: ISeriesApi<SeriesType> | null = null;
  private requestUpdate: (() => void) | null = null;
  private nodes: readonly Node[] = [];
  private marks: readonly Absorbed[] = [];
  private readonly views: IPrimitivePaneView[];

  /** `indexOf` gives a candle's place on the time axis, `barAt` its high and low. */
  constructor(private readonly indexOf: (time: number) => number | undefined, private readonly barAt: (time: number) => { high: number; low: number } | undefined) {
    const back: IPrimitivePaneRenderer = { draw: (t) => this.drawNodes(t) }, front: IPrimitivePaneRenderer = { draw: (t) => { this.drawLabels(t); this.drawMarks(t); } };
    this.views = [{ zOrder: () => "bottom", renderer: () => back }, { zOrder: () => "top", renderer: () => front }];
  }

  attached(param: SeriesAttachedParameter<Time>): void { this.chart = param.chart; this.series = param.series; this.requestUpdate = param.requestUpdate; }
  detached(): void { this.chart = null; this.series = null; this.requestUpdate = null; }
  paneViews(): readonly IPrimitivePaneView[] { return this.views; }
  updateAllViews(): void {}

  setNodes(nodes: readonly Node[]): void { this.nodes = nodes; this.requestUpdate?.(); }
  setMarks(marks: readonly Absorbed[]): void { this.marks = marks; this.requestUpdate?.(); }

  private drawNodes(target: DrawTarget): void {
    const chart = this.chart, series = this.series;
    if (!chart || !series || !this.nodes.length) return;
    const scale = chart.timeScale(), strongest = Math.max(...this.nodes.map((n) => n.share));
    target.useBitmapCoordinateSpace(({ context: ctx, bitmapSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      ctx.save();
      for (const n of this.nodes) {
        const index = this.indexOf(n.since), x = index === undefined ? null : scale.logicalToCoordinate(index as never);
        const top = series.priceToCoordinate(n.to), floor = series.priceToCoordinate(n.from), middle = series.priceToCoordinate(n.peak);
        if (top === null || floor === null || middle === null) continue;
        const left = Math.max(0, Math.round((x ?? 0) * hr)), y0 = Math.round(top * vr), h = Math.max(1, Math.round(floor * vr) - y0), line = Math.round(middle * vr);
        ctx.fillStyle = rgba(palette.accent, 0.06 + 0.1 * (n.share / strongest));
        ctx.fillRect(left, y0, bitmapSize.width - left, h);
        ctx.fillStyle = rgba(palette.accent, 0.55);
        ctx.fillRect(left, line, bitmapSize.width - left, Math.max(1, Math.round(vr)));
      }
      ctx.restore();
    });
  }

  /** Names and shares above the grid lines, at the right edge: above their line, or below it at the top of the chart. */
  private drawLabels(target: DrawTarget): void {
    const series = this.series;
    if (!series || !this.nodes.length) return;
    target.useBitmapCoordinateSpace(({ context: ctx, bitmapSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      ctx.save();
      ctx.font = `500 ${Math.round(10 * vr)}px ${fonts.mono}`;
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      for (const n of this.nodes) {
        const middle = series.priceToCoordinate(n.peak);
        if (middle === null || middle < 0 || middle * vr > bitmapSize.height) continue;
        const text = `HVN ${(n.share * 100).toFixed(0)}%`, x = bitmapSize.width - Math.round(8 * hr), y = Math.round((middle < 44 ? Math.max(middle + 9, 36) : middle - 8) * vr), w = ctx.measureText(text).width, pad = 3 * hr;
        ctx.fillStyle = rgba(palette.surface, 0.75);
        ctx.fillRect(x - w - pad, y - 7 * vr, w + 2 * pad, 14 * vr);
        ctx.fillStyle = palette.text;
        ctx.fillText(text, x, y);
      }
      ctx.restore();
    });
  }

  private drawMarks(target: DrawTarget): void {
    const chart = this.chart, series = this.series;
    if (!chart || !series || !this.marks.length) return;
    const scale = chart.timeScale(), range = scale.getVisibleLogicalRange(), spacing = scale.options().barSpacing;
    if (!range) return;
    target.useBitmapCoordinateSpace(({ context: ctx, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      ctx.save();
      for (const m of this.marks) {
        const index = this.indexOf(m.time), bar = this.barAt(m.time);
        if (index === undefined || !bar || index < range.from - 1 || index > range.to + 1) continue;
        const x = scale.logicalToCoordinate(index as never), sell = m.side === "sell", y = series.priceToCoordinate(sell ? bar.low : bar.high), at = series.priceToCoordinate(m.price);
        if (x === null || y === null || at === null) continue;
        // Bigger for stronger absorption, never wider than the candles allow.
        const r = Math.max(3, Math.min(8, 2.5 + m.times, Math.max(3, spacing * 0.6))), cy = y + (sell ? 1 : -1) * (r + 8);
        // Absorbed selling means waiting buyers, so it wears the buyers' colour, and the other way round.
        const colour = sell ? palette.up : palette.down;
        ctx.beginPath();
        ctx.arc(x * hr, cy * vr, r * vr, 0, 2 * Math.PI);
        ctx.fillStyle = rgba(colour, 0.25);
        ctx.fill();
        ctx.strokeStyle = colour;
        ctx.lineWidth = Math.max(1, Math.round(1.5 * vr));
        ctx.stroke();
      }
      ctx.restore();
    });
  }
}
