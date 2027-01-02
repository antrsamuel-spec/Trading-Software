/** The footprint's boxes (D-171): which cells are drawn, what is written in them, what counts as an imbalance and how they are coloured. */
import type { Palette } from "../theme";
import { LOOK, makeModel, type Field, type Look, type Section } from "./look";

const color = (key: string, label: string): Field => ({ key, label, type: "color", def: "" });
const toggle = (key: string, label: string, def = true, help?: string): Field => ({ key, label, type: "toggle", def, ...(help ? { help } : {}) });
const number = (key: string, label: string, def: number, min: number, max: number, step = 1, help?: string): Field => ({ key, label, type: "number", def, min, max, step, ...(help ? { help } : {}) });
const select = (key: string, label: string, def: string, options: [string, string][], help?: string): Field => ({ key, label, type: "select", def, options, ...(help ? { help } : {}) });

const COLUMNS: [string, string][] = [["off", "None"], ["delta", "Delta"], ["total", "Total volume"], ["bid", "Sold"], ["ask", "Bought"]];

export const FOOTPRINT: Section = { id: "foot", title: "Footprint", fields: [], sections: [
  { id: "foot.cells", title: "When cells appear", fields: [
    number("foot.fromPx", "Cells from, points wide", 14, 8, 60, 1, "Narrower than this, a candle stays an ordinary candle"),
    number("foot.textFromPx", "Numbers from, points wide", 24, 12, 120),
    number("foot.rowPx", "Smallest row height", 10, 6, 40, 1, "Price rows are added together until one is this tall")] },
  { id: "foot.numbers", title: "Numbers", fields: [
    select("foot.content", "Written", "auto", [["auto", "Sold × bought, delta when narrow"], ["both", "Sold × bought"], ["delta", "Delta"], ["total", "Total volume"], ["off", "Nothing"]]),
    select("foot.format", "Length", "auto", [["auto", "Shorten when narrow"], ["full", "Always full"], ["short", "Always short"]]),
    number("foot.minShare", "Hide rows under %", 0, 0, 50, 1, "Rows with less than this share of the busiest row carry no number"),
    number("foot.fontMin", "Smallest size", 6.5, 5, 12, 0.5), number("foot.fontMax", "Largest size", 11, 7, 18, 0.5),
    toggle("foot.times", "× between the two"), toggle("foot.round", "Rounded", true, "Off: every number in full, such as 12,345 instead of 12k"), color("foot.textColor", "Colour")] },
  { id: "foot.imbalance", title: "Imbalances", fields: [
    toggle("foot.imb", "Mark them", true, "Bought against sold one row lower, and the reverse"),
    number("foot.imbRatio", "At least × times", 3, 1.5, 10, 0.5),
    number("foot.imbMin", "Ignore rows under %", 0, 0, 50, 1, "Share of the busiest row a volume needs to count"),
    select("foot.imbStack", "Stacked: rows in a row", "off", [["off", "Not marked"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]], "A bar beside neighbouring rows imbalanced the same way"),
    toggle("foot.imbBold", "Bold number"), toggle("foot.imbFill", "Fill behind the number", false), color("foot.imbBuy", "Buyers"), color("foot.imbSell", "Sellers")] },
  { id: "foot.poc", title: "Busiest price of a candle", fields: [toggle("foot.pocShow", "Frame it"), color("foot.pocColor", "Colour"), number("foot.pocWidth", "Thickness", 1.5, 0.5, 4, 0.5)] },
  { id: "foot.colors", title: "Cell colours", fields: [
    select("foot.colorBy", "Coloured by", "delta", [["delta", "Who was aggressive"], ["volume", "Volume only"], ["none", "No colour"]]),
    color("foot.up", "Buyers"), color("foot.down", "Sellers"), color("foot.neutral", "Balanced or volume"),
    number("foot.strength", "Strength %", 100, 20, 300, 10), number("foot.balanced", "Balanced below %", 5, 0, 50, 1, "Delta below this share of a row's volume counts as balanced")] },
  { id: "foot.shapes", title: "Cell shape", fields: [
    select("foot.shape", "Cells", "box", [["box", "Boxes"], ["histogram", "Bars by volume"], ["facing", "Sold left, bought right"]]),
    select("foot.scale", "Bars measured against", "screen", [["screen", "The busiest row on screen"], ["candle", "The busiest row of the candle"]])] },
  { id: "foot.profiles", title: "Profile beside each candle", fields: [
    select("foot.profile", "Where", "off", [["off", "Not shown"], ["left", "Left of the cells"], ["right", "Right of the cells"]]),
    { key: "foot.profileShare", label: "Width, % of the candle", type: "number", def: 30, min: 10, max: 200, step: 5, over: 2000, help: "Past 60 the bars reach over the neighbouring candle; type a number for more than the slider holds" },
    select("foot.profileNumbers", "Numbers beside the bars", "off", [["off", "Not shown"], ["left", "Left of the profile"], ["right", "Right of the profile"]]),
    select("foot.profileShows", "Shows", "total", [["total", "Total volume"], ["delta", "Delta"]]),
    color("foot.profileColor", "Colour")] },
  { id: "foot.area", title: "Value area of a candle", fields: [
    toggle("foot.va", "Show", false, "The rows around the busiest one that hold most of the candle's volume"),
    number("foot.vaShare", "Share of volume %", 70, 30, 95, 5),
    select("foot.vaStyle", "Shown as", "lines", [["lines", "Lines above and below"], ["dim", "Dim the rows outside"], ["both", "Both"]]),
    color("foot.vaColor", "Colour")] },
  { id: "foot.columns", title: "Columns beside the cells", fields: [
    select("foot.col2", "Second column", "off", COLUMNS), select("foot.col3", "Third column", "off", COLUMNS)] },
  { id: "foot.singles", title: "Single prints", fields: [
    toggle("foot.single", "Mark them", false, "Price rows only one candle of the day (UTC) has traded at, counted over the candles whose trades are loaded"),
    color("foot.singleColor", "Colour")] },
  { id: "foot.clusters", title: "Volume clusters", fields: [
    toggle("foot.cluster", "Frame them", false, "Neighbouring rows of a candle that each hold several times its average row"),
    number("foot.clusterTimes", "At least × the average row", 2, 1.2, 10, 0.2), number("foot.clusterRows", "Rows in a row", 2, 1, 6), color("foot.clusterColor", "Colour")] },
  { id: "foot.candle", title: "Small candle beside the cells", fields: [toggle("foot.candleShow", "Show"), number("foot.candleWidth", "Widest, points", 5, 2, 14)] },
] };

export const footprintModel = makeModel([FOOTPRINT]);
/** A footprint chart's boxes: its own and everything every chart has. */
// The grid stands in the footprint's own box too: a right click on a footprint opens that box, not the list of everything.
export const footprintChartModel = makeModel([{ ...FOOTPRINT, sections: [...(FOOTPRINT.sections ?? []), ...LOOK.filter((s) => s.id === "grid")] }, ...LOOK]);

/** Splits what the boxes of a footprint chart hold into the chart's look and the footprint's. */
export function splitLook(all: Look): { look: Look; foot: Look } {
  const look: Look = {}, foot: Look = {};
  for (const [k, v] of Object.entries(all)) (k.startsWith("foot.") ? foot : look)[k] = v;
  return { look, foot };
}

export function footColor(key: string, p: Palette): string {
  if (key === "foot.up" || key === "foot.imbBuy") return p.up;
  if (key === "foot.down" || key === "foot.imbSell") return p.down;
  if (key === "foot.neutral") return p.neutral;
  if (key === "foot.profileColor") return p.neutral;
  if (key === "foot.singleColor") return p.text;
  if (key === "foot.clusterColor") return p.orange;
  return key === "foot.pocColor" || key === "foot.vaColor" ? p.accent : p.text;
}
