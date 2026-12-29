/**
 * The floating drawing bar (D-121): one bar for every chart of the Chart tab. Where it sits, whether it lies
 * horizontally or stands vertically, whether it is folded, and which tools it shows. Stored in this browser only.
 */
import { TOOLS, type Tool } from "./drawTools";

export const DRAWBAR_KEY = "chart.drawbar.v1";

export interface DrawBarPrefs {
  /** Top-left corner in pixels from the window's top-left corner; null = the default place. */
  x: number | null;
  y: number | null;
  horizontal: boolean;
  collapsed: boolean;
  /** Tools shown on the bar, in the order of TOOLS. The cursor is always shown. */
  shown: Tool[];
  /** Version of this entry: entries from before D-122 get the new everyday tools added once. */
  v: 2;
}

const ALL: Tool[] = TOOLS.map((t) => t.id);
export const DEFAULT_DRAWBAR: DrawBarPrefs = { x: null, y: null, horizontal: false, collapsed: false, v: 2,
  shown: ALL.filter((t) => ["none", "trend", "arrow", "hline", "ray", "vline", "fib", "box", "brush", "text", "measure", "long", "alarm", "erase"].includes(t)) };
/** Everyday tools that did not exist before D-122. */
const ADDED: Tool[] = ["arrow", "brush", "text", "long"];

/** Whether the bar is out. It is opened from the function bar (DRAW) and starts closed on every load (D-193). */
let out = false;
const watchers = new Set<() => void>();
export const drawBarShown = (): boolean => out;
export function showDrawBar(open: boolean): void { if (out !== open) { out = open; watchers.forEach((w) => w()); } }
export function subscribeDrawBar(watch: () => void): () => void { watchers.add(watch); return () => { watchers.delete(watch); }; }

/** Accepts only known values; anything else falls back to the default (an old or edited entry cannot break the page). */
export function cleanDrawBar(raw: unknown): DrawBarPrefs {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof DrawBarPrefs, unknown>>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null);
  const saved = Array.isArray(r.shown) ? r.shown.filter((t): t is Tool => ALL.includes(t as Tool)) : DEFAULT_DRAWBAR.shown;
  const list = r.v === 2 ? saved : [...saved, ...ADDED];
  return {
    x: num(r.x), y: num(r.y),
    horizontal: r.horizontal === true,
    collapsed: r.collapsed === true,
    v: 2,
    shown: ALL.filter((t) => t === "none" || list.includes(t)),
  };
}

export function loadDrawBar(): DrawBarPrefs {
  try { return cleanDrawBar(JSON.parse(localStorage.getItem(DRAWBAR_KEY) ?? "null")); } catch { return { ...DEFAULT_DRAWBAR }; }
}

export function saveDrawBar(p: DrawBarPrefs): void {
  try { localStorage.setItem(DRAWBAR_KEY, JSON.stringify(p)); } catch { /* kept until the page closes */ }
}

/** Shows or hides one tool. The cursor cannot be hidden: it is how drawing stops. */
export function toggleTool(p: DrawBarPrefs, tool: Tool): DrawBarPrefs {
  if (tool === "none") return p;
  const on = p.shown.includes(tool);
  return { ...p, shown: ALL.filter((t) => (t === tool ? !on : p.shown.includes(t))) };
}

/** Where a panel of size w x h opens next to the bar: beside it (or below a flat bar) where there is room, always inside the window. */
export function panelPosition(bar: { left: number; top: number; right: number; bottom: number }, w: number, h: number, winW: number, winH: number,
  below: boolean, gap = 6): { left: number; top: number } {
  const inX = (x: number) => Math.max(8, Math.min(x, winW - w - 8)), inY = (y: number) => Math.max(8, Math.min(y, winH - h - 8));
  if (below) return { left: inX(bar.left), top: bar.bottom + gap + h <= winH - 8 ? bar.bottom + gap : inY(bar.top - gap - h) };
  return { left: bar.right + gap + w <= winW - 8 ? bar.right + gap : inX(bar.left - gap - w), top: inY(bar.top) };
}

/** Pixels of the bar that are not tools: handle, separators, undo, clear, customise, borders. */
const BAR_REST = 192, BAR_STEP = 34, MIN_LINE = 4;
/**
 * Where an open bar with `n` tools sits, and how many tools fit in one line. Tools that do not fit continue in a
 * second line, so undo, clear and customise are always inside the window (D-122).
 */
export function barLayout(x: number, y: number, n: number, horizontal: boolean, winW: number, winH: number): { x: number; y: number; line: number } {
  const win = horizontal ? winW : winH, longest = Math.max(MIN_LINE, Math.floor((win - BAR_REST) / BAR_STEP));
  // A flat bar moves back until it fits; an upright one stays where it was put and folds into more columns.
  const want = horizontal ? Math.min(n, longest) : Math.min(n, MIN_LINE);
  const inside = (v: number, size: number, room: number) => Math.max(0, Math.min(v, room - size));
  const start = inside(horizontal ? x : y, BAR_REST + want * BAR_STEP, win);
  const line = Math.max(1, Math.min(n, Math.max(MIN_LINE, Math.floor((win - start - BAR_REST) / BAR_STEP))));
  const across = 8 + Math.ceil(n / line) * BAR_STEP;
  return horizontal ? { x: start, y: inside(y, across, winH), line } : { x: inside(x, across, winW), y: start, line };
}

export interface Rect { left: number; top: number; right: number; bottom: number }
/** Where the options (w x h) of a drawing open: above, below, right or left of it, so they never cover its grips; a drawing that fills the chart gets them in the top right corner. */
export function optionsPosition(d: Rect, w: number, h: number, area: Rect, gap = 24): { left: number; top: number } {
  const x = Math.max(area.left, Math.min((d.left + d.right - w) / 2, area.right - w));
  const y = Math.max(area.top, Math.min((d.top + d.bottom - h) / 2, area.bottom - h));
  if (d.top - gap - h >= area.top) return { left: x, top: d.top - gap - h };
  if (d.bottom + gap + h <= area.bottom) return { left: x, top: d.bottom + gap };
  if (d.right + gap + w <= area.right) return { left: d.right + gap, top: y };
  if (d.left - gap - w >= area.left) return { left: d.left - gap - w, top: y };
  return { left: Math.max(area.left, area.right - w), top: area.top };
}

/** Keeps the bar inside the window (at least `keep` pixels of it stay visible after the window shrinks). */
export function clampPosition(x: number, y: number, w: number, winW: number, winH: number, keep = 40): { x: number; y: number } {
  return {
    x: Math.min(Math.max(x, keep - w), winW - keep),
    y: Math.min(Math.max(y, 0), winH - keep),
  };
}
