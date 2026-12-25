/**
 * The maths behind EQS, the market screener (D-128): what can be asked, how a condition is written, and which
 * markets fit. Pure functions, tested without a browser. "Price now" is live; everything that needs a finished day
 * (RSI, averages, volatility, link to Bitcoin) leaves out the day that is still running.
 */
import { rsi, sma } from "../academy/demos";
import type { MarketRow } from "../live/allMarkets";
import { align, beta, changes, correlation, performance, volatility, yearRange, type Candle } from "./compare";
import { groupNamed } from "./sectors";

const DAY = 86_400;

/** What the daily candles of one market say; null where the market is too young. */
export interface Daily {
  day: number;
  open: Record<number, number | null>;
  high: number; low: number; days: number;
  rsi: number | null; vol: number | null; avg50: number | null; avg200: number | null;
  /** Average dollar volume of the last 30 finished days. */
  usual: number | null;
  corr: number | null; beta: number | null;
}

const last = (v: readonly (number | null)[]): number | null => v[v.length - 1] ?? null;
export function dailyOf(daily: readonly Candle[], btc: readonly Candle[]): Daily | null {
  const range = yearRange(daily), today = daily[daily.length - 1];
  if (!range || !today) return null;
  const done = daily.slice(0, -1), close = done.map((c) => c.close), month = done.slice(-30), moves = changes(close.slice(-31));
  const [a, b] = align([done.slice(-91), btc.slice(0, -1)]).map((s) => changes(s.map((c) => c.close)));
  const start = (d: number) => performance(daily, 1, [d])[0];
  return {
    day: today.time, high: range.high, low: range.low, days: daily.length,
    open: Object.fromEntries([7, 30, 90, 365].map((d) => { const p = start(d); return [d, p ? 1 / (1 + p.change) : null]; })),
    rsi: close.length > 100 ? last(rsi(close)) : null, vol: month.length < 30 ? null : volatility(moves, DAY),
    avg50: last(sma(close, 50)), avg200: last(sma(close, 200)),
    usual: month.length < 30 || month.some((c) => c.volume === undefined) ? null : month.reduce((s, c) => s + c.volume!, 0) / 30,
    corr: a && b && a.length >= 60 ? correlation(a, b) : null, beta: a && b && a.length >= 60 ? beta(a, b) : null,
  };
}

export type Unit = "percent" | "dollars" | "number" | "price";
export interface Field {
  id: string; label: string; unit: Unit; about: string;
  /** Needs daily candles, which are loaded one market after the other. */
  daily: boolean;
  /** The condition a new row starts with. */
  start: [Op, number];
  get: (r: MarketRow, d: Daily | null) => number | null;
}
export type Op = ">" | "<";

const share = (a: number, b: number | null | undefined): number | null => (b ? (a / b - 1) * 100 : null);
const live = (id: string, label: string, unit: Unit, start: [Op, number], about: string, get: (r: MarketRow) => number | null): Field => ({ id, label, unit, about, start, daily: false, get });
const past = (id: string, label: string, unit: Unit, start: [Op, number], about: string, get: (d: Daily, r: MarketRow) => number | null): Field =>
  ({ id, label, unit, about, start, daily: true, get: (r, d) => (d ? get(d, r) : null) });
const since = (id: string, days: number, label: string) => past(id, label, "percent", [">", 10], `Change since midnight UTC ${days} days ago`, (d, r) => share(r.price, d.open[days]));

export const FIELDS: Field[] = [
  live("CHG", "Change, 24 h", "percent", [">", 5], "Change over the last 24 hours", (r) => r.change * 100),
  since("CHG7D", 7, "Change, 7 days"), since("CHG30D", 30, "Change, 30 days"), since("CHG90D", 90, "Change, 90 days"), since("CHG1Y", 365, "Change, 1 year"),
  live("VOL", "Volume, 24 h", "dollars", [">", 10e6], "Traded in the last 24 hours, in dollars", (r) => r.volume),
  past("RELVOL", "Volume against usual", "number", [">", 2], "Volume of the last 24 hours divided by the daily average of the 30 days before: 2 means twice as much as usual", (d, r) => (d.usual ? r.volume / d.usual : null)),
  live("FUND", "Funding", "percent", [">", 0.02], "The next payment, in percent of the position. Above zero, longs pay shorts", (r) => (r.funding === null ? null : r.funding * 100)),
  past("RSI", "RSI, 14 days", "number", ["<", 30], "Relative strength index of the last 14 finished days, 0 to 100", (d) => d.rsi),
  past("HIGH", "From the year's high", "percent", [">", -5], "Distance from the highest price of the last 365 days: −20 means 20 % below it", (d, r) => share(r.price, Math.max(d.high, r.high))),
  past("LOW", "From the year's low", "percent", ["<", 10], "Distance from the lowest price of the last 365 days", (d, r) => share(r.price, Math.min(d.low, r.low))),
  past("SMA50", "Against 50-day average", "percent", [">", 0], "Price now against the average close of the last 50 finished days", (d, r) => share(r.price, d.avg50)),
  past("SMA200", "Against 200-day average", "percent", [">", 0], "Price now against the average close of the last 200 finished days", (d, r) => share(r.price, d.avg200)),
  past("VOLA", "Volatility, yearly", "percent", ["<", 60], "Typical size of the daily moves of the last 30 finished days, scaled to a year", (d) => (d.vol === null ? null : d.vol * 100)),
  past("CORR", "Moves like Bitcoin", "number", ["<", 0.3], "Correlation with Bitcoin over the last 90 finished days: 1 exactly alike, 0 no connection", (d) => d.corr),
  past("BETA", "Per 1 % of Bitcoin", "number", [">", 1.5], "How far it usually moved when Bitcoin moved 1 % (last 90 finished days)", (d) => d.beta),
  live("RANGE", "Place in the day's range", "percent", [">", 80], "Where the price is between the low (0) and the high (100) of 24 hours", (r) => (r.high > r.low ? Math.min(100, Math.max(0, ((r.price - r.low) / (r.high - r.low)) * 100)) : null)),
  live("PRICE", "Price", "price", ["<", 1], "Last price in dollars", (r) => r.price),
];
export const FIELD = (id: string): Field | undefined => FIELDS.find((f) => f.id === id);

export interface Condition { field: string; op: Op; value: number }
export interface Screen { conditions: Condition[]; sector: string; sort: { by: string; down: boolean } | null }
export const MOST_CONDITIONS = 8;

const SIZE: Record<string, number> = { K: 1e3, M: 1e6, B: 1e9 };
/** Other words for the same field. */
const ALSO: Record<string, string> = { CLASS: "SECTOR", CHANGE: "CHG", "24H": "CHG", CHG24H: "CHG", "7D": "CHG7D", "30D": "CHG30D", "90D": "CHG90D", "1Y": "CHG1Y", VOLUME: "VOL", FUNDING: "FUND", VOLATILITY: "VOLA" };
const WORD = /^([A-Z0-9]+)(>=|<=|=|>|<|:)([^\s]*)$/;

/** "CHG7D>10 VOL>50M SECTOR=AI SORT=-RSI". What cannot be read is named, never guessed. */
export function parseScreen(text: string): { screen: Screen; wrong: string[] } {
  const screen: Screen = { conditions: [], sector: "", sort: null }, wrong: string[] = [];
  const words = text.toUpperCase().replace(/−/g, "-").replace(/\s*(>=|<=|=|>|<|:)\s*/g, "$1").split(/[\s;]+/).filter((w) => w && w !== "AND");
  for (const w of words) {
    if (groupNamed(w)) { screen.sector = groupNamed(w)!; continue; } // "EQS CHIPS", as on the other pages
    const m = WORD.exec(w), id = m ? ALSO[m[1]!] ?? m[1]! : "", right = m?.[3] ?? "";
    if (id === "SECTOR" && m![2] !== ">" && m![2] !== "<" && groupNamed(right)) { screen.sector = groupNamed(right)!; continue; }
    if (id === "SORT" && FIELD(ALSO[right.replace(/^-/, "")] ?? right.replace(/^-/, ""))) {
      const by = right.replace(/^-/, "");
      screen.sort = { by: ALSO[by] ?? by, down: right.startsWith("-") };
      continue;
    }
    const v = /^([+-]?(?:\d[\d,]*\.?\d*|\.\d+))([KMB%]?)$/.exec(right), value = v ? Number(v[1]!.replace(/,/g, "")) * (SIZE[v[2]!] ?? 1) : NaN;
    if (!m || !FIELD(id) || !/[<>]/.test(m[2]!) || !Number.isFinite(value)) { wrong.push(w); continue; }
    if (screen.conditions.length < MOST_CONDITIONS) screen.conditions.push({ field: id, op: m[2]![0] as Op, value });
  }
  return { screen, wrong };
}

const short = (v: number): string => { for (const [s, n] of [["B", 1e9], ["M", 1e6], ["K", 1e3]] as const) if (Math.abs(v) >= n && Number.isInteger((v / n) * 100)) return `${v / n}${s}`; return String(v); };
export const writeScreen = (s: Screen): string => [
  ...s.conditions.map((c) => `${c.field}${c.op}${FIELD(c.field)!.unit === "dollars" ? short(c.value) : c.value}`),
  ...(s.sector ? [`SECTOR=${s.sector}`] : []), ...(s.sort ? [`SORT=${s.sort.down ? "-" : ""}${s.sort.by}`] : []),
].join(" ");

/** Both signs include the value itself. A missing number never fits: "unknown" is not "small". */
export const fits = (c: Condition, v: number | null): boolean => v !== null && (c.op === ">" ? v >= c.value : v <= c.value);

/** Ready-made screens: questions to start from, not recommendations. */
export const EXAMPLES: { name: string; arg: string }[] = [
  { name: "Up a lot, with more trading than usual", arg: "CHG7D>10 RELVOL>2 VOL>10M" },
  { name: "Near the year's high", arg: "HIGH>-5 VOL>10M" },
  { name: "Fallen far this month", arg: "CHG30D<-30 VOL>10M" },
  { name: "Low RSI", arg: "RSI<30 VOL>10M" },
  { name: "Longs pay a lot", arg: "FUND>0.02 VOL>10M" },
  { name: "Goes its own way", arg: "CORR<0.3 VOL>10M" },
  { name: "Stocks near the high of the year", arg: "HIGH>-3 VOL>1M SECTOR=STOCKS" },
  { name: "Stocks with far more trading than usual", arg: "RELVOL>2 VOL>1M SECTOR=STOCKS" },
];
