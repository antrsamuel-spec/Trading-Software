/**
 * The floating drawing bar (D-121): one bar for every chart of the Chart tab. Where it sits, whether it lies
 * horizontally or stands vertically, whether it is folded, and which tools it shows. Stored in this browser only.
 */
import { TOOLS, type Tool } from "./drawings";

export const DRAWBAR_KEY = "chart.drawbar.v1";

export interface DrawBarPrefs {
  /** Top-left corner in pixels from the window's top-left corner; null = the default place. */
  x: number | null;
  y: number | null;
  horizontal: boolean;
  collapsed: boolean;
  /** Tools shown on the bar, in the order of TOOLS. The cursor is always shown. */
  shown: Tool[];
}

const ALL: Tool[] = TOOLS.map((t) => t.id);
export const DEFAULT_DRAWBAR: DrawBarPrefs = { x: null, y: null, horizontal: false, collapsed: false, shown: ALL };

/** Accepts only known values; anything else falls back to the default (an old or edited entry cannot break the page). */
export function cleanDrawBar(raw: unknown): DrawBarPrefs {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof DrawBarPrefs, unknown>>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null);
  const list = Array.isArray(r.shown) ? r.shown.filter((t): t is Tool => ALL.includes(t as Tool)) : ALL;
  return {
    x: num(r.x), y: num(r.y),
    horizontal: r.horizontal === true,
    collapsed: r.collapsed === true,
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

/** Keeps the bar inside the window (at least `keep` pixels of it stay visible after the window shrinks). */
export function clampPosition(x: number, y: number, w: number, winW: number, winH: number, keep = 40): { x: number; y: number } {
  return {
    x: Math.min(Math.max(x, keep - w), winW - keep),
    y: Math.min(Math.max(y, 0), winH - keep),
  };
}
