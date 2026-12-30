/**
 * Drawings on the candle chart (D-108, D-121, D-122): storage, selection, undo, and the layer that paints them. They belong
 * to a market, not to one chart, so they show on every timeframe and in every chart of that market. Stored in this browser only.
 * Points are (time, price); time is placed between the loaded bars, so a line drawn on 5m sits at the same moment on 1h.
 * The tools are listed in drawTools.ts; what each looks like is in drawShapes.ts.
 */
import { anchoredVwap, type VwapBar } from "./anchoredVwap";
import { fixedProfile } from "./volumeProfile";
import { backing } from "./backing";
import type { Rect } from "./drawbar";
import type {
  IChartApi,
  IPrimitivePaneRenderer,
  IPrimitivePaneView,
  ISeriesApi,
  ISeriesPrimitive,
  PrimitiveHoveredItem,
  SeriesAttachedParameter,
  SeriesType,
  Time,
} from "lightweight-charts";

import { fonts, palette, rgba } from "../theme";

import { gripsOf, hitShape, LINE_HEIGHT, shapeOf, TEXT_SIZES, textBox, type Prim, type ShapeContext, type Xy } from "./drawShapes";
import { isDrawKind, pointCount, type DrawKind } from "./drawTools";

export interface Point { time: number; price: number }
export type LineDash = "solid" | "dashed" | "dotted";
export interface DrawStyle {
  /** "#rrggbb"; missing = the theme's accent colour. */
  color?: string;
  width?: number;
  dash?: LineDash;
  text?: string;
  /** Text size in pixels. */
  size?: number;
  locked?: boolean;
  /** Kept, and not drawn (brief item 40). */
  hidden?: boolean;
}
export interface Drawing extends DrawStyle {
  id: string;
  kind: DrawKind;
  a: Point;
  b?: Point;
  /** Third and later points (channels, positions, brush strokes). */
  more?: Point[];
}

export const DRAWINGS_KEY = "chart.drawings.v1";
const MAX_PER_MARKET = 200;
/** Points of one brush stroke, characters of one text. */
export const MAX_STROKE = 400;
export const MAX_TEXT = 500;

// ---- storage, shared by every chart of the page -------------------------------------------------------------

type Store = Record<string, Drawing[]>;
let store: Store | null = null;
const listeners = new Set<() => void>();

function cleanPoint(p: unknown): Point | null {
  const r = p as Partial<Point> | null;
  return r && Number.isFinite(r.time) && Number.isFinite(r.price) ? { time: r.time!, price: r.price! } : null;
}

/** Only known style values pass; anything else is left out, which means the default. */
export function cleanDrawStyle(d: Partial<Record<keyof DrawStyle, unknown>>): DrawStyle {
  const out: DrawStyle = {};
  if (typeof d.color === "string" && /^#[0-9a-f]{6}$/i.test(d.color)) out.color = d.color.toLowerCase();
  if (d.width === 1 || d.width === 2 || d.width === 3 || d.width === 4) out.width = d.width;
  if (d.dash === "dashed" || d.dash === "dotted") out.dash = d.dash;
  if (typeof d.text === "string" && d.text.trim()) out.text = d.text.slice(0, MAX_TEXT);
  if ((TEXT_SIZES as readonly unknown[]).includes(d.size)) out.size = d.size as number;
  if (d.locked === true) out.locked = true;
  if (d.hidden === true) out.hidden = true;
  return out;
}

const isText = (kind: DrawKind) => kind === "text" || kind === "note";

export function cleanDrawings(raw: unknown): Store {
  const out: Store = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [symbol, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const items: Drawing[] = [];
    for (const d of list as Partial<Drawing>[]) {
      if (!d || typeof d.id !== "string" || !isDrawKind(d.kind)) continue;
      const n = pointCount(d.kind), stroke = d.kind === "brush" || d.kind === "highlighter";
      const pts = [d.a, d.b, ...(Array.isArray(d.more) ? d.more : [])].slice(0, stroke ? MAX_STROKE : n).map(cleanPoint);
      if (pts.length < n || pts.some((p) => !p)) continue;
      const style = cleanDrawStyle(d);
      if (isText(d.kind) && !style.text) continue;   // left empty: nothing to show
      const [a, b, ...more] = pts as Point[];
      items.push({ id: d.id, kind: d.kind, a: a!, ...(b ? { b } : {}), ...(more.length ? { more } : {}), ...style });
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

function tell(): void { for (const fn of [...listeners]) fn(); }
function save(next: Store): void {
  store = next;
  try { localStorage.setItem(DRAWINGS_KEY, JSON.stringify(next)); } catch { /* kept until the page closes */ }
  tell();
}

// Undo: the whole list before each change, for this visit only.
const MAX_UNDO = 100;
let past: Store[] = [], future: Store[] = [];
let lastMerge: string | null = null;
/** Saves a change that can be undone. Changes in a row with the same `merge` name (typing a text) count as one. */
function change(next: Store, merge: string | null = null): void {
  if (!merge || merge !== lastMerge) past = [...past, load()].slice(-MAX_UNDO);
  lastMerge = merge;
  future = [];
  save(next);
}
export const canUndo = (): boolean => past.length > 0;
export function undoDrawing(): void {
  const prev = past.pop();
  if (!prev) return;
  future.push(load());
  lastMerge = null;
  save(prev);
}
export function redoDrawing(): void {
  const next = future.pop();
  if (!next) return;
  past.push(load());
  lastMerge = null;
  save(next);
}

export const drawingsFor = (symbol: string): Drawing[] => load()[symbol] ?? [];
export function addDrawing(symbol: string, d: Drawing): void {
  const s = load();
  change({ ...s, [symbol]: [...(s[symbol] ?? []), d].slice(-MAX_PER_MARKET) });
}
export function replaceDrawing(symbol: string, d: Drawing, merge: string | null = null): void {
  const s = load(), list = s[symbol];
  if (!list?.some((x) => x.id === d.id)) return;
  change({ ...s, [symbol]: list.map((x) => (x.id === d.id ? d : x)) }, merge);
}
export function removeDrawing(symbol: string, id: string): void {
  const s = load();
  change({ ...s, [symbol]: (s[symbol] ?? []).filter((d) => d.id !== id) });
}
export function clearDrawings(symbol: string): void {
  const s = { ...load() };
  delete s[symbol];
  change(s);
}

// ---- the selected drawing: one for the whole page -----------------------------------------------------------

/** `around`: the drawing's outline in the window when it was selected; `area`: its chart. The options open beside the outline, inside the chart. */
export interface Selected { symbol: string; id: string; around: Rect; area: Rect }
let chosen: Selected | null = null;
export function selectDrawing(next: Selected | null): void {
  const old = chosen;
  if (!next && !old) return;
  chosen = next;
  lastMerge = null;
  if (old && old.id !== next?.id) {
    // A text left empty disappears, as if it had never been placed.
    const s = load(), d = s[old.symbol]?.find((x) => x.id === old.id);
    if (d && isText(d.kind) && !d.text?.trim()) {
      save({ ...s, [old.symbol]: s[old.symbol]!.filter((x) => x !== d) });
      return;
    }
  }
  tell();
}
export function selectedDrawing(): (Selected & { drawing: Drawing }) | null {
  const drawing = chosen && load()[chosen.symbol]?.find((d) => d.id === chosen!.id);
  return chosen && drawing ? { ...chosen, drawing } : null;
}

export function subscribeDrawings(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
/** For tests: forget the copy in memory. */
export function resetDrawingStore(): void { store = null; chosen = null; past = []; future = []; lastMerge = null; }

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

// ---- the chart layer -----------------------------------------------------------------------------------------

type DrawTarget = Parameters<IPrimitivePaneRenderer["draw"]>[0];
const HIT_PX = 6;
const GRIP_PX = 8;

export type Hit =
  | { type: "alarm"; id: string }
  | { type: "drawing"; id: string; on: "edge" | "area" }
  | { type: "grip"; id: string; index: number };

export class DrawingLayer implements ISeriesPrimitive<Time> {
  private chart: IChartApi | null = null;
  private series: ISeriesApi<SeriesType> | null = null;
  private requestUpdate: (() => void) | null = null;
  private times: number[] = [];
  private items: Drawing[] = [];
  private alarms: { id: string; price: number }[] = [];
  private selected: string | null = null;
  /** The drawing being placed, or the changed copy of one being dragged (it hides the saved one). */
  private preview: Drawing | null = null;
  private size = { width: 0, height: 0 };
  private readonly views: IPrimitivePaneView[];
  /** True while the cursor tool is active: the mouse pointer then shows that a drawing can be picked up. */
  clickable = true;

  constructor() {
    const renderer: IPrimitivePaneRenderer = { draw: (target) => this.draw(target) };
    const under: IPrimitivePaneRenderer = { draw: (target) => this.drawUnder(target) };
    this.views = [{ zOrder: () => "bottom", renderer: () => under }, { zOrder: () => "top", renderer: () => renderer }];
  }

  attached(p: SeriesAttachedParameter<Time>): void { this.chart = p.chart; this.series = p.series; this.requestUpdate = p.requestUpdate; }
  detached(): void { this.chart = null; this.series = null; this.requestUpdate = null; }
  paneViews(): readonly IPrimitivePaneView[] { return this.views; }
  updateAllViews(): void {}
  /** Asked by the chart library for the shape of the mouse pointer. */
  hitTest(x: number, y: number): PrimitiveHoveredItem | null {
    const hit = this.clickable ? this.hit(x, y, false) : null;
    return hit && { externalId: hit.id, zOrder: "top", cursorStyle: hit.type === "grip" ? "grab" : "pointer" };
  }

  /** The candles in use, asked again at every redraw so that live ones count. */
  candles: () => readonly VwapBar[] = () => [];

  set(times: number[], items: Drawing[], alarms: { id: string; price: number }[], selected: string | null = null): void {
    this.times = times; this.items = items.filter((d) => !d.hidden); this.alarms = alarms; this.selected = selected;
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

  private context(): ShapeContext {
    return {
      ...this.size, xy: (p) => this.xy(p), price: (v) => this.price(v),
      bars: (from, to) => {
        const a = timeToLogical(this.times, from), b = timeToLogical(this.times, to);
        return a === null || b === null ? null : Math.round(b - a);
      },
      anchored: (from) => anchoredVwap(this.candles(), from),
      profile: (from, to) => fixedProfile(this.candles(), from, to),
    };
  }

  /** What is under the mouse (pixels inside the pane). Lines win over fills, newer drawings over older ones. */
  hit(x: number, y: number, withAlarms = true): Hit | null {
    if (!this.series) return null;
    const ctx = this.context();
    const own = this.items.find((d) => d.id === this.selected);
    if (own && !own.locked) {
      const index = gripsOf(own, ctx).findIndex((g) => Math.hypot(g[0] - x, g[1] - y) <= GRIP_PX);
      if (index >= 0) return { type: "grip", id: own.id, index };
    }
    if (withAlarms) {
      for (const al of this.alarms) {
        const ay = this.series.priceToCoordinate(al.price);
        if (ay !== null && Math.abs(ay - y) <= HIT_PX) return { type: "alarm", id: al.id };
      }
    }
    let inside: Hit | null = null;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const d = this.items[i]!, on = hitShape(shapeOf(d, ctx), [x, y], HIT_PX);
      if (on === "edge") return { type: "drawing", id: d.id, on };
      if (on === "area" && !inside) inside = { type: "drawing", id: d.id, on };
    }
    return inside;
  }

  /** Behind the candles: a solid patch under each profile bar of a drawing, so that the grid lines do not run through it. */
  private drawUnder(target: DrawTarget): void {
    const chart = this.chart;
    if (!chart || !this.series) return;
    const profiles = [...this.items, ...(this.preview ? [this.preview] : [])].filter((d) => d.kind === "frvp");
    if (!profiles.length) return;
    target.useBitmapCoordinateSpace(({ context: c, mediaSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      this.size = { width: mediaSize.width, height: mediaSize.height };
      const ctx = this.context();
      c.save();
      c.scale(hr, vr);
      c.fillStyle = backing(chart);
      for (const d of profiles) for (const p of shapeOf(d, ctx)) {
        if (p.t !== "area" || !p.solid) continue;
        c.beginPath();
        p.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.closePath();
        c.fill();
      }
      c.restore();
    });
  }

  private draw(target: DrawTarget): void {
    if (!this.chart || !this.series) return;
    target.useBitmapCoordinateSpace(({ context: c, mediaSize, horizontalPixelRatio: hr, verticalPixelRatio: vr }) => {
      this.size = { width: mediaSize.width, height: mediaSize.height };
      const all = this.items.filter((d) => d.id !== this.preview?.id);
      if (this.preview) all.push(this.preview);
      if (!all.length && !this.alarms.length) return;
      const ctx = this.context();
      c.save();
      c.scale(hr, vr);
      // Level and upright lines sit on whole screen pixels, so they stay sharp.
      const snap = (v: number, ratio: number) => (Math.round(v * ratio) + 0.5) / ratio;
      const trace = (pts: readonly Xy[]) => {
        const two = pts.length === 2;
        const level = two && pts[0]![1] === pts[1]![1], upright = two && pts[0]![0] === pts[1]![0];
        c.beginPath();
        pts.forEach(([x, y], i) => {
          const px = upright ? snap(x, hr) : x, py = level ? snap(y, vr) : y;
          if (i) c.lineTo(px, py); else c.moveTo(px, py);
        });
      };
      for (const d of all) {
        const own = d.color ?? palette.accent;
        const colour = (p: Prim) => (p.tone === "up" ? palette.up : p.tone === "down" ? palette.down : own);
        const round = d.kind === "brush" || d.kind === "highlighter";
        c.lineJoin = "round"; c.lineCap = round ? "round" : "butt";
        for (const p of shapeOf(d, ctx)) {
          if (p.t === "line") {
            const w = p.width ?? d.width ?? 1.5;
            c.strokeStyle = rgba(colour(p), p.alpha ?? 1); c.lineWidth = w;
            c.setLineDash(p.dash || d.dash === "dashed" ? [6, 4 + w] : d.dash === "dotted" ? [w, w * 2 + 1] : []);
            trace(p.pts); c.stroke(); c.setLineDash([]);
          } else if (p.t === "area") {
            c.fillStyle = rgba(colour(p), p.alpha); trace(p.pts); c.closePath(); c.fill();
          } else if (p.t === "dot") {
            c.fillStyle = colour(p); c.beginPath(); c.arc(p.at[0], p.at[1], 2.5, 0, Math.PI * 2); c.fill();
          } else {
            const r = textBox(p);
            if (p.boxed) {
              c.fillStyle = rgba(palette.surface, 0.92); c.fillRect(r.x, r.y, r.w, r.h);
              if (d.kind === "note") { c.strokeStyle = colour(p); c.lineWidth = 1; c.strokeRect(r.x, r.y, r.w, r.h); }
            }
            c.font = `${p.size}px ${fonts.mono}`; c.textBaseline = "top";
            c.fillStyle = rgba(colour(p), p.faint ? 0.5 : 1);
            p.lines.forEach((l, i) => c.fillText(l, r.x + 4, r.y + 3 + i * p.size * LINE_HEIGHT));
          }
        }
        if (d.id !== this.selected) continue;
        for (const g of gripsOf(d, ctx)) {
          c.fillStyle = palette.surface; c.strokeStyle = d.locked ? palette.muted : own; c.lineWidth = 1.5;
          c.beginPath(); c.arc(g[0], g[1], 5, 0, Math.PI * 2); c.fill(); c.stroke();
        }
      }
      for (const al of this.alarms) {
        const y = this.series!.priceToCoordinate(al.price);
        if (y === null) continue;
        c.strokeStyle = palette.orange; c.lineWidth = 1.5; c.setLineDash([6, 4]);
        trace([[0, y], [mediaSize.width, y]]); c.stroke(); c.setLineDash([]);
        // A small bell mark at the left edge.
        c.fillStyle = palette.orange;
        c.beginPath(); c.arc(8, y, 4, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    });
  }
}
