/** The catalogue of drawing tools (D-108, D-121, D-122): what each is called, how it is placed and what can be changed later. */

export type DrawKind =
  | "trend" | "tray" | "extended" | "arrow" | "hline" | "ray" | "vline" | "cross" | "channel"
  | "fib" | "fibext" | "pitchfork"
  | "box" | "ellipse" | "triangle" | "brush" | "highlighter"
  | "text" | "note" | "pricelabel" | "arrowup" | "arrowdown" | "flag"
  | "measure" | "pricerange" | "daterange" | "long" | "short" | "avwap" | "avwapbands" | "frvp";
export type Tool = "none" | DrawKind | "alarm" | "erase";

export type ToolGroup = "General" | "Lines" | "Fibonacci and pitchfork" | "Shapes and brushes" | "Text and marks" | "Measure and plan";
export const TOOL_GROUPS: ToolGroup[] = ["General", "Lines", "Fibonacci and pitchfork", "Shapes and brushes", "Text and marks", "Measure and plan"];

export interface ToolDef {
  id: Tool;
  name: string;
  group: ToolGroup;
  /** Keyboard key; "" = none. */
  key: string;
  /** How to place it. */
  how: string;
  /** Clicks to place it; 0 = press and draw. Only for drawings. */
  clicks?: 0 | 1 | 2 | 3;
  /** What the options of a selected drawing offer. */
  color?: boolean;
  line?: boolean;
  text?: boolean;
}

const line = { color: true, line: true } as const;
export const TOOLS: ToolDef[] = [
  { id: "none", name: "Cursor", group: "General", key: "Esc", how: "move the chart; click a drawing to change it" },
  { id: "trend", name: "Trend line", group: "Lines", key: "T", how: "click the start, then the end", clicks: 2, ...line },
  { id: "tray", name: "Ray", group: "Lines", key: "", how: "click the start, then a point it runs through", clicks: 2, ...line },
  { id: "extended", name: "Extended line", group: "Lines", key: "", how: "click two points; the line runs on in both directions", clicks: 2, ...line },
  { id: "arrow", name: "Arrow", group: "Lines", key: "W", how: "click the start, then the tip", clicks: 2, ...line },
  { id: "hline", name: "Horizontal line", group: "Lines", key: "H", how: "one click at a price", clicks: 1, ...line },
  { id: "ray", name: "Horizontal ray", group: "Lines", key: "R", how: "one click; the line starts there and runs to the right", clicks: 1, ...line },
  { id: "vline", name: "Vertical line", group: "Lines", key: "V", how: "one click at a moment", clicks: 1, ...line },
  { id: "cross", name: "Cross line", group: "Lines", key: "", how: "one click marks a price and a moment", clicks: 1, ...line },
  { id: "channel", name: "Parallel channel", group: "Lines", key: "C", how: "click the start and end of one side, then the other side", clicks: 3, ...line },
  { id: "fib", name: "Fibonacci retracement", group: "Fibonacci and pitchfork", key: "G", how: "click the start of a move, then its end", clicks: 2, ...line },
  { id: "fibext", name: "Fibonacci extension", group: "Fibonacci and pitchfork", key: "", how: "click the start and end of a move, then the end of the pullback", clicks: 3, ...line },
  { id: "pitchfork", name: "Pitchfork", group: "Fibonacci and pitchfork", key: "", how: "click a turning point, then the next high and low", clicks: 3, ...line },
  { id: "box", name: "Box", group: "Shapes and brushes", key: "B", how: "click one corner, then the opposite one", clicks: 2, ...line },
  { id: "ellipse", name: "Ellipse", group: "Shapes and brushes", key: "O", how: "click one corner of its frame, then the opposite one", clicks: 2, ...line },
  { id: "triangle", name: "Triangle", group: "Shapes and brushes", key: "", how: "click the three corners", clicks: 3, ...line },
  { id: "brush", name: "Brush", group: "Shapes and brushes", key: "P", how: "press and draw freely", clicks: 0, ...line },
  { id: "highlighter", name: "Highlighter", group: "Shapes and brushes", key: "", how: "press and draw a wide, see-through stroke", clicks: 0, color: true },
  { id: "text", name: "Text", group: "Text and marks", key: "X", how: "click a place, then type", clicks: 1, color: true, text: true },
  { id: "note", name: "Note with pointer", group: "Text and marks", key: "N", how: "click what it points at, then where the text goes, then type", clicks: 2, color: true, text: true },
  { id: "pricelabel", name: "Price label", group: "Text and marks", key: "", how: "one click writes the price there", clicks: 1, color: true },
  { id: "arrowup", name: "Arrow up", group: "Text and marks", key: "", how: "one click", clicks: 1, color: true },
  { id: "arrowdown", name: "Arrow down", group: "Text and marks", key: "", how: "one click", clicks: 1, color: true },
  { id: "flag", name: "Flag", group: "Text and marks", key: "", how: "one click", clicks: 1, color: true },
  { id: "measure", name: "Measure", group: "Measure and plan", key: "M", how: "click two points to see the price change, percent and number of bars", clicks: 2, color: true },
  { id: "pricerange", name: "Price range", group: "Measure and plan", key: "", how: "click two prices to see the change and percent", clicks: 2, color: true },
  { id: "daterange", name: "Date range", group: "Measure and plan", key: "", how: "click two moments to see the bars and time between them", clicks: 2, color: true },
  { id: "frvp", name: "Fixed range volume profile", group: "Measure and plan", key: "", how: "click where the range starts and where it ends: how much traded at each price in between, estimated from the candles", clicks: 2, color: true },
  { id: "avwap", name: "Anchored VWAP", group: "Measure and plan", key: "", how: "click the candle it starts from: the average price paid since then, by volume", clicks: 1, ...line },
  { id: "avwapbands", name: "Anchored VWAP with bands", group: "Measure and plan", key: "", how: "click the candle it starts from; bands one and two standard deviations away", clicks: 1, ...line },
  { id: "long", name: "Long position", group: "Measure and plan", key: "L", how: "one click at the entry, then drag target and stop or type the risk to reward", clicks: 1 },
  { id: "short", name: "Short position", group: "Measure and plan", key: "S", how: "one click at the entry, then drag target and stop or type the risk to reward", clicks: 1 },
  { id: "alarm", name: "Price alarm", group: "General", key: "A", how: "click a price; a sound plays when the live price reaches it" },
  { id: "erase", name: "Eraser", group: "General", key: "E", how: "click a drawing or an alarm to remove it" },
];

export const TOOL = Object.fromEntries(TOOLS.map((t) => [t.id, t])) as Record<Tool, ToolDef>;
export const toolTitle = (t: ToolDef): string => `${t.name}: ${t.how}`;

export const isDrawKind = (v: unknown): v is DrawKind => typeof v === "string" && Object.hasOwn(TOOL, v) && TOOL[v as Tool].clicks !== undefined;

/** Points a saved drawing has at least. Positions are placed with one click but keep three (entry, target, stop). */
export function pointCount(kind: DrawKind): number {
  if (kind === "long" || kind === "short") return 3;
  return TOOL[kind].clicks || 2;   // a brush stroke has two or more
}
