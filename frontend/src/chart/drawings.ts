/**
 * Drawings on the candle chart (D-108, D-121): lines, rays, trend lines, boxes, Fibonacci retracements, measurements
 * and price alarms. They belong to a market,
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

import { fonts, palette, rgba } from "../theme";

export type DrawKind = "hline" | "ray" | "vline" | "trend" | "box" | "fib" | "measure";
export type Tool = "none" | DrawKind | "alarm" | "erase";
/** Drawings placed with one click; the others take two (start, then end). */
export const ONE_CLICK: readonly DrawKind[] = ["hline", "ray", "vline"];
const KINDS: readonly DrawKind[] = ["hline", "ray", "vline", "trend", "box", "fib", "measure"];
/** Retracement levels of the Fibonacci tool: 0 at the end of the move, 1 at its start. */
export const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;

export interface Point { time: number; price: number }
export interface Drawing { id: string; kind: DrawKind; a: Point; b?: Point }

export const TOOLS: { id: Tool; label: string; key: string; title: string }[] = [
  { id: "none", label: "Cursor", key: "Esc", title: "Move the chart; no drawing" },
  { id: "hline", label: "Line", key: "H", title: "Horizontal line: one click at a price" },
  { id: "ray", label: "Ray", key: "R", title: "Horizontal ray: one click; the line starts there and runs to the right" },
  { id: "vline", label: "Vertical", key: "V", title: "Vertical line: one click at a moment" },
  { id: "trend", label: "Trend", key: "T", title: "Trend line: click the start, then the end" },
  { id: "box", label: "Box", key: "B", title: "Box (zone): click one corner, then the opposite one" },
  { id: "fib", label: "Fib", key: "G", title: "Fibonacci retracement: click the start of a move, then its end" },
  { id: "measure", label: "Measure", key: "M", title: "Measure: click two points to see the price change, percent and number of bars" },
  { id: "alarm", label: "Alarm", key: "A", title: "Price alarm: click a price; a sound plays when the live price reaches it" },
  { id: "erase", label: "Erase", key: "E", title: "Eraser: click a drawing or an alarm to remove it" },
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
      if (!d || typeof d.id !== "string" || !a || !KINDS.includes(d.kind as DrawKind)) continue;
      const kind = d.kind as DrawKind;
      if (!ONE_CLICK.includes(kind) && !b) continue;
      items.push(ONE_CLICK.includes(kind) ? { id: d.id, kind, a } : { id: d.id, kind, a, b: b! });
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

  /** A price written like the price axis writes it. */
  private price(v: number): string {
    try { return this.series ? this.series.priceFormatter().format(v) : String(v); } catch { return v.toPrecision(6); }
  }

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
      const found = { type: "drawing" as const, id: d.id };
      if (d.kind === "hline") { if (Math.abs(a[1] - y) <= HIT_PX) return found; continue; }
      if (d.kind === "ray") { if (Math.abs(a[1] - y) <= HIT_PX && x >= a[0] - HIT_PX) return found; continue; }
      if (d.kind === "vline") { if (Math.abs(a[0] - x) <= HIT_PX) return found; continue; }
      const b = this.xy(d.b!);
      if (!b) continue;
      if (d.kind === "trend" && segmentDistance([x, y], a, b) <= HIT_PX) return found;
      if (d.kind === "fib") {
        const inX = x >= Math.min(a[0], b[0]) - HIT_PX && x <= Math.max(a[0], b[0]) + HIT_PX;
        if (inX && FIB_LEVELS.some((r) => Math.abs(b[1] + (a[1] - b[1]) * r - y) <= HIT_PX)) return found;
      }
      if (d.kind === "box" || d.kind === "measure") {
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
        if (d.kind === "hline" || d.kind === "ray") {
          const y = Math.round(a[1] * vr) + 0.5;
          c.beginPath(); c.moveTo(d.kind === "ray" ? a[0] * hr : 0, y); c.lineTo(bitmapSize.width, y); c.stroke();
          if (d.kind === "ray") { c.fillStyle = colour; c.beginPath(); c.arc(a[0] * hr, y, 2.5 * hr, 0, Math.PI * 2); c.fill(); }
          continue;
        }
        if (d.kind === "vline") {
          const x = Math.round(a[0] * hr) + 0.5;
          c.beginPath(); c.moveTo(x, 0); c.lineTo(x, bitmapSize.height); c.stroke();
          continue;
        }
        const b = d.b && this.xy(d.b);
        if (!b) continue;
        c.font = `${Math.round(11 * vr)}px ${fonts.mono}`;
        c.textBaseline = "bottom";
        if (d.kind === "fib") {
          const x0 = Math.min(a[0], b[0]) * hr, x1 = Math.max(a[0], b[0]) * hr;
          for (const r of FIB_LEVELS) {
            const price = d.b!.price + (d.a.price - d.b!.price) * r;
            const y = Math.round((b[1] + (a[1] - b[1]) * r) * vr) + 0.5;
            c.strokeStyle = r === 0 || r === 1 ? colour : rgba(palette.accent, 0.55);
            c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
            c.fillStyle = colour;
            c.fillText(`${r} (${this.price(price)})`, x0 + 3 * hr, y - 2 * vr);
          }
          c.strokeStyle = rgba(palette.accent, 0.4); c.setLineDash([4 * hr, 4 * hr]);
          c.beginPath(); c.moveTo(a[0] * hr, a[1] * vr); c.lineTo(b[0] * hr, b[1] * vr); c.stroke();
          c.setLineDash([]);
          continue;
        }
        if (d.kind === "measure") {
          const rising = d.b!.price >= d.a.price;
          const tone = rising ? palette.up : palette.down;
          const x0 = Math.min(a[0], b[0]) * hr, y0 = Math.min(a[1], b[1]) * vr;
          const w = Math.abs(b[0] - a[0]) * hr, h = Math.abs(b[1] - a[1]) * vr;
          c.fillStyle = rgba(tone, 0.14); c.fillRect(x0, y0, w, h);
          c.strokeStyle = tone; c.strokeRect(x0 + 0.5, y0 + 0.5, w, h);
          const label = measureLabel(d.a, d.b!, this.times, (v) => this.price(v));
          const tw = c.measureText(label).width + 8 * hr;
          const lx = Math.min(Math.max(0, x0 + w / 2 - tw / 2), bitmapSize.width - tw);
          const ly = rising ? Math.max(16 * vr, y0 - 4 * vr) : Math.min(bitmapSize.height - 2 * vr, y0 + h + 18 * vr);
          c.fillStyle = rgba(palette.surface, 0.9); c.fillRect(lx, ly - 15 * vr, tw, 15 * vr);
          c.fillStyle = tone; c.fillText(label, lx + 4 * hr, ly - 2 * vr);
          continue;
        }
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

/** Label of a measurement: price change, percent change and the number of bars between the two points. */
export function measureLabel(a: Point, b: Point, times: readonly number[], fmt: (v: number) => string = (v) => String(v)): string {
  const change = b.price - a.price;
  const pct = a.price !== 0 ? (change / a.price) * 100 : 0;
  const la = timeToLogical(times, a.time), lb = timeToLogical(times, b.time);
  const bars = la === null || lb === null ? null : Math.round(lb - la);
  const sign = change >= 0 ? "+" : "−";
  return `${sign}${fmt(Math.abs(change))} (${sign}${Math.abs(pct).toFixed(2)}%)` + (bars === null ? "" : ` · ${bars} bar${Math.abs(bars) === 1 ? "" : "s"}`);
}
