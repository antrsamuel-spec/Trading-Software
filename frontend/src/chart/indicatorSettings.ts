/**
 * The boxes of each indicator (D-170), made from its parameters and what it draws: how it is calculated, its shape,
 * one box for every line, the histogram and the levels. Changed drawing is kept in the indicator's `style`.
 */
import { LEVEL_LINES } from "./keyLevels";
import { rgba, type Palette, type TokenKey } from "../theme";
import { DEF, INDICATORS, TRADE_PANES, type IndicatorConfig, type IndicatorKind, type ParamDef } from "./indicators";
import { beyond, LINE_STYLES, makeModel, STYLE_NUMBER, type Field, type Look, type Section, type Value } from "./look";

const LINES: Partial<Record<IndicatorKind, string[]>> = { sma: [""], ema: [""], bb: ["Upper", "Middle", "Lower"], vwap: ["VWAP", "Upper band", "Lower band"], levels: LEVEL_LINES,
  volume: ["Average"], rsi: [""], macd: ["MACD", "Signal"], atr: [""], stoch: ["%K", "%D"], cumdelta: [""], spotdelta: ["Perp", "Spot"], vp: ["Developing POC"] };
const HISTOGRAM: Partial<Record<IndicatorKind, number>> = { volume: 45, macd: 45, delta: 70, liq: 80 };
const LEVELS: IndicatorKind[] = ["rsi", "macd", "stoch"];
export const INDICATORS_WITH_BOXES: IndicatorKind[] = [...INDICATORS, ...TRADE_PANES].map((d) => d.kind);

const field = (p: ParamDef): Field => (p.choices
  ? { key: `p.${p.key}`, label: p.label, type: "select", def: String(p.value), options: p.choices.map((name, v) => [String(v), name]) }
  : { key: `p.${p.key}`, label: p.label, type: "number", def: p.value, min: p.min, max: p.max, step: p.step ?? 1 });

function sectionsOf(kind: IndicatorKind, lines: readonly string[]): Section[] {
  const params = DEF[kind].params, isLevel = (p: ParamDef) => p.key === "upper" || p.key === "lower";
  const colour = (key: string, label: string): Field => ({ key, label, type: "color", def: "" });
  const stroke = (k: string, style: string): Field[] => [colour(`${k}.color`, "Colour"), { key: `${k}.width`, label: "Thickness", type: "number", def: 1, min: 1, max: 4 },
    { key: `${k}.style`, label: "Line", type: "select", def: style, options: [["auto", "As usual"], ...LINE_STYLES] }];
  const out: Section[] = [
    { id: "calc", title: "Calculation", fields: params.filter((p) => !p.looks).map(field) },
    { id: "shape", title: "Shape and place", fields: params.filter((p) => p.looks && !isLevel(p)).map(field) },
    ...lines.map((name, i): Section => ({ id: `line${i}`, title: name ? `Line: ${name}` : "Line", fields: [{ key: `s.l${i}.show`, label: "Show", type: "toggle", def: true },
      ...stroke(`s.l${i}`, "auto"), { key: `s.l${i}.opacity`, label: "Strength %", type: "number", def: 100, min: 5, max: 100, step: 5 }] })),
  ];
  const strength = HISTOGRAM[kind];
  if (strength !== undefined) out.push({ id: "histogram", title: "Histogram", fields: [colour("s.h.up", "Rising"), colour("s.h.down", "Falling"),
    { key: "s.h.opacity", label: "Strength %", type: "number", def: strength, min: 5, max: 100, step: 5 }] });
  if (LEVELS.includes(kind)) out.push({ id: "levels", title: "Levels", fields: [...params.filter(isLevel).map(field),
    { key: "s.lv.show", label: "Show", type: "toggle", def: true }, ...stroke("s.lv", "dotted")] });
  return out.filter((s) => s.fields.length);
}

/** Every line an indicator can have, also those it does not draw at present: their settings are kept. */
const everything = (kind: IndicatorKind) => makeModel(sectionsOf(kind, LINES[kind] ?? []));
export const cleanIndicatorStyle = (kind: IndicatorKind, raw: unknown): Look =>
  Object.fromEntries(Object.entries(everything(kind).clean(raw)).filter(([key]) => key.startsWith("s.")));

/** How many lines it draws as it is set up now. */
export function lineCount(c: IndicatorConfig): number {
  if (c.kind === "vp") return (c.params.developing ?? 0) > 0 ? 1 : 0;
  if (c.kind === "volume") return (c.params.ma ?? 0) > 0 ? 1 : 0;
  if (c.kind === "vwap") return (c.params.bands ?? 0) > 0 ? 3 : 1;
  return LINES[c.kind]?.length ?? 0;
}

/** The boxes of one indicator on one chart, and what they show. */
export function indicatorBox(c: IndicatorConfig): { model: ReturnType<typeof makeModel>; values: Look } {
  const model = makeModel(sectionsOf(c.kind, (LINES[c.kind] ?? []).slice(0, lineCount(c))));
  const values: Look = { ...c.style };
  for (const p of DEF[c.kind].params) { const v = c.params[p.key]; if (v !== undefined && v !== p.value) values[`p.${p.key}`] = p.choices ? String(v) : v; }
  return { model, values };
}

/** The indicator with the values of its boxes put back. */
export function withValues(c: IndicatorConfig, values: Record<string, Value>): IndicatorConfig {
  const params = Object.fromEntries(DEF[c.kind].params.map((p) => {
    const v = Number(values[`p.${p.key}`] ?? p.value);
    return [p.key, Number.isFinite(v) ? Math.min(beyond(p), Math.max(p.min, v)) : p.value];
  }));
  const style = cleanIndicatorStyle(c.kind, values);
  return { id: c.id, kind: c.kind, params, ...(Object.keys(style).length ? { style } : {}) };
}

const get = (c: IndicatorConfig, key: string) => c.style?.[key];
const faded = (colour: string, strength: number) => (strength >= 100 ? colour : rgba(colour, strength / 100));

export function drawnStyle(c: IndicatorConfig, line: number, colour: string, dashed: boolean) {
  const k = `s.l${line}`, chosen = get(c, `${k}.style`) as string | undefined;
  return { color: faded((get(c, `${k}.color`) as string) || colour, (get(c, `${k}.opacity`) as number) ?? 100),
    lineWidth: ((get(c, `${k}.width`) as number) ?? 1) as 1 | 2 | 3 | 4, lineStyle: chosen ? STYLE_NUMBER[chosen]! : dashed ? STYLE_NUMBER.dashed! : STYLE_NUMBER.solid!,
    visible: get(c, `${k}.show`) !== false };
}

export function barColour(c: IndicatorConfig, up: boolean, palette: Palette): string {
  return faded((get(c, up ? "s.h.up" : "s.h.down") as string) || (up ? palette.up : palette.down), (get(c, "s.h.opacity") as number) ?? HISTOGRAM[c.kind] ?? 45);
}

export function levelStyle(c: IndicatorConfig, colour: string) {
  const chosen = get(c, "s.lv.style") as string | undefined;
  return { color: (get(c, "s.lv.color") as string) || colour, lineWidth: ((get(c, "s.lv.width") as number) ?? 1) as 1 | 2 | 3 | 4,
    lineStyle: chosen && chosen !== "auto" ? STYLE_NUMBER[chosen]! : STYLE_NUMBER.dotted!, lineVisible: get(c, "s.lv.show") !== false };
}

/** Where the colour picker starts for a setting that follows the theme. */
export function indicatorColor(c: IndicatorConfig, key: string, palette: Palette, lineToken: TokenKey): string {
  if (key === "s.h.up") return palette.up;
  if (key === "s.h.down") return palette.down;
  if (key === "s.lv.color") return palette.faint;
  return palette[c.kind === "vwap" || /\.l1\./.test(key) ? "orange" : lineToken];
}
