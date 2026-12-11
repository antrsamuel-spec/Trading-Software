/**
 * Drawings on the candle chart (D-108): horizontal lines, trend lines, boxes and price alarms. They belong to a market,
 * not to one chart, so they show on every timeframe and in every chart of that market. Stored in this browser only.
 * Points are (time, price); time is placed between the loaded bars, so a line drawn on 5m sits at the same moment on 1h.
 */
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

import { palette, rgba } from "../theme";

export type DrawKind = "hline" | "trend" | "box";
export type Tool = "none" | DrawKind | "alarm" | "erase";

export interface Point { time: number; price: number }
export interface Drawing { id: string; kind: DrawKind; a: Point; b?: Point }

export const TOOLS: { id: Tool; label: string; key: string; title: string }[] = [
  { id: "none", label: "Cursor", key: "Esc", title: "Move the chart; no drawing" },
  { id: "hline", label: "Line", key: "H", title: "Horizontal line: one click at a price" },
  { id: "trend", label: "Trend", key: "T", title: "Trend line: click the start, then the end" },
  { id: "box", label: "Box", key: "B", title: "Box (zone): click one corner, then the opposite one" },
  { id: "alarm", label: "Alarm", key: "A", title: "Price alarm: click a price; a sound plays when the live price reaches it" },
  { id: "erase", label: "Erase", key: "E", title: "Click a drawing or an alarm to remove it" },
];

export const DRAWINGS_KEY = "chart.drawings.v1";
const MAX_PER_MARKET = 200;

// ---- storage, shared by every chart of the page -------------------------------------------------------------

type Store = Record<string, Drawing[]>;
let store: Store | null = null;
const listeners = new Set<() => void>();

function cleanPoint(p: unknown): Point | null {
  const r = p as Partial<Point> | null;
  return r && Number.isFinite(r.time) && Number.isFinite(r.price) ? { time: r.time!, price: r.price! } : null;
}

export function cleanDrawings(raw: unknown): Store {
  const out: Store = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [symbol, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const items: Drawing[] = [];
    for (const d of list as Partial<Drawing>[]) {
      const a = cleanPoint(d?.a), b = cleanPoint(d?.b);
      if (!d || typeof d.id !== "string" || !a || !(d.kind === "hline" || d.kind === "trend" || d.kind === "box")) continue;
      if (d.kind !== "hline" && !b) continue;
      items.push(d.kind === "hline" ? { id: d.id, kind: d.kind, a } : { id: d.id, kind: d.kind, a, b: b! });
    }
    if (items.length) out[symbol] = items.slice(-MAX_PER_MARKET);
  }
  return out;
}

function load(): Store {
  if (store) return store;
  try { store = cleanDrawings(JSON.parse(localStorage.getItem(DRAWINGS_KEY) ?? "{}")); } catch { store = {}; }
  return store;
}

function save(next: Store): void {
  store = next;
  try { localStorage.setItem(DRAWINGS_KEY, JSON.stringify(next)); } catch { /* kept until the page closes */ }
  for (const fn of listeners) fn();
}

export const drawingsFor = (symbol: string): Drawing[] => load()[symbol] ?? [];
export function addDrawing(symbol: string, d: Drawing): void {
  const s = load();
  save({ ...s, [symbol]: [...(s[symbol] ?? []), d].slice(-MAX_PER_MARKET) });
}
export function removeDrawing(symbol: string, id: string): void {
  const s = load();
  save({ ...s, [symbol]: (s[symbol] ?? []).filter((d) => d.id !== id) });
}
export function clearDrawings(symbol: string): void {
  const s = { ...load() };
  delete s[symbol];
  save(s);
}
export function subscribeDrawings(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
/** For tests: forget the copy in memory. */
export function resetDrawingStore(): void { store = null; }

export const newId = (): string => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// ---- geometry ------------------------------------------------------------------------------------------------

/** Fractional bar position of a time among sorted bar times; beyond the ends it continues at the last bar spacing. */
export function timeToLogical(times: readonly number[], t: number): number | null {
  const n = times.length;
  if (!n) return null;
  if (n === 1) return 0;
  if (t <= times[0]!) return (t - times[0]!) / (times[1]! - times[0]!);
  if (t >= times[n - 1]!) return n - 1 + (t - times[n - 1]!) / (times[n - 1]! - times[n - 2]!);
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (times[mid]! <= t) lo = mid; else hi = mid; }
  return lo + (t - times[lo]!) / (times[hi]! - times[lo]!);
}

/** The time at a fractional bar position (the inverse of timeToLogical). */
export function logicalToTime(times: readonly number[], logical: number): number | null {
  const n = times.length;
  if (!n) return null;
  if (n === 1) return times[0]!;
  const step = (i: number) => times[Math.min(n - 1, Math.max(1, i))]! - times[Math.min(n - 2, Math.max(0, i - 1))]!;
  if (logical <= 0) return times[0]! + logical * step(1);
  if (logical >= n - 1) return times[n - 1]! + (logical - (n - 1)) * step(n - 1);
  const lo = Math.floor(logical);
  return times[lo]! + (logical - lo) * (times[lo + 1]! - times[lo]!);
}

/** Distance from point p to the segment a-b, in pixels. */
export function segmentDistance(p: [number, number], a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

// ---- the chart layer -----------------------------------------------------------------------------------------

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];
type Xy = [number, number];
const HIT_PX = 6;

export class DrawingLayer implements ISeriesPrimitive<Time> {
  private chart: IChartApi | null = null;
  private series: ISeriesApi<SeriesType> | null = null;
  private requestUpdate: (() => void) | null = null;
  private times: number[] = [];
  private items: Drawing[] = [];
  private alarms: { id: string; price: number }[] = [];
  /** The drawing being placed: first point fixed, second follows the mouse. */
  private preview: Drawing | null = null;
  private readonly view: IPrimitivePaneView;

  constructor() {
    const renderer: IPrimitivePaneRenderer = { draw: (target) => this.draw(target) };
    this.view = { zOrder: () => "top", renderer: () => renderer };
  }

  attached(p: SeriesAttachedParameter<Time>): void { this.chart = p.chart; this.series = p.series; this.requestUpdate = p.requestUpdate; }
  detached(): void { this.chart = null; this.series = null; this.requestUpdate = null; }
  paneViews(): readonly IPrimitivePaneView[] { return [this.view]; }
  updateAllViews(): void {}

  set(times: number[], items: Drawing[], alarms: { id: string; price: number }[]): void {
    this.times = times; this.items = items; this.alarms = alarms;
    this.requestUpdate?.();
  }
  setPreview(d: Drawing | null): void { this.preview = d; this.requestUpdate?.(); }

  /** Pixel position of a point, or null while the chart is not ready. */
  xy(p: Point): Xy | null {
    if (!this.chart || !this.series) return null;
    const logical = timeToLogical(this.times, p.time);
    const x = logical === null ? null : this.chart.timeScale().logicalToCoordinate(logical as never);
    const y = this.series.priceToCoordinate(p.price);
    return x === null || y === null ? null : [x, y];
  }

  /** The drawing or alarm under the mouse (pixels inside the pane). */
  hit(x: number, y: number): { type: "drawing" | "alarm"; id: string } | null {
    if (!this.series) return null;
    for (const al of this.alarms) {
      const ay = this.series.priceToCoordinate(al.price);
      if (ay !== null && Math.abs(ay - y) <= HIT_PX) return { type: "alarm", id: al.id };
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const d = this.items[i]!;
      const a = this.xy(d.a);
      if (!a) continue;
      if (d.kind === "hline") { if (Math.abs(a[1] - y) <= HIT_PX) return { type: "drawing", id: d.id }; continue; }
      const b = this.xy(d.b!);
      if (!b) continue;
      if (d.kind === "trend" && segmentDistance([x, y], a, b) <= HIT_PX) return { type: "drawing", id: d.id };
      if (d.kind === "box") {
        const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])], [y0, y1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
        if (x >= x0 - HIT_PX && x <= x1 + HIT_PX && y >= y0 - HIT_PX && y <= y1 + HIT_PX) return { type: "drawing", id: d.id };
      }
    }
    return null;
  }

  private draw(target: DrawTarget): void {
    if (!this.chart || !this.series) return;
    const all = this.preview ? [...this.items, this.preview] : this.items;
    if (!all.length && !this.alarms.length) return;
    target.useBitmapCoordinateSpace(({ context: c, bitmapSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      const line = Math.max(1, Math.round(hr * 1.5));
      for (const d of all) {
        const a = this.xy(d.a);
        if (!a) continue;
        const colour = d === this.preview ? rgba(palette.accent, 0.7) : palette.accent;
        c.strokeStyle = colour; c.lineWidth = line; c.setLineDash([]);
        if (d.kind === "hline") {
          const y = Math.round(a[1] * vr) + 0.5;
          c.beginPath(); c.moveTo(0, y); c.lineTo(bitmapSize.width, y); c.stroke();
          continue;
        }
        const b = d.b && this.xy(d.b);
        if (!b) continue;
        if (d.kind === "trend") {
          c.beginPath(); c.moveTo(a[0] * hr, a[1] * vr); c.lineTo(b[0] * hr, b[1] * vr); c.stroke();
          c.fillStyle = colour;
          for (const p of [a, b]) { c.beginPath(); c.arc(p[0] * hr, p[1] * vr, 2.5 * hr, 0, Math.PI * 2); c.fill(); }
        } else {
          const x0 = Math.min(a[0], b[0]) * hr, y0 = Math.min(a[1], b[1]) * vr;
          const w = Math.abs(b[0] - a[0]) * hr, h = Math.abs(b[1] - a[1]) * vr;
          c.fillStyle = rgba(palette.accent, 0.12); c.fillRect(x0, y0, w, h);
          c.strokeRect(x0 + 0.5, y0 + 0.5, w, h);
        }
      }
      for (const al of this.alarms) {
        const y = this.series!.priceToCoordinate(al.price);
        if (y === null) continue;
        const yy = Math.round(y * vr) + 0.5;
        c.strokeStyle = palette.orange; c.lineWidth = line; c.setLineDash([6 * hr, 4 * hr]);
        c.beginPath(); c.moveTo(0, yy); c.lineTo(bitmapSize.width, yy); c.stroke();
        c.setLineDash([]);
        // A small bell mark at the left edge.
        c.fillStyle = palette.orange;
        c.beginPath(); c.arc(8 * hr, yy, 4 * hr, 0, Math.PI * 2); c.fill();
      }
    });
  }
}
