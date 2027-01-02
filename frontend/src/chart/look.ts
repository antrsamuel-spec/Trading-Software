/**
 * Everything that can be changed about how a chart looks (D-168). Each setting is declared once here; the boxes that
 * change it (components/LookBoxes.tsx) and the chart options are both made from this list, so a new setting is one line.
 * Only what differs from the default is stored, so an empty colour means "as the theme says".
 */
import { rgba, type Palette } from "../theme";

export type Value = string | number | boolean;
export type Look = Record<string, Value>;

interface Base { key: string; label: string; help?: string }
export type Field =
  | (Base & { type: "color"; def: "" })
  | (Base & { type: "toggle"; def: boolean })
  | (Base & { type: "number"; def: number; min: number; max: number; step?: number; /** How far a typed number may go; see beyond(). */ over?: number })
  | (Base & { type: "select"; def: string; options: [string, string][] })
  | (Base & { type: "text"; def: string; max: number });

export interface Section { id: string; title: string; fields: Field[]; sections?: Section[] }

const color = (key: string, label: string): Field => ({ key, label, type: "color", def: "" });
const toggle = (key: string, label: string, def = true, help?: string): Field => ({ key, label, type: "toggle", def, ...(help ? { help } : {}) });
const number = (key: string, label: string, def: number, min: number, max: number, step = 1): Field => ({ key, label, type: "number", def, min, max, step });
const select = (key: string, label: string, def: string, options: [string, string][]): Field => ({ key, label, type: "select", def, options });

/** How far a number may go when it is typed instead of slid (D-193): well past the slider's end, except where a larger
 * number would mean nothing (a share of 100, an hour of the day, on or off). */
export const beyond = (f: { label: string; max: number; over?: number | undefined }): number =>
  f.over ?? (f.max <= 1 || /\bhour\b/i.test(f.label) ? f.max : f.label.includes("%") ? Math.max(f.max, 100) : f.max * 5);

export const LINE_STYLES: [string, string][] = [["solid", "Solid"], ["dashed", "Dashed"], ["dotted", "Dotted"], ["long", "Long dashes"], ["sparse", "Sparse dots"]];
const line = (key: string, style: string, width = 1): Field[] => [color(`${key}Color`, "Colour"), number(`${key}Opacity`, "Strength %", 100, 0, 100, 5),
  number(`${key}Width`, "Thickness", width, 1, 4), select(`${key}Style`, "Line", style, LINE_STYLES)];

export const LOOK: Section[] = [
  { id: "watermark", title: "Name in the background", fields: [toggle("watermark.show", "Show"), { key: "watermark.text", label: "Text", type: "text", def: "OBRIUM", max: 24 },
    color("watermark.color", "Colour"), number("watermark.opacity", "Strength %", 7, 1, 100), number("watermark.size", "Size", 84, 12, 240, 2),
    select("watermark.across", "Across", "center", [["left", "Left"], ["center", "Middle"], ["right", "Right"]]),
    select("watermark.down", "Height", "center", [["top", "Top"], ["center", "Middle"], ["bottom", "Bottom"]])] },
  { id: "candles", title: "Candles", fields: [], sections: [
    { id: "candles.bodyBox", title: "Body", fields: [toggle("candles.body", "Filled"), color("candles.upBody", "Rising"), color("candles.downBody", "Falling")] },
    { id: "candles.borderBox", title: "Border", fields: [toggle("candles.border", "Show"), color("candles.upBorder", "Rising"), color("candles.downBorder", "Falling")] },
    { id: "candles.wickBox", title: "Wick", fields: [toggle("candles.wick", "Show"), color("candles.upWick", "Rising"), color("candles.downWick", "Falling")] },
    { id: "candles.spacingBox", title: "Width and spacing", fields: [number("candles.spacing", "Points per candle", 6, 1, 60)] },
  ] },
  { id: "background", title: "Background and text", fields: [color("background.color", "Background"), color("background.text", "Axis text"),
    number("background.fontSize", "Text size", 12, 8, 18), color("background.separator", "Lines between panes")] },
  { id: "grid", title: "Grid", fields: [], sections: [
    { id: "grid.vertBox", title: "Vertical lines", fields: [toggle("grid.vert", "Show"), ...line("grid.vert", "solid"),
      { key: "grid.vertEvery", label: "A line every so many candles (0: as the scale)", type: "number", def: 0, min: 0, max: 200, step: 1, over: 100_000 }] },
    { id: "grid.horzBox", title: "Horizontal lines", fields: [toggle("grid.horz", "Show"), ...line("grid.horz", "solid"),
      { key: "grid.horzEvery", label: "A line every so much price (0: as the scale)", type: "number", def: 0, min: 0, max: 1000, step: 1, over: 1e9 }] },
  ] },
  { id: "crosshair", title: "Crosshair", fields: [], sections: [
    { id: "crosshair.vertBox", title: "Vertical line", fields: [toggle("crosshair.vert", "Show"), toggle("crosshair.vertLabel", "Label on the axis"), ...line("crosshair.vert", "long")] },
    { id: "crosshair.horzBox", title: "Horizontal line", fields: [toggle("crosshair.horz", "Show"), toggle("crosshair.horzLabel", "Label on the axis"), ...line("crosshair.horz", "long")] },
    { id: "crosshair.labelBox", title: "Axis labels", fields: [color("crosshair.labelColor", "Background")] },
  ] },
  { id: "priceLine", title: "Line at the last price", fields: [toggle("priceLine.show", "Show the line"), toggle("priceLine.label", "Show the price on the axis"), ...line("priceLine.line", "dashed")] },
  { id: "book", title: "Order book behind the price", fields: [], sections: [
    { id: "book.cellsBox", title: "Recorded cells", fields: [toggle("book.cells", "Show"), color("book.color", "Colour"), number("book.strength", "Strength %", 100, 20, 220, 10),
      number("book.clip", "Full colour at percentile", 97, 70, 100)] },
    { id: "book.nowBox", title: "Book now, at the right edge", fields: [toggle("book.now", "Show"), number("book.width", "Width", 90, 30, 300, 10), number("book.opacity", "Strength %", 55, 10, 100, 5)] },
  ] },
  { id: "scales", title: "Price and time scales", fields: [], sections: [
    { id: "scales.roomBox", title: "Room around the candles", fields: [number("scales.marginTop", "Above %", 10, 0, 45), number("scales.marginBottom", "Below %", 8, 0, 45)] },
    { id: "scales.behaviourBox", title: "Behaviour", fields: [toggle("scales.invert", "Upside down", false, "Falling prices go up: a check on your own bias"),
      toggle("scales.follow", "Follow new candles", true), toggle("scales.keepZoom", "Keep the last candle in place when zooming", false)] },
    { id: "scales.borderBox", title: "Axis lines", fields: [toggle("scales.border", "Show"), color("scales.borderColor", "Colour")] },
  ] },
];

const walk = (list: Section[]): Section[] => list.flatMap((s) => [s, ...walk(s.sections ?? [])]);
export const lookFields = (list: Section[] = LOOK): Field[] => walk(list).flatMap((s) => s.fields);

/** A set of boxes and the rules of their values: only what differs from a default is kept, and only if it fits. */
export interface Model {
  sections: Section[];
  fields: Field[];
  find: (id: string) => Section | undefined;
  value: (values: Look, key: string) => Value;
  change: (values: Look, key: string, value: Value) => Look;
  clean: (raw: unknown) => Look;
}

export function makeModel(sections: Section[]): Model {
  // A part may stand in two boxes (the grid, also in the footprint's): its settings are still listed once.
  const byKey = new Map(lookFields(sections).map((f) => [f.key, f])), fields = [...byKey.values()];
  const clean = (raw: unknown): Look => {
    const out: Look = {};
    if (raw && typeof raw === "object") for (const [key, v] of Object.entries(raw)) {
      const f = byKey.get(key), got = f && fit(f, v);
      if (got !== undefined && got !== f!.def) out[key] = got;
    }
    return out;
  };
  return {
    sections, fields, clean,
    find: (id) => walk(sections).find((s) => s.id === id),
    value: (values, key) => values[key] ?? byKey.get(key)!.def,
    change: (values, key, value) => { const next = { ...values }; delete next[key]; return { ...next, ...clean({ [key]: value }) }; },
  };
}

/** A value that fits the field, or undefined. */
function fit(f: Field, v: unknown): Value | undefined {
  if (f.type === "color") return typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
  if (f.type === "toggle") return typeof v === "boolean" ? v : undefined;
  if (f.type === "number") return typeof v === "number" && Number.isFinite(v) ? Math.min(beyond(f), Math.max(f.min, v)) : undefined;
  if (f.type === "select") return f.options.some(([id]) => id === v) ? (v as string) : undefined;
  return typeof v === "string" && v ? v.slice(0, f.max) : undefined;
}

export const lookModel = makeModel(LOOK);
export const cleanLook = lookModel.clean, lookValue = lookModel.value, changeLook = lookModel.change;

const NONE = "rgba(0, 0, 0, 0)";
/** lightweight-charts' numbers for line styles. */
export const STYLE_NUMBER: Record<string, 0 | 1 | 2 | 3 | 4> = { solid: 0, dotted: 1, dashed: 2, long: 3, sparse: 4 };
const isLight = (hex: string): boolean => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 140; };

/** The chart options that follow from a look and the theme's colours. */
export function lookOptions(look: Look, p: Palette) {
  const v = (key: string) => lookValue(look, key);
  const on = (key: string) => v(key) as boolean, num = (key: string) => v(key) as number;
  const col = (key: string, theme: string): string => (v(key) as string) || theme;
  const drawn = (key: string, theme: string): string => { const c = col(`${key}Color`, theme), a = num(`${key}Opacity`) / 100; return a >= 1 ? c : rgba(c, a); };
  const stroke = (key: string, theme: string) => ({ color: drawn(key, theme), width: num(`${key}Width`) as 1 | 2 | 3 | 4, style: STYLE_NUMBER[v(`${key}Style`) as string]! });
  const background = col("background.color", p.surface);
  const up = col("candles.upBody", p.up), down = col("candles.downBody", p.down), body = on("candles.body");
  const vert = stroke("grid.vert", p.grid), horz = stroke("grid.horz", p.grid);
  // The chart library draws grid lines one pixel wide, where its scales put them. Anything else is drawn here (gridLayer.ts).
  const ownLine = (axis: "vert" | "horz") => num(`grid.${axis}Width`) > 1 || num(`grid.${axis}Every`) > 0;
  const drawnLine = (axis: "vert" | "horz", s: { color: string; width: number; style: number }) => ({ ...s, on: on(`grid.${axis}`) && ownLine(axis), every: num(`grid.${axis}Every`) });
  const label = col("crosshair.labelColor", p.raised);
  const cross = (axis: "vert" | "horz") => {
    const s = stroke(`crosshair.${axis}`, p.accent);
    // The theme's crosshair is faint; a chosen colour is used as strong as asked.
    if (!v(`crosshair.${axis}Color`) && num(`crosshair.${axis}Opacity`) === 100) s.color = rgba(p.accent, 0.35);
    return { ...s, visible: on(`crosshair.${axis}`), labelVisible: on(`crosshair.${axis}Label`), labelBackgroundColor: label };
  };
  const last = stroke("priceLine.line", "");
  return {
    watermark: { visible: on("watermark.show"), text: v("watermark.text") as string, size: num("watermark.size"),
      color: rgba(col("watermark.color", isLight(background) ? p.text : "#ffffff"), num("watermark.opacity") / 100),
      horzAlign: v("watermark.across") as "left" | "center" | "right", vertAlign: v("watermark.down") as "top" | "center" | "bottom" },
    candles: {
      upColor: body ? up : NONE, downColor: body ? down : NONE,
      borderVisible: on("candles.border"), borderUpColor: col("candles.upBorder", up), borderDownColor: col("candles.downBorder", down),
      wickVisible: on("candles.wick"), wickUpColor: col("candles.upWick", up), wickDownColor: col("candles.downWick", down),
      priceLineVisible: on("priceLine.show"), lastValueVisible: on("priceLine.label"), priceLineColor: last.color, priceLineWidth: last.width, priceLineStyle: last.style,
    },
    chart: {
      layout: { background: { color: background }, textColor: col("background.text", p.muted), fontSize: num("background.fontSize"), panes: { separatorColor: col("background.separator", p.borderStrong) } },
      grid: { vertLines: { visible: on("grid.vert") && !ownLine("vert"), color: vert.color, style: vert.style }, horzLines: { visible: on("grid.horz") && !ownLine("horz"), color: horz.color, style: horz.style } },
      crosshair: { vertLine: cross("vert"), horzLine: cross("horz") },
      timeScale: { borderVisible: on("scales.border"), borderColor: col("scales.borderColor", p.border), shiftVisibleRangeOnNewBar: on("scales.follow"), rightBarStaysOnScroll: on("scales.keepZoom") },
    },
    priceScale: { scaleMargins: { top: num("scales.marginTop") / 100, bottom: num("scales.marginBottom") / 100 }, invertScale: on("scales.invert"),
      borderVisible: on("scales.border"), borderColor: col("scales.borderColor", p.border) },
    spacing: num("candles.spacing"),
    grid: { vert: drawnLine("vert", vert), horz: drawnLine("horz", horz) },
  };
}

/** Which box a right click opens: the scales beside and below the plot, the candles on a candle, else the list of all. */
export function sectionAt(at: { x: number; y: number; width: number; height: number; priceScale: number; timeScale: number; onCandle: boolean }): string | null {
  if (at.x > at.width - at.priceScale || at.y > at.height - at.timeScale) return "scales";
  return at.onCandle ? "candles" : null;
}

/** The theme's colour behind a setting that has none of its own, for the colour picker to start from. */
export function themeColor(key: string, p: Palette): string {
  if (key === "watermark.color") return "#ffffff";
  if (key === "background.color") return p.surface;
  if (key === "background.text") return p.muted;
  if (key === "background.separator") return p.borderStrong;
  if (key === "scales.borderColor") return p.border;
  if (key === "crosshair.labelColor") return p.raised;
  if (key.startsWith("crosshair")) return p.accent;
  if (key.startsWith("grid")) return p.grid;
  return /\.down/.test(key) ? p.down : p.up;
}
