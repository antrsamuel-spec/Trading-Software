/** High volume nodes and heavy absorption (D-142): two order-flow readings, worked out and drawn on the price pane.
 * Nodes: the price areas where most of the volume of the last candles traded. A candle says how much traded but not at which
 * price, so its volume is spread evenly from low to high; candles with a footprint use their real rows instead.
 * Absorption: a finished candle whose low (or high) took far more aggressive selling (or buying) than usual without giving way. */
import type { IChartApi, IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesApi, ISeriesPrimitive, SeriesAttachedParameter, SeriesType, Time } from "lightweight-charts";

import type { FootprintBar } from "../api";
import { compact } from "../footprintGrid";
import { fonts, palette, rgba } from "../theme";
import { bandOf, drawAmounts, drawBars, joined, longest, ON_PRICES, pricesShown, profileRows, spreadByPrice, type Profile, type ProfileData, type ProfileRow } from "./volumeProfile";
import { backing } from "./backing";

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];
interface VBar { time: number; high: number; low: number; volume: number }

/** One node: a price area, its busiest price, how much traded in it, its share of all counted volume, and where the counting starts. */
export interface Node { from: number; to: number; peak: number; volume: number; share: number; since: number }

/** Rows the counted price range is divided into, about. */
const ROWS = 120;
/** A node's peak is at least this many times the average row; its area reaches while rows hold this share of the peak. */
const PEAK_OVER_AVERAGE = 1.25, AREA_SHARE = 0.75;

/** Volume per price row over the last `count` candles. Row k covers [first + k, first + k + 1) × step. */
export function volumeByPrice(bars: readonly VBar[], count: number, exact?: ReadonlyMap<number, FootprintBar>, rowSize = 0): Profile | null {
  return spreadByPrice(bars.slice(-count), ROWS, exact, rowSize);
}

/** The strongest `most` nodes of the last `count` candles, highest price first. */
export function highVolumeNodes(bars: readonly VBar[], count: number, most: number, exact?: ReadonlyMap<number, FootprintBar>, rowSize = 0, p = volumeByPrice(bars, count, exact, rowSize)): Node[] {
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
    out.push({ from: (p.first + a) * p.step, to: (p.first + b + 1) * p.step, peak: (p.first + k + 0.5) * p.step, volume, share: volume / total, since });
  }
  return out.sort((x, y) => y.peak - x.peak);
}

/** Heavy trading that did not move the price on. `side` is the aggressive side that was absorbed; `other` is what the other side
 * traded in the same rows, `usual` the average of the candles before, `price` the busiest of those rows. */
export interface Absorbed { time: number; side: "sell" | "buy"; price: number; volume: number; other: number; usual: number; times: number }

/** What the price did after a mark: how many candles later it went beyond the candle's low (or high), or null while that holds. */
export function brokenAfter(m: Absorbed, bars: readonly VBar[], index: number): number | null {
  const own = bars[index]!;
  for (let i = index + 1; i < bars.length; i++) if (m.side === "sell" ? bars[i]!.low < own.low : bars[i]!.high > own.high) return i - index;
  return null;
}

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
        if (usual > 0 && held && e.own >= strength * usual && e.own >= ONE_SIDED * e.other) out.push({ time: b.time, side, price: e.price, volume: e.own, other: e.other, usual, times: e.own / usual });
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
  private marks: readonly (Absorbed & { broken?: boolean })[] = [];
  private profile: Profile | null = null;
  private share = 0;
  private look = { right: true, numbers: true, opacity: 1 };
  private rows: { by: number; list: ProfileRow[] } = { by: 0, list: [] };
  private wide: ProfileData | null = null;
  private made: { key: string; profile: Profile | null } | null = null;
  private readonly views: IPrimitivePaneView[];

  /** `indexOf` gives a candle's place on the time axis, `barAt` its high and low. */
  constructor(private readonly indexOf: (time: number) => number | undefined, private readonly barAt: (time: number) => { high: number; low: number } | undefined) {
    const back: IPrimitivePaneRenderer = { draw: (t) => { this.drawNodes(t); this.drawProfile(t); } }, front: IPrimitivePaneRenderer = { draw: (t) => { this.drawNumbers(t); this.drawLabels(t); this.drawMarks(t); } };
    this.views = [{ zOrder: () => "bottom", renderer: () => back }, { zOrder: () => "top", renderer: () => front }];
  }

  attached(param: SeriesAttachedParameter<Time>): void { this.chart = param.chart; this.series = param.series; this.requestUpdate = param.requestUpdate; }
  detached(): void { this.chart = null; this.series = null; this.requestUpdate = null; }
  paneViews(): readonly IPrimitivePaneView[] { return this.views; }
  updateAllViews(): void {}

  /** `share`: the longest bar of the profile as a part of the chart's width; 0 leaves the profile out. */
  setNodes(nodes: readonly Node[], profile: Profile | null = null, share = 0, look = this.look, wide: ProfileData | null = null): void { this.wide = wide; this.made = null; this.nodes = nodes; this.profile = share > 0 ? profile : null; this.share = share; this.look = look; this.rows = { by: 0, list: [] }; this.requestUpdate?.(); }
  /** The profile's row at a price, as drawn. */
  rowAt(price: number): ProfileRow | undefined { return this.rowsNow().find((r) => price >= r.from && price < r.to); }
  setMarks(marks: readonly (Absorbed & { broken?: boolean })[]): void { this.marks = marks; this.requestUpdate?.(); }

  /** The profile at the side: the one of the counted candles, or, when it is to reach further, one of every loaded candle at
   * the prices it covers. */
  private reaching(): Profile | null {
    const d = this.wide, chart = this.chart, series = this.series;
    if (!this.profile || !d || !chart || !series) return this.profile;
    const shown = d.settings.reach === ON_PRICES ? pricesShown(chart, series) : null;
    const band = bandOf(d.settings, shown, d.bars[d.bars.length - 1]?.close ?? 0);
    if (!band) return this.profile;
    const key = band.join(" ");
    if (this.made?.key !== key) {
      const at = d.bars.filter((b) => b.high >= band[0] && b.low <= band[1]);
      this.made = { key, profile: spreadByPrice(at, ROWS, d.exact, d.rowSize, undefined, band) };
      this.rows = { by: 0, list: [] };
    }
    return this.made.profile;
  }

  /** The rows for the present zoom. */
  private rowsNow(): ProfileRow[] {
    const p = this.reaching(), a = p && this.series?.priceToCoordinate(p.first * p.step), b = p && this.series?.priceToCoordinate((p.first + p.volume.length) * p.step);
    if (!p || a == null || b == null || a <= b) return [];
    const by = joined((a - b) / p.volume.length);
    if (by !== this.rows.by) this.rows = { by, list: profileRows(p, by) };
    return this.rows.list;
  }

  private drawProfile(target: DrawTarget): void {
    const rows = this.rowsNow(), series = this.series;
    if (!rows.length || !series) return;
    target.useBitmapCoordinateSpace(({ context: ctx, bitmapSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) =>
      drawBars({ ctx, width: bitmapSize.width, height: bitmapSize.height, hr, vr, ...(this.chart ? { back: backing(this.chart) } : {}) }, rows, (p) => series.priceToCoordinate(p), this.share, (p) => this.nodes.some((n) => p >= n.from && p <= n.to), this.look.right, this.look.opacity));
  }

  private drawNumbers(target: DrawTarget): void {
    const rows = this.rowsNow(), series = this.series;
    if (!rows.length || !series || !this.look.numbers) return;
    target.useBitmapCoordinateSpace(({ context: ctx, bitmapSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) =>
      drawAmounts({ ctx, width: bitmapSize.width, height: bitmapSize.height, hr, vr }, rows, (p) => series.priceToCoordinate(p), 32, this.look.right));
  }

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
      ctx.font = `500 ${Math.round(12 * vr)}px ${fonts.mono}`;
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      for (const n of this.nodes) {
        const middle = series.priceToCoordinate(n.peak);
        if (middle === null || middle < 0 || middle * vr > bitmapSize.height) continue;
        const text = `HVN ${compact(n.volume)} ${(n.share * 100).toFixed(0)}%`, x = bitmapSize.width - Math.round(8 * hr) - (this.profile && this.look.right ? Math.round(longest(bitmapSize.width, this.share, hr)) : 0), y = Math.round((middle < 44 ? Math.max(middle + 9, 36) : middle - 8) * vr), w = ctx.measureText(text).width, pad = 3 * hr;
        ctx.fillStyle = rgba(palette.surface, 0.75);
        ctx.fillRect(x - w - pad, y - 8 * vr, w + 2 * pad, 16 * vr);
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
      const written: { x: number; y: number; w: number; h: number }[] = [];
      // The strongest first: where labels would touch, the weaker one waits until there is room.
      for (const m of [...this.marks].sort((a, b) => b.times - a.times)) {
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
        // Filled while the candle's low (or high) holds, an empty ring once the price went beyond it.
        if (!m.broken) { ctx.fillStyle = rgba(colour, 0.45); ctx.fill(); }
        ctx.strokeStyle = colour;
        ctx.lineWidth = Math.max(1, Math.round(1.5 * vr));
        ctx.stroke();
        const lines = [`${compact(m.volume)} ${sell ? "sold" : "bought"}`, `${m.times.toFixed(1)}× usual`];
        ctx.font = `600 ${Math.round(12 * vr)}px ${fonts.mono}`;
        const w = Math.max(...lines.map((t) => ctx.measureText(t).width)) / hr + 8, h = 30, box = { x: x - w / 2, y: sell ? cy + r + 3 : cy - r - 3 - h, w, h };
        if (written.some((o) => box.x < o.x + o.w && o.x < box.x + box.w && box.y < o.y + o.h && o.y < box.y + box.h)) continue;
        written.push(box);
        ctx.fillStyle = rgba(palette.surface, 0.85);
        ctx.fillRect(box.x * hr, box.y * vr, w * hr, h * vr);
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = m.broken ? palette.muted : palette.text;
        ctx.fillText(lines[0]!, x * hr, (box.y + 8) * vr);
        ctx.font = `500 ${Math.round(12 * vr)}px ${fonts.mono}`;
        ctx.fillStyle = palette.muted;
        ctx.fillText(lines[1]!, x * hr, (box.y + 22) * vr);
      }
      ctx.restore();
    });
  }
}
