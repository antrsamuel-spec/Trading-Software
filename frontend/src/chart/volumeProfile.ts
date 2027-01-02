/** Volume profile (D-143, D-161): how much traded at each price, drawn as bars from the left or the right edge of the chart, with
 * the amount in every row. It serves the high volume nodes and the Volume profile indicator; rows are joined on screen until a
 * number fits, as in the footprint (D-139). */
import type { IChartApi, IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesApi, ISeriesPrimitive, SeriesAttachedParameter, SeriesType, Time } from "lightweight-charts";

import { backing } from "./backing";

import type { FootprintBar } from "../api";
import { compact } from "../footprintGrid";
import { fonts, palette, rgba } from "../theme";

/** Volume per price row: row k covers [first + k, first + k + 1) × step. */
export interface Profile { first: number; step: number; volume: number[]; /** Bought by the side that took the price, per row; only when every candle says. */ buy?: number[] }
/** One row as drawn. `area`: inside the value area. `tag`: point of control, value area high or low. */
export interface ProfileRow { from: number; to: number; volume: number; buy?: number; share: number; area: boolean; tag: "" | "POC" | "VAH" | "VAL" }

/** Usual share of the volume that makes the value area, and the smallest height of a row that carries a number. */
const VALUE_AREA = 0.7, NUMBER_HEIGHT = 13;

/** Joins `by` neighbouring rows (at round prices) and finds the point of control and the value area among the joined rows. */
export function profileRows(p: Profile, by: number, valueArea = VALUE_AREA): ProfileRow[] {
  const start = Math.floor(p.first / by), rows: ProfileRow[] = [], total = p.volume.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return [];
  p.volume.forEach((v, k) => {
    const n = Math.floor((p.first + k) / by) - start;
    while (rows.length <= n) rows.push({ from: (start + rows.length) * by * p.step, to: (start + rows.length + 1) * by * p.step, volume: 0, share: 0, area: false, tag: "" });
    rows[n]!.volume += v;
    if (p.buy) rows[n]!.buy = (rows[n]!.buy ?? 0) + p.buy[k]!;
  });
  for (const r of rows) r.share = r.volume / total;
  // From the point of control outwards, always towards the busier neighbour, until the value area holds its share.
  const poc = rows.reduce((best, r, i) => (r.volume > rows[best]!.volume ? i : best), 0);
  let low = poc, high = poc, inside = rows[poc]!.volume;
  while (inside < valueArea * total - 1e-9 && (low > 0 || high < rows.length - 1)) {
    const down = rows[low - 1]?.volume ?? -1, up = rows[high + 1]?.volume ?? -1;
    if (up >= down) inside += rows[++high]!.volume; else inside += rows[--low]!.volume;
  }
  for (let i = low; i <= high; i++) rows[i]!.area = true;
  rows[high]!.tag = "VAH"; rows[low]!.tag = "VAL"; rows[poc]!.tag = "POC";
  return rows;
}

/** How many rows to join so that a row of `height` pixels grows tall enough for a number: 1, 2, 5, 10, 20 ... */
export function joined(height: number): number {
  for (let ten = 1; ten < 1e6; ten *= 10) for (const m of [1, 2, 5]) if (m * ten * height >= NUMBER_HEIGHT) return m * ten;
  return 1e6;
}

type Y = (price: number) => number | null;
interface Paint { ctx: CanvasRenderingContext2D; width: number; height: number; hr: number; vr: number; /** Filled under every bar, so that grid lines do not run through it. */ back?: string }

/** The longest bar, in the units of `width`: a share of the chart, at most 420 pixels. */
export const longest = (width: number, share: number, ratio = 1): number => Math.min(width * share, 420 * ratio * Math.max(1, share / 0.25));

/** The bars, behind the candles. `share` is the longest bar's part of the chart; `busy` says whether a price lies in a high volume node. */
export function drawBars({ ctx, width, hr, vr, back }: Paint, rows: readonly ProfileRow[], y: Y, share: number, busy: (price: number) => boolean, right: boolean, opacity = 1): void {
  const most = Math.max(...rows.map((r) => r.volume)), long = longest(width, share, hr);
  for (const r of rows) {
    const top = y(r.to), floor = y(r.from);
    if (top === null || floor === null || r.volume <= 0) continue;
    const y0 = Math.round(top * vr), tall = Math.max(1, Math.round(floor * vr) - y0), h = Math.max(1, tall - Math.max(1, Math.round(vr)));
    if (r.buy !== undefined) {   // bought and sold side by side; the value area stays the stronger
      const whole = Math.max(1, Math.round(long * (r.volume / most))), bought = Math.round(whole * (r.buy / r.volume)), strength = (r.tag === "POC" ? 0.75 : r.area ? 0.5 : 0.28) * opacity;
      const x = right ? width - whole : 0;
      if (back) { ctx.fillStyle = back; ctx.fillRect(x, y0, whole, tall); }   // the gap between rows too
      ctx.fillStyle = rgba(palette.up, strength); ctx.fillRect(x, y0, bought, h);
      ctx.fillStyle = rgba(palette.down, strength); ctx.fillRect(x + bought, y0, whole - bought, h);
      continue;
    }
    const length = Math.max(1, Math.round(long * (r.volume / most)));
    if (back) { ctx.fillStyle = back; ctx.fillRect(right ? width - length : 0, y0, length, tall); }
    ctx.fillStyle = r.tag === "POC" ? rgba(palette.accent, 0.75 * opacity) : busy((r.from + r.to) / 2) ? rgba(palette.accent, 0.5 * opacity) : rgba(palette.muted, (r.area ? 0.38 : 0.2) * opacity);
    ctx.fillRect(right ? width - length : 0, y0, length, h);
  }
}

/** The amounts, above the candles so that they stay readable; rows under the readout stay without one. */
export function drawAmounts({ ctx, width, height, hr, vr }: Paint, rows: readonly ProfileRow[], y: Y, clear: number, right: boolean): void {
  ctx.font = `500 ${Math.round(12 * vr)}px ${fonts.mono}`;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  for (const r of rows) {
    const top = y(r.to), floor = y(r.from);
    if (top === null || floor === null || r.volume <= 0 || floor - top < NUMBER_HEIGHT - 2) continue;
    const middle = (top + floor) / 2;
    if (middle < clear || (middle + 7) * vr > height) continue;
    const text = `${compact(r.volume)}${r.tag && ` ${r.tag}`}`, w = ctx.measureText(text).width, x = right ? width - 4 * hr - w : 4 * hr;
    ctx.fillStyle = rgba(palette.surface, 0.6);
    ctx.fillRect(x - 2 * hr, (middle - 6.5) * vr, w + 4 * hr, 13 * vr);
    ctx.fillStyle = r.area ? palette.text : palette.muted;
    ctx.fillText(text, x, middle * vr);
  }
}

// ---- The Volume profile indicator (D-161) ------------------------------------------------------------

/** Ranges, in the order of the indicator's choices. */
export const ON_SCREEN = 0, LAST = 1, TODAY = 2, WEEK = 3, DAYS = 4;
export type ProfileSettings = Record<string, number>;
interface VBar { time: number; high: number; low: number; volume: number; close?: number }

/** Which prices a profile covers, in the order of the indicator's choices: those its candles reached, every price on screen,
 * or a distance above and below the latest price. The last two count every loaded candle that traded there. */
export const AS_CANDLES = 0, ON_PRICES = 1, AROUND = 2;
export type Band = readonly [number, number];
export function bandOf(set: ProfileSettings, shown: Band | null, last: number): Band | undefined {
  const band: Band | null = set.reach === ON_PRICES ? shown : set.reach === AROUND && last > 0 ? [last * Math.max(0, 1 - set.down! / 100), last * (1 + set.up! / 100)] : null;
  return band && band[1] > band[0] ? band : undefined;
}
export interface Summary { profile: Profile | null; used: number; /** The loaded candles start after the day or week did. */ partial: boolean; /** Candles whose rows came from real trades. */ traded: number; poc: number; vah: number; val: number }

/** The next step of 1, 2 or 5 times a power of ten at or above `x`. */
export function niceStep(x: number): number {
  const ten = 10 ** Math.floor(Math.log10(x));
  return [1, 2, 5, 10].map((m) => m * ten).find((s) => s >= x * (1 - 1e-9))!;
}

/** Volume per price row. A candle says how much traded but not at which price, so its volume is spread evenly from low to high;
 * candles with a footprint use their real rows instead. Row k covers [first + k, first + k + 1) × step. */
export function spreadByPrice(used: readonly VBar[], rows: number, exact?: ReadonlyMap<number, FootprintBar>, rowSize = 0,
  boughtShare?: (time: number) => number | undefined, band?: Band): Profile | null {
  let low = Infinity, high = -Infinity;
  for (const b of used) { low = Math.min(low, b.low); high = Math.max(high, b.high); }
  if (band) [low, high] = band;
  if (!(high > low)) return null;
  const step = niceStep((high - low) / rows), first = Math.floor(low / step + 1e-9), volume = new Array<number>(Math.floor(high / step + 1e-9) - first + 1).fill(0);
  const buy = boughtShare && used.every((b) => boughtShare(b.time) !== undefined) ? volume.map(() => 0) : undefined;
  let share = 0;
  const add = (k: number, v: number) => { volume[k]! += v; if (buy) buy[k]! += v * share; };
  /** Spreads `v` evenly over the prices lo to hi; with a band, only the part inside it counts. */
  const spread = (lo: number, hi: number, v: number) => {
    if (band) {
      const from = Math.max(lo, band[0]), to = Math.min(hi, band[1]);
      if (to < from || (to === from && hi > lo)) return;
      if (hi > lo) v *= (to - from) / (hi - lo);
      [lo, hi] = [from, to];
    }
    const a = Math.max(0, lo / step - first), b = Math.min(volume.length, hi / step - first);
    if (b - a < 1e-9) { add(Math.min(volume.length - 1, Math.max(0, Math.floor(a + 1e-9))), v); return; }
    for (let k = Math.floor(a); k < b; k++) add(k, (v * (Math.min(b, k + 1) - Math.max(a, k))) / (b - a));
  };
  for (const b of used) {
    share = buy ? boughtShare!(b.time)! : 0;
    const real = rowSize > 0 ? exact?.get(b.time) : undefined;
    if (real?.levels.length) for (const l of real.levels) spread(Math.max(l.price, b.low), Math.min(l.price + rowSize, b.high), l.total);
    else spread(b.low, b.high, b.volume);
  }
  return buy ? { first, step, volume, buy } : { first, step, volume };
}

/** Thin places: a row with less than half the average volume and less than both neighbours. */
export function lowRows(rows: readonly ProfileRow[]): ProfileRow[] {
  const average = rows.reduce((a, r) => a + r.volume, 0) / (rows.length || 1);
  return rows.filter((r, i) => i > 0 && i < rows.length - 1 && r.volume < average / 2 && r.volume < rows[i - 1]!.volume && r.volume < rows[i + 1]!.volume);
}

/**
 * The busiest price so far, candle by candle, starting again each UTC day or week. Each candle's volume is spread
 * over its range, in rows of one two-thousandth of the price, so nothing later changes an earlier value.
 */
export function developingPoc(bars: readonly VBar[], period: "day" | "week"): (number | null)[] {
  let key = NaN, step = 0, best = -1, at = 0;
  const volume = new Map<number, number>();
  return bars.map((b) => {
    const day = Math.floor(b.time / 86_400), now = period === "week" ? Math.floor((day + 3) / 7) : day;
    if (now !== key) { key = now; volume.clear(); best = -1; step = niceStep((b.high || 1) / 2000); }
    const lo = Math.floor(b.low / step), hi = Math.floor(b.high / step), part = b.volume / (hi - lo + 1);
    for (let k = lo; k <= hi; k++) {
      const v = (volume.get(k) ?? 0) + part;
      volume.set(k, v);
      if (v > best) { best = v; at = k; }
    }
    return best > 0 ? (at + 0.5) * step : null;
  });
}

/** The profile of the chosen range. `view`: the candles on screen, as places on the time axis (only for "on screen"). */
export function profileOf(bars: readonly VBar[], set: ProfileSettings, view: { from: number; to: number } | null, exact?: ReadonlyMap<number, FootprintBar>, rowSize = 0,
  boughtShare?: (time: number) => number | undefined, shown: Band | null = null): Summary {
  let used: readonly VBar[] = bars, partial = false;
  const newest = bars[bars.length - 1]?.time ?? 0, day = newest - (newest % 86_400), start = set.range === WEEK ? day - ((new Date(day * 1000).getUTCDay() + 6) % 7) * 86_400 : day;
  const band = bandOf(set, shown, bars[bars.length - 1]?.close ?? 0);
  if (band) { used = bars.filter((b) => b.high >= band[0] && b.low <= band[1]); }
  else if (set.range === ON_SCREEN && view) used = bars.slice(Math.max(0, Math.round(view.from)), Math.max(0, Math.round(view.to) + 1));
  else if (set.range === LAST) used = bars.slice(-set.candles!);
  else if (set.range === DAYS) { const from = day - (set.days! - 1) * 86_400; used = bars.filter((b) => b.time >= from); partial = (bars[0]?.time ?? 0) > from; }
  else if (set.range === TODAY || set.range === WEEK) { used = bars.filter((b) => b.time >= start); partial = (bars[0]?.time ?? 0) > start; }
  const profile = spreadByPrice(used, set.rows!, exact, rowSize, set.split ? boughtShare : undefined, band), rows = profile ? profileRows(profile, 1, set.area! / 100) : [];
  const area = rows.filter((r) => r.area), poc = rows.find((r) => r.tag === "POC");
  return { profile, used: used.length, partial, traded: rowSize > 0 && exact ? used.filter((b) => exact.get(b.time)?.levels.length).length : 0,
    poc: poc ? (poc.from + poc.to) / 2 : NaN, vah: area.length ? area[area.length - 1]!.to : NaN, val: area.length ? area[0]!.from : NaN };
}

/** The profile of the candles between two moments, in either order (the fixed range drawing). */
export function fixedProfile(bars: readonly VBar[], from: number, to: number): { rows: ProfileRow[]; used: number } | null {
  const lo = Math.min(from, to), hi = Math.max(from, to), used = bars.filter((b) => b.time >= lo && b.time <= hi);
  const p = spreadByPrice(used, 30);
  return p ? { rows: profileRows(p, 1), used: used.length } : null;
}

export interface ProfileData { bars: readonly VBar[]; settings: ProfileSettings; exact?: ReadonlyMap<number, FootprintBar>; rowSize: number; boughtShare?: (time: number) => number | undefined }

/** The lowest and highest price on the price pane, in round steps so that a hair's movement does not work a profile out again. */
export function pricesShown(chart: IChartApi, series: ISeriesApi<SeriesType>): Band | null {
  const top = series.coordinateToPrice(0), floor = series.coordinateToPrice(chart.paneSize().height);
  if (top === null || floor === null || top === floor) return null;
  const lo = Math.min(top, floor), hi = Math.max(top, floor), step = niceStep((hi - lo) / 100);
  return [Math.max(0, Math.floor(lo / step) * step), Math.ceil(hi / step) * step];
}

/** The Volume profile indicator on the price pane. It follows the view, so it is worked out when drawn. */
export class VolumeProfileLayer implements ISeriesPrimitive<Time> {
  private chart: IChartApi | null = null;
  private series: ISeriesApi<SeriesType> | null = null;
  private requestUpdate: (() => void) | null = null;
  private data: ProfileData | null = null;
  private made: { key: string; summary: Summary; by: number; rows: ProfileRow[] } | null = null;
  private version = 0;
  private told = "";
  private readonly views: IPrimitivePaneView[];
  /** Told the summary whenever it changes, for the readout. */
  onSummary: (s: Summary | null) => void = () => {};

  constructor() {
    const back: IPrimitivePaneRenderer = { draw: (t) => this.paint(t, false) }, front: IPrimitivePaneRenderer = { draw: (t) => this.paint(t, true) };
    this.views = [{ zOrder: () => "bottom", renderer: () => back }, { zOrder: () => "top", renderer: () => front }];
  }

  attached(param: SeriesAttachedParameter<Time>): void { this.chart = param.chart; this.series = param.series; this.requestUpdate = param.requestUpdate; }
  detached(): void { this.chart = null; this.series = null; this.requestUpdate = null; }
  paneViews(): readonly IPrimitivePaneView[] { return this.views; }
  updateAllViews(): void {}
  set(data: ProfileData | null): void {
    this.data = data; this.version += 1; this.made = null;
    if (!data) this.tell(null);
    this.requestUpdate?.();
  }
  /** The row at a price, as drawn. */
  rowAt(price: number): ProfileRow | undefined { return this.made?.rows.find((r) => price >= r.from && price < r.to); }

  private tell(s: Summary | null): void {
    const key = s ? `${s.used} ${s.partial} ${s.traded} ${s.poc} ${s.vah} ${s.val}` : "";
    if (key !== this.told) { this.told = key; window.setTimeout(() => this.onSummary(s), 0); }
  }

  private current(): { summary: Summary; rows: ProfileRow[] } | null {
    const d = this.data, series = this.series, view = this.chart?.timeScale().getVisibleLogicalRange() ?? null;
    if (!d || !series) return null;
    const shown = d.settings.reach === ON_PRICES && this.chart ? pricesShown(this.chart, series) : null;
    const key = `${this.version} ${d.settings.range === ON_SCREEN && view ? `${Math.round(view.from)} ${Math.round(view.to)}` : ""} ${shown?.join(" ") ?? ""}`;
    if (this.made?.key !== key) this.made = { key, summary: profileOf(d.bars, d.settings, view, d.exact, d.rowSize, d.boughtShare, shown), by: 0, rows: [] };
    const made = this.made, p = made.summary.profile;
    this.tell(made.summary);
    if (!p) return null;
    const a = series.priceToCoordinate(p.first * p.step), b = series.priceToCoordinate((p.first + p.volume.length) * p.step);
    if (a == null || b == null || a <= b) return null;
    // With numbers the rows are joined until a number fits; without them they stay as fine as chosen.
    const by = d.settings.numbers ? joined((a - b) / p.volume.length) : 1;
    if (by !== made.by) { made.by = by; made.rows = profileRows(p, by, d.settings.area! / 100); }
    return made;
  }

  private paint(target: Parameters<IPrimitivePaneRenderer["draw"]>[0], front: boolean): void {
    const made = this.current(), series = this.series;
    if (!made || !series || !this.data) return;
    const set = this.data.settings, right = set.side === 1, y = (price: number) => series.priceToCoordinate(price);
    target.useBitmapCoordinateSpace(({ context: ctx, bitmapSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      const paint = { ctx, width: bitmapSize.width, height: bitmapSize.height, hr, vr, ...(this.chart ? { back: backing(this.chart) } : {}) };
      ctx.save();
      if (!front) {
        drawBars(paint, made.rows, y, set.width! / 100, () => false, right, set.opacity! / 100);
        if (set.lvn) for (const r of lowRows(made.rows)) {
          const at = y((r.from + r.to) / 2);
          if (at === null) continue;
          ctx.fillStyle = rgba(palette.text, 0.45);
          for (let x = 0; x < bitmapSize.width; x += 5 * hr) ctx.fillRect(x, Math.round(at * vr), 2 * hr, Math.max(1, Math.round(vr)));
        }
        const levels = set.lines === 0 ? [] : set.lines === 1 ? [made.summary.poc] : [made.summary.poc, made.summary.vah, made.summary.val];
        levels.forEach((price, i) => {
          const at = y(price);
          if (at === null || !Number.isFinite(price)) return;
          ctx.fillStyle = i === 0 ? rgba(palette.accent, 0.8) : rgba(palette.muted, 0.7);
          for (let x = 0; x < bitmapSize.width; x += (i === 0 ? 10 : 6) * hr) ctx.fillRect(x, Math.round(at * vr), (i === 0 ? 6 : 2) * hr, Math.max(1, Math.round(vr)));
        });
      } else if (set.numbers) drawAmounts(paint, made.rows, y, 32, right);
      ctx.restore();
    });
  }
}
