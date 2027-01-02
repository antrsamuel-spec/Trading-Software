// Indicators drawn on the candle chart (Phase 14, D-097): overlays on the price pane and their own panes below.
// Every value is causal: it uses only its own bar and earlier ones (the same maths as the Academy demos).
// Display only: strategies compute their indicators in the engine (builder catalogue), not here.
import { developingPoc } from "./volumeProfile";
import { beyond } from "./look";
import { cumulative, divergences, type TakerData } from "./takerDelta";
import { secondsOf } from "../chart/intervals";
import { liqBuckets, type LiqBuckets, type LiqData } from "./liquidations";
import { levelSeries } from "./keyLevels";
import { atr, ema, rsi, sma, stdev, tradingDays } from "../academy/demos";
import type { FootprintBar } from "../api";
import { palette, type TokenKey } from "../theme";
import { type Absorbed, heavyAbsorption, highVolumeNodes, type Node, volumeByPrice } from "./volumeNodes";
import type { Profile, ProfileData } from "./volumeProfile";

export type IndicatorKind = "sma" | "ema" | "bb" | "vwap" | "volume" | "rsi" | "macd" | "atr" | "stoch" | "delta" | "cumdelta" | "vp" | "hvn" | "absorption" | "expected" | "quarters" | "levels" | "liq" | "bubbles" | "spotdelta" | "divergence";

export interface ParamDef { key: string; label: string; value: number; min: number; max: number; step?: number; /** Only about looks: left out of the title. */ looks?: boolean; /** Picked from a list: the value is the place in it. */ choices?: string[]; /** Named in the title only when changed. */ quiet?: boolean }

const SIDE: ParamDef = { key: "side", label: "Side", value: 1, min: 0, max: 1, looks: true, choices: ["Left", "Right"] };
const NUMBERS: ParamDef = { key: "numbers", label: "Numbers", value: 1, min: 0, max: 1, looks: true, choices: ["Off", "On"] };
const OPACITY: ParamDef = { key: "opacity", label: "Strength %", value: 100, min: 20, max: 100, step: 10, looks: true };
/** How far up and down a profile reaches (D-200). */
const REACH: ParamDef[] = [{ key: "reach", label: "Prices covered", value: 0, min: 0, max: 2, looks: true, choices: ["Its candles' prices", "All prices on screen", "Above and below the price"] },
  { key: "up", label: "Above the price %", value: 5, min: 0.5, max: 100, step: 0.5, looks: true }, { key: "down", label: "Below the price %", value: 5, min: 0.5, max: 100, step: 0.5, looks: true }];

export const SOURCES = ["Close", "Open", "High", "Low", "Middle of high and low", "Average of high, low, close", "Average of all four"];
const SOURCE: ParamDef = { key: "source", label: "Price used", value: 0, min: 0, max: 6, choices: SOURCES, quiet: true };
const average = (choices: string[]): ParamDef => ({ key: "average", label: "Average", value: 0, min: 0, max: choices.length - 1, choices, quiet: true });
const level = (key: string, label: string, value: number): ParamDef => ({ key, label, value, min: 0, max: 100, looks: true });

export interface IndicatorDef {
  kind: IndicatorKind;
  label: string;
  placement: "overlay" | "pane";
  description: string;
  params: ParamDef[];
  /** Drawn only on footprint charts: it needs to know who was aggressive in every trade. */
  footprintOnly?: boolean;
}

const onOff = (key: string, label: string, value: number): ParamDef => ({ key, label, value, min: 0, max: 1, choices: ["Off", "On"], quiet: true });
const hour = (key: string, label: string, value: number): ParamDef => ({ key, label: `${label}, hour`, value, min: 0, max: 24, step: 1, quiet: true });

export const INDICATORS: IndicatorDef[] = [
  { kind: "sma", label: "SMA", placement: "overlay", description: "Simple moving average of the close",
    params: [{ key: "length", label: "Length", value: 20, min: 2, max: 500 }, SOURCE] },
  { kind: "ema", label: "EMA", placement: "overlay", description: "Exponential moving average of the close",
    params: [{ key: "length", label: "Length", value: 21, min: 2, max: 500 }, SOURCE] },
  { kind: "bb", label: "Bollinger bands", placement: "overlay", description: "Moving average ± a number of standard deviations",
    params: [{ key: "length", label: "Length", value: 20, min: 2, max: 500 }, { key: "mult", label: "Std devs", value: 2, min: 0.5, max: 5, step: 0.5 },
      average(["Simple", "Exponential", "Weighted"]), SOURCE] },
  { kind: "vwap", label: "VWAP", placement: "overlay", description: "Volume-weighted average price, restarting each trading day (UTC day for crypto)",
    params: [{ key: "anchor", label: "Starts again each", value: 0, min: 0, max: 2, choices: ["Day", "Week", "Month"], quiet: true },
      { key: "bands", label: "Bands, std devs", value: 0, min: 0, max: 4, step: 0.5, quiet: true }] },
  { kind: "vp", label: "Volume profile", placement: "overlay",
    description: "How much traded at each price, as bars at the side of the chart, with the point of control (the busiest price) and the value area. Pick the range: the candles on screen, the last candles, today or this week (UTC). Prices covered: the profile can stop at the prices of its range, fill every price on screen, or reach a chosen distance above and below the price; the last two count every loaded candle that traded there. Estimated from the candles; a footprint chart uses its real trades where it has them",
    params: [{ key: "range", label: "Range", value: 0, min: 0, max: 3, looks: true, choices: ["On screen", "Last candles", "Today (UTC)", "This week (UTC)", "Last days together"] }, ...REACH,
      { key: "days", label: "Last days", value: 5, min: 2, max: 60, looks: true }, { key: "split", label: "Bought and sold", value: 0, min: 0, max: 1, looks: true, choices: ["Off", "On"] },
      { key: "developing", label: "Developing point of control", value: 0, min: 0, max: 1, looks: true, choices: ["Off", "On"] }, { key: "lvn", label: "Low volume nodes", value: 0, min: 0, max: 1, looks: true, choices: ["Off", "On"] },
      { key: "candles", label: "Last candles", value: 300, min: 20, max: 5000, step: 10, looks: true }, { key: "rows", label: "Price rows", value: 100, min: 20, max: 400, step: 10, looks: true },
      { key: "area", label: "Value area %", value: 70, min: 50, max: 95, step: 5, looks: true }, SIDE, { key: "width", label: "Width %", value: 25, min: 5, max: 60, step: 5, looks: true },
      NUMBERS, { key: "lines", label: "Lines", value: 1, min: 0, max: 2, looks: true, choices: ["None", "Point of control", "And value area"] }, OPACITY] },
  { kind: "hvn", label: "HVN", placement: "overlay",
    description: "High volume nodes: the price areas where most of the volume of the last candles traded, with the volume at every price as a profile at the side you choose. Prices covered: the profile can stop at the prices of those candles, or fill every price on screen or a chosen distance, counting every loaded candle that traded there. Estimated from the candles; a footprint chart uses its real trades where it has them",
    params: [{ key: "candles", label: "Candles", value: 300, min: 20, max: 5000, step: 10 }, { key: "most", label: "Most", value: 4, min: 1, max: 10 },
      { key: "profile", label: "Profile %", value: 20, min: 0, max: 50, step: 5, looks: true }, ...REACH, SIDE, NUMBERS, OPACITY] },
  { kind: "absorption", label: "Heavy absorption", placement: "overlay", footprintOnly: true,
    description: "Marks finished candles whose low took unusually heavy selling, or whose high took unusually heavy buying, without the price giving way",
    params: [{ key: "strength", label: "× usual", value: 2.5, min: 1.5, max: 10, step: 0.5 }, { key: "before", label: "Compared with", value: 20, min: 10, max: 200, step: 5 }] },
  { kind: "expected", label: "Expected range", placement: "overlay", params: [],
    description: "How far options expected the price to move on each day, around its opening price at midnight UTC: one and two usual moves, from Deribit's volatility index at the start of the day. For Bitcoin and Ether, on charts below one day" },
  { kind: "quarters", label: "Time quarters", placement: "overlay", description: "The day, its four parts of six hours and their four parts of 90 minutes, as boxes below the candles",
    params: [{ key: "ny", label: "New York day", value: 1, min: 0, max: 1, looks: true }] },
  { kind: "levels", label: "Key levels", placement: "overlay",
    description: "Previous day, week and month high, low and close; the opens; Asia, London and New York ranges; the opening range; round numbers. Days, weeks and months are UTC; sessions follow their town's clock",
    params: [onOff("prevDay", "Previous day", 1), onOff("prevWeek", "Previous week", 0), onOff("prevMonth", "Previous month", 0), onOff("opens", "Day, week and month open", 1),
      onOff("asia", "Asia range", 0), hour("asiaFrom", "Asia from (Tokyo)", 9), hour("asiaTo", "Asia until (Tokyo)", 15),
      onOff("london", "London range", 0), hour("londonFrom", "London from", 8), hour("londonTo", "London until", 16),
      onOff("newYork", "New York range", 0), hour("newYorkFrom", "New York from", 9), hour("newYorkTo", "New York until", 16),
      { key: "openingRange", label: "Opening range, minutes (0: off)", value: 0, min: 0, max: 720, step: 5, quiet: true },
      onOff("round", "Round numbers", 0), { key: "roundStep", label: "Round step (0: automatic)", value: 0, min: 0, max: 100_000, quiet: true }] },
  { kind: "bubbles", label: "Large trades", placement: "overlay",
    description: "A circle for each large order, at its price, while this page is open: green bought, red sold, bigger for more money. Trades of one side at the same moment count as one order",
    params: [{ key: "min", label: "From, USDT", value: 100_000, min: 1000, max: 50_000_000, step: 1000 }] },
  { kind: "spotdelta", label: "Spot and perp delta", placement: "pane",
    description: "Running total of buying minus selling, in coins, for the perpetual contract and for the spot market, from the exchange's own candles. Counted from the oldest candle it has (up to 1000)",
    params: [] },
  { kind: "divergence", label: "Delta divergence", placement: "overlay",
    description: "An arrow where the price makes a new high of the last candles while the perpetual's running delta stays below its high of them (less buying), or the mirror image at a new low. Finished candles only",
    params: [{ key: "look", label: "Candles looked back", value: 20, min: 3, max: 200 }] },
  { kind: "liq", label: "Liquidations", placement: "pane",
    description: "Positions the exchange closed by force: shorts above zero, longs below, netted per candle. Binance reports only the largest one each second, and only while this page is open, so the real amounts are higher",
    params: [{ key: "min", label: "Leave out under, USDT", value: 0, min: 0, max: 10_000_000, step: 1000, quiet: true },
      { key: "mark", label: "Mark on the price chart from, USDT (0: off)", value: 100_000, min: 0, max: 50_000_000, step: 10_000, quiet: true }] },
  { kind: "volume", label: "Volume", placement: "pane", description: "Traded volume per bar",
    params: [{ key: "ma", label: "Average over (0: none)", value: 0, min: 0, max: 500, quiet: true }] },
  { kind: "rsi", label: "RSI", placement: "pane", description: "Wilder's relative strength index, 0 to 100",
    params: [{ key: "length", label: "Length", value: 14, min: 2, max: 200 }, SOURCE, level("upper", "Upper level", 70), level("lower", "Lower level", 30)] },
  { kind: "macd", label: "MACD", placement: "pane", description: "Fast EMA minus slow EMA, its signal line and the difference",
    params: [{ key: "fast", label: "Fast", value: 12, min: 2, max: 200 }, { key: "slow", label: "Slow", value: 26, min: 3, max: 400 },
      { key: "signal", label: "Signal", value: 9, min: 2, max: 200 }, SOURCE] },
  { kind: "atr", label: "ATR", placement: "pane", description: "Wilder's average true range, in price units",
    params: [{ key: "length", label: "Length", value: 14, min: 2, max: 200 }, average(["Wilder", "Simple", "Exponential"])] },
  { kind: "stoch", label: "Stochastic", placement: "pane", description: "Where the close sits in the recent high-low range (%K), and its average (%D)",
    params: [{ key: "length", label: "%K length", value: 14, min: 2, max: 200 }, { key: "smooth", label: "%D length", value: 3, min: 1, max: 50 },
      level("upper", "Upper level", 80), level("lower", "Lower level", 20)] },
];

/** Panes of the footprint chart (D-131): their values come from its trades, so only that chart has them. */
export const TRADE_PANES: IndicatorDef[] = [
  { kind: "delta", label: "Delta", placement: "pane", description: "Bought minus sold volume of each candle", params: [] },
  { kind: "cumdelta", label: "Cumulative delta", placement: "pane", description: "Running total of delta since midnight UTC. Where the loaded trades do not reach back that far, or some are missing, it counts from where they begin, says from when, and the line breaks", params: [] },
];

export const DEF: Record<IndicatorKind, IndicatorDef> = Object.fromEntries([...INDICATORS, ...TRADE_PANES].map((d) => [d.kind, d])) as Record<IndicatorKind, IndicatorDef>;

/** One indicator on one chart. `id` stays the same while it is on the chart (pane sizes are stored by it). */
export interface IndicatorConfig {
  id: string; kind: IndicatorKind; params: Record<string, number>;
  /** How its lines, bars and levels are drawn, where changed (chart/indicatorSettings.ts). */
  style?: Record<string, string | number | boolean>;
}

export function newIndicator(kind: IndicatorKind, existing: readonly IndicatorConfig[]): IndicatorConfig {
  let n = 1;
  while (existing.some((c) => c.id === `${kind}${n}`)) n++;
  return { id: `${kind}${n}`, kind, params: Object.fromEntries(DEF[kind].params.map((p) => [p.key, p.value])) };
}

/** Clamp parameters into their allowed range (saved settings may be old or edited by hand). */
export function cleanParams(kind: IndicatorKind, params: Record<string, number>): Record<string, number> {
  return Object.fromEntries(DEF[kind].params.map((p) => {
    const v = Number(params[p.key]);
    return [p.key, Number.isFinite(v) ? Math.min(beyond(p), Math.max(p.min, v)) : p.value];
  }));
}

export function indicatorTitle(c: IndicatorConfig): string {
  const d = DEF[c.kind];
  const values = d.params.filter((p) => !p.looks && !(p.quiet && (c.params[p.key] ?? p.value) === p.value))
    .map((p) => (p.choices ? p.choices[c.params[p.key] ?? p.value] : c.params[p.key] ?? p.value));
  return values.length ? `${d.label} ${values.join(", ")}` : d.label;
}

export interface Line { name: string; values: (number | null)[]; color: TokenKey; dashed?: boolean }

export interface IndicatorOutput {
  lines: Line[];
  /** Histogram (volume, MACD difference); `up[i]` picks the buyers' or sellers' colour. */
  histogram?: { name: string; values: (number | null)[]; up: boolean[] };
  /** Horizontal reference lines (RSI 30/70, stochastic 20/80). */
  levels?: number[];
  /** Fixed scale for bounded indicators. */
  range?: [number, number];
  /** Price areas (high volume nodes) and marks on candles (absorption). */
  nodes?: Node[];
  /** Volume at every price, and how wide its longest bar is (a part of the chart's width). */
  profile?: Profile | null;
  /** The nodes' profile reaching further than its candles (D-200). */
  wide?: ProfileData;
  width?: number;
  look?: { right: boolean; numbers: boolean; opacity: number };
  /** The Volume profile indicator: what it counts from. */
  volumeProfile?: ProfileData;
  absorbed?: Absorbed[];
  liquidations?: LiqBuckets;
  divergences?: { index: number; side: 'buy' | 'sell' }[];
  precision: number;
}

interface IBar { time: number; open: number; high: number; low: number; close: number; volume: number }

// Three of a period (high, low, close) share a colour.
const LEVEL_COLOURS: TokenKey[] = ["accent", "accent", "accent", "orange", "orange", "orange", "neutral", "neutral", "neutral"];

const OVERLAY_COLOURS: TokenKey[] = ["accent", "orange", "neutral", "text", "muted"];

export function overlayColour(index: number): TokenKey {
  return OVERLAY_COLOURS[index % OVERLAY_COLOURS.length]!;
}

/** The price an indicator works on, in the order of SOURCES. */
export function priceFrom(b: IBar, source: number): number {
  return [b.close, b.open, b.high, b.low, (b.high + b.low) / 2, (b.high + b.low + b.close) / 3, (b.open + b.high + b.low + b.close) / 4][source] ?? b.close;
}

/** Weighted moving average: the newest of `n` values counts `n` times, the oldest once. */
export function wma(values: number[], n: number): (number | null)[] {
  const weights = (n * (n + 1)) / 2;
  return values.map((_, i) => {
    if (i < n - 1) return null;
    let sum = 0;
    for (let k = 0; k < n; k++) sum += values[i - k]! * (n - k);
    return sum / weights;
  });
}

/**
 * Volume-weighted average price (typical price × volume) from the first bar of each trading day, week or month,
 * with bands `bands` volume-weighted standard deviations above and below.
 */
export function vwapBands(bars: IBar[], interval: string, alwaysOpen: boolean, anchor = 0, bands = 0) {
  const line: (number | null)[] = bars.map(() => null), upper = [...line], lower = [...line];
  // Weeks begin on Monday (1 January 1970 was a Thursday); months at their first day, UTC.
  const period = (time: number) => (anchor === 1 ? Math.floor((time / 86_400 + 3) / 7) : new Date(time * 1000).getUTCFullYear() * 12 + new Date(time * 1000).getUTCMonth());
  let pv = 0, vol = 0, squares = 0, now: number | null = null;
  for (const day of tradingDays(bars, interval, alwaysOpen)) {
    const of = anchor ? period(bars[day[0]!]!.time) : null;
    if (!anchor || of !== now) { pv = 0; vol = 0; squares = 0; now = of; }
    for (const i of day) {
      const b = bars[i]!, price = (b.high + b.low + b.close) / 3;
      pv += price * b.volume;
      squares += price * price * b.volume;
      vol += b.volume;
      if (vol <= 0) continue;
      const mean = pv / vol, spread = bands * Math.sqrt(Math.max(0, squares / vol - mean * mean));
      line[i] = mean; upper[i] = mean + spread; lower[i] = mean - spread;
    }
  }
  return { line, upper, lower };
}

export const vwap = (bars: IBar[], interval: string, alwaysOpen: boolean): (number | null)[] => vwapBands(bars, interval, alwaysOpen).line;

/** Stochastic %K: (close - lowest low) / (highest high - lowest low) over `n` bars, in percent. */
export function stochK(bars: IBar[], n: number): (number | null)[] {
  return bars.map((b, i) => {
    if (i < n - 1) return null;
    let hi = -Infinity, lo = Infinity;
    for (let k = i - n + 1; k <= i; k++) { hi = Math.max(hi, bars[k]!.high); lo = Math.min(lo, bars[k]!.low); }
    return hi > lo ? ((b.close - lo) / (hi - lo)) * 100 : 50;
  });
}

/** SMA over a series that starts with nulls (the first value counts once `n` real values exist). */
function smaOfNullable(values: (number | null)[], n: number): (number | null)[] {
  const first = values.findIndex((v) => v !== null);
  if (first < 0) return values.map(() => null);
  const tail = sma(values.slice(first).map((v) => v ?? 0), n);
  return [...values.slice(0, first).map(() => null), ...tail];
}

function emaOfNullable(values: (number | null)[], n: number): (number | null)[] {
  const first = values.findIndex((v) => v !== null);
  if (first < 0) return values.map(() => null);
  const tail = ema(values.slice(first).map((v) => v ?? 0), n);
  return [...values.slice(0, first).map(() => null), ...tail];
}

export function computeIndicator(c: IndicatorConfig, bars: IBar[], interval: string, alwaysOpen: boolean, priceDigits: number,
  trades?: { byTime: ReadonlyMap<number, FootprintBar>; bars: readonly FootprintBar[]; rowSize: number } | null, liq?: LiqData | null, takers?: TakerData | null): IndicatorOutput {
  const p = cleanParams(c.kind, c.params);
  const closes = bars.map((b) => priceFrom(b, p.source ?? 0));
  switch (c.kind) {
    case "sma":
      return { lines: [{ name: `SMA ${p.length}`, values: sma(closes, p.length!), color: "accent" }], precision: priceDigits };
    case "ema":
      return { lines: [{ name: `EMA ${p.length}`, values: ema(closes, p.length!), color: "accent" }], precision: priceDigits };
    case "bb": {
      const mid = [sma, ema, wma][p.average!]!(closes, p.length!), sd = stdev(closes, p.length!);
      const band = (sign: number) => mid.map((m, i) => (m === null || sd[i] == null ? null : m + sign * p.mult! * sd[i]!));
      return { lines: [
        { name: "BB upper", values: band(1), color: "accent", dashed: true },
        { name: "BB middle", values: mid, color: "accent" },
        { name: "BB lower", values: band(-1), color: "accent", dashed: true },
      ], precision: priceDigits };
    }
    case "vwap": {
      const days = vwapBands(bars, interval, alwaysOpen, p.anchor!, p.bands!);
      return { lines: [{ name: "VWAP", values: days.line, color: "orange" },
        ...(p.bands! > 0 ? [{ name: "VWAP upper", values: days.upper, color: "orange" as const, dashed: true }, { name: "VWAP lower", values: days.lower, color: "orange" as const, dashed: true }] : [])], precision: priceDigits };
    }
    case "levels":
      return { lines: levelSeries(bars, interval, p).map((l, i) => ({ ...l, color: LEVEL_COLOURS[i % LEVEL_COLOURS.length]!, dashed: /open|Round/.test(l.name) })), precision: priceDigits };
    // Circles from the live trades, drawn by the price chart.
    case "bubbles":
      return { lines: [], precision: 2 };
    case "spotdelta": {
      // Both lines always exist (the chart makes its series before anything is loaded); a missing one stays empty.
      return { lines: [{ name: "Perp", values: cumulative(bars, takers?.perp ?? new Map()), color: "accent" }, { name: "Spot", values: cumulative(bars, takers?.spot ?? new Map()), color: "orange" }], precision: 1 };
    }
    case "divergence":
      return { lines: [], precision: 2, divergences: takers ? divergences(bars, cumulative(bars, takers.perp), p.look!) : [] };
    case "liq": {
      const b = liqBuckets(bars, secondsOf(interval) ?? 60, liq?.list ?? [], liq?.since ?? null, p.min!, liq?.recorded);
      const net = b.perBar.map((c) => (c ? c.short - c.long : null));
      return { lines: [], histogram: { name: "Liquidations", values: net, up: net.map((v) => (v ?? 0) >= 0) }, liquidations: b, precision: 0 };
    }
    case "volume":
      return { lines: p.ma! > 0 ? [{ name: "Volume average", values: sma(bars.map((b) => b.volume), p.ma!), color: "accent" }] : [],
        histogram: { name: "Volume", values: bars.map((b) => b.volume), up: bars.map((b) => b.close >= b.open) }, precision: 0 };
    case "rsi":
      return { lines: [{ name: `RSI ${p.length}`, values: rsi(closes, p.length!), color: "accent" }], levels: [p.lower!, p.upper!], range: [0, 100], precision: 1 };
    case "macd": {
      const fast = ema(closes, p.fast!), slow = ema(closes, p.slow!);
      const line = fast.map((f, i) => (f === null || slow[i] === null ? null : f - slow[i]!));
      const signal = emaOfNullable(line, p.signal!);
      const diff = line.map((v, i) => (v === null || signal[i] === null ? null : v - signal[i]!));
      return { lines: [{ name: "MACD", values: line, color: "accent" }, { name: "Signal", values: signal, color: "orange" }],
        histogram: { name: "Histogram", values: diff, up: diff.map((d) => (d ?? 0) >= 0) }, levels: [0], precision: priceDigits };
    }
    case "atr":
      const ranges = bars.map((b, i) => (i ? Math.max(b.high - b.low, Math.abs(b.high - bars[i - 1]!.close), Math.abs(b.low - bars[i - 1]!.close)) : b.high - b.low));
      const values = p.average === 1 ? sma(ranges, p.length!) : p.average === 2 ? ema(ranges, p.length!) : atr(bars, p.length!);
      return { lines: [{ name: `ATR ${p.length}`, values, color: "accent" }], precision: priceDigits };
    case "hvn": {
      const profile = volumeByPrice(bars, p.candles!, trades?.byTime, trades?.rowSize);
      return { lines: [], nodes: highVolumeNodes(bars, p.candles!, p.most!, trades?.byTime, trades?.rowSize, profile), profile, width: p.profile! / 100,
        wide: p.reach ? { bars, settings: { reach: p.reach, up: p.up!, down: p.down! }, exact: trades?.byTime, rowSize: trades?.rowSize ?? 0 } : undefined,
        look: { right: p.side === 1, numbers: p.numbers === 1, opacity: p.opacity! / 100 }, precision: priceDigits };
    }
    // Drawn by chart/volumeProfile.ts, which follows the view.
    case "vp":
      {
      // Bought share of each candle, from the exchange's own candles.
      const delta = takers?.perp, volumes = new Map(bars.map((b) => [b.time, b.volume]));
      const boughtShare = (time: number) => { const d = delta?.get(time), v = volumes.get(time); return d === undefined || !v ? undefined : Math.min(1, Math.max(0, (v + d) / 2 / v)); };
      return { lines: p.developing ? [{ name: "Developing POC", values: developingPoc(bars, p.range === 3 ? "week" : "day"), color: "orange" }] : [],
        volumeProfile: { bars, settings: p, exact: trades?.byTime, rowSize: trades?.rowSize ?? 0, boughtShare }, precision: priceDigits };
    }
    case "absorption":
      return { lines: [], absorbed: trades ? heavyAbsorption(trades.bars, p.strength!, p.before!, trades.rowSize) : [], precision: priceDigits };
    // Drawn by chart/dayLayer.ts.
    case "expected":
    case "quarters":
      return { lines: [], precision: priceDigits };
    // Drawn from the footprint's trades, not from the candles.
    case "delta":
      return { lines: [], histogram: { name: "Delta", values: bars.map(() => null), up: bars.map(() => true) }, precision: 2 };
    case "cumdelta":
      return { lines: [{ name: "Cum. delta", values: bars.map(() => null), color: "orange" }], precision: 2 };
    case "stoch": {
      const k = stochK(bars, p.length!);
      return { lines: [{ name: "%K", values: k, color: "accent" }, { name: "%D", values: smaOfNullable(k, p.smooth!), color: "orange" }],
        levels: [p.lower!, p.upper!], range: [0, 100], precision: 1 };
    }
  }
}

/** A colour token's current value (read at draw time, D-087). */
export function tokenColour(token: TokenKey): string {
  return palette[token];
}

export const DEFAULT_INDICATORS: IndicatorConfig[] = [{ id: "volume1", kind: "volume", params: {} }];
