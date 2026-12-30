/** The live heatmap's boxes (D-171): what counts as bright, the colours, the quotes, the trades, the book and the opening view. */
import { heatRamp, palette as theme, type Palette } from "../theme";
import { makeModel, type Field, type Look, type Section } from "./look";

const color = (key: string, label: string): Field => ({ key, label, type: "color", def: "" });
const toggle = (key: string, label: string, def = true, help?: string): Field => ({ key, label, type: "toggle", def, ...(help ? { help } : {}) });
const number = (key: string, label: string, def: number, min: number, max: number, step = 1, help?: string): Field => ({ key, label, type: "number", def, min, max, step, ...(help ? { help } : {}) });
const select = (key: string, label: string, def: string, options: [string, string][], help?: string): Field => ({ key, label, type: "select", def, options, ...(help ? { help } : {}) });

const DOLLARS: [string, string][] = [["0", "Everything"], ["1000", "$1K"], ["10000", "$10K"], ["50000", "$50K"], ["100000", "$100K"], ["250000", "$250K"], ["500000", "$500K"], ["1000000", "$1M"], ["5000000", "$5M"]];

export const HEAT: Section[] = [
  { id: "heat.scale", title: "What shows as bright", fields: [
    number("heat.clip", "Full colour at percentile", 99, 80, 100, 0.5, "Cells at or above this share of all cells get the brightest colour"),
    number("heat.curve", "Curve", 0.8, 0.3, 2, 0.05, "Below 1 lifts thin liquidity, above 1 leaves only the walls"),
    select("heat.minUsd", "Show from", "0", DOLLARS, "Cells with less resting money stay empty"),
    number("heat.beyond", "Beyond 1,000 levels %", 47, 0, 100, 1, "Strength where only changed orders are known")] },
  { id: "heat.colors", title: "Colours", fields: [
    select("heat.ramp", "Colour ramp", "theme", [["theme", "As the theme"], ["blue", "Blue"], ["fire", "Fire"], ["green", "Green"], ["grey", "Grey"]]),
    color("heat.background", "Background")] },
  { id: "heat.quotes", title: "Best bid and ask", fields: [toggle("heat.quotesShow", "Show"), color("heat.bid", "Bid"), color("heat.ask", "Ask"), number("heat.quoteWidth", "Thickness", 1.5, 0.5, 4, 0.5)] },
  { id: "heat.tradesBox", title: "Trade circles", fields: [
    select("heat.tradeMin", "Smallest shown", "0", DOLLARS),
    select("heat.tradeStyle", "Drawn as", "pie", [["pie", "Bought and sold shares"], ["net", "One colour: who was more"]]),
    number("heat.tradeSize", "Size %", 100, 30, 300, 10), number("heat.tradeOpacity", "Strength %", 80, 10, 100, 5),
    number("heat.tradeGroup", "Join within points", 8, 4, 40, 1, "Trades this close in time become one circle"),
    toggle("heat.tradeRing", "Outline"), color("heat.buy", "Bought"), color("heat.sell", "Sold")] },
  { id: "heat.book", title: "Order book now, on the right", fields: [toggle("heat.bookShow", "Show"), number("heat.bookWidth", "Width", 76, 40, 240, 2),
    number("heat.bookOpacity", "Strength %", 70, 10, 100, 5), toggle("heat.bookLabel", "Label")] },
  { id: "heat.watermark", title: "Name in the background", fields: [toggle("heat.mark", "Show"), { key: "heat.markText", label: "Text", type: "text", def: "OBRIUM", max: 24 },
    color("heat.markColor", "Colour"), number("heat.markOpacity", "Strength %", 7, 1, 100), number("heat.markSize", "Size", 84, 12, 240, 2)] },
  { id: "heat.axes", title: "Scales and crosshair", fields: [number("heat.text", "Text size", 12, 8, 18), color("heat.textColor", "Axis text"), toggle("heat.crosshair", "Crosshair")] },
  { id: "heat.view", title: "View and following", fields: [
    number("heat.range", "Opens showing ± %", 0.3, 0.05, 3, 0.05, "Price range around the market price; double-click the heatmap to apply"),
    number("heat.msPerPx", "Opens at ms per point", 250, 25, 2000, 25),
    number("heat.recentre", "Re-centre beyond %", 30, 5, 45, 1, "How far from the middle the price may run before the view follows"),
    toggle("heat.glide", "Glide there")] },
];

export const heatModel = makeModel(HEAT);

const RAMPS: Record<string, string[]> = {
  blue: ["#0b1b3a", "#12356e", "#1d5fb8", "#3f94e0", "#7cc4f4", "#c4e8ff", "#ffffff"],
  fire: ["#1c0a05", "#4a1206", "#8f2408", "#d2470b", "#f2851a", "#ffd04a", "#fff8dc"],
  green: ["#04170c", "#0a3a1d", "#11662f", "#1f9b47", "#5cc96a", "#b4eda0", "#f4ffe8"],
  grey: ["#151515", "#2e2e2e", "#4d4d4d", "#757575", "#a3a3a3", "#d6d6d6", "#ffffff"],
};

/** The colours from little to much resting money; the first is the background. */
export function ramp(look: Look, p: Palette = theme): string[] {
  const base = RAMPS[heatModel.value(look, "heat.ramp") as string] ?? heatRamp(p), bg = heatModel.value(look, "heat.background") as string;
  return bg ? [bg, ...base.slice(1)] : base;
}

export function heatThemeColor(key: string, p: Palette): string {
  if (key === "heat.bid" || key === "heat.buy") return p.up;
  if (key === "heat.ask" || key === "heat.sell") return p.down;
  if (key === "heat.background") return p.surface;
  return key === "heat.textColor" ? p.muted : p.text;
}
