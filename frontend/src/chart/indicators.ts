// Indicators drawn on the candle chart (Phase 14, D-097): overlays on the price pane and their own panes below.
// Every value is causal: it uses only its own bar and earlier ones (the same maths as the Academy demos).
// Display only: strategies compute their indicators in the engine (builder catalogue), not here.
import { atr, ema, rsi, sma, stdev, tradingDays } from "../academy/demos";
import type { FootprintBar } from "../api";
import { palette, type TokenKey } from "../theme";
import { type Absorbed, heavyAbsorption, highVolumeNodes, type Node, volumeByPrice } from "./volumeNodes";
import type { Profile, ProfileData } from "./volumeProfile";

export type IndicatorKind = "sma" | "ema" | "bb" | "vwap" | "volume" | "rsi" | "macd" | "atr" | "stoch" | "delta" | "cumdelta" | "vp" | "hvn" | "absorption" | "expected" | "quarters";

export interface ParamDef { key: string; label: string; value: number; min: number; max: number; step?: number; /** Only about looks: left out of the title. */ looks?: boolean; /** Picked from a list: the value is the place in it. */ choices?: string[] }

const SIDE: ParamDef = { key: "side", label: "Side", value: 1, min: 0, max: 1, looks: true, choices: ["Left", "Right"] };
const NUMBERS: ParamDef = { key: "numbers", label: "Numbers", value: 1, min: 0, max: 1, looks: true, choices: ["Off", "On"] };
const OPACITY: ParamDef = { key: "opacity", label: "Strength %", value: 100, min: 20, max: 100, step: 10, looks: true };

export interface IndicatorDef {
  kind: IndicatorKind;
  label: string;
  placement: "overlay" | "pane";
  description: string;
  params: ParamDef[];
  /** Drawn only on footprint charts: it needs to know who was aggressive in every trade. */
  footprintOnly?: boolean;
}

export const INDICATORS: IndicatorDef[] = [
  { kind: "sma", label: "SMA", placement: "overlay", description: "Simple moving average of the close",
    params: [{ key: "length", label: "Length", value: 20, min: 2, max: 500 }] },
  { kind: "ema", label: "EMA", placement: "overlay", description: "Exponential moving average of the close",
    params: [{ key: "length", label: "Length", value: 21, min: 2, max: 500 }] },
  { kind: "bb", label: "Bollinger bands", placement: "overlay", description: "Moving average ± a number of standard deviations",
    params: [{ key: "length", label: "Length", value: 20, min: 2, max: 500 }, { key: "mult", label: "Std devs", value: 2, min: 0.5, max: 5, step: 0.5 }] },
  { kind: "vwap", label: "VWAP", placement: "overlay", description: "Volume-weighted average price, restarting each trading day (UTC day for crypto)",
    params: [] },
  { kind: "vp", label: "Volume profile", placement: "overlay",
    description: "How much traded at each price, as bars at the side of the chart, with the point of control (the busiest price) and the value area. Pick the range: the candles on screen, the last candles, today or this week (UTC). Estimated from the candles; a footprint chart uses its real trades where it has them",
    params: [{ key: "range", label: "Range", value: 0, min: 0, max: 3, looks: true, choices: ["On screen", "Last candles", "Today (UTC)", "This week (UTC)"] },
      { key: "candles", label: "Last candles", value: 300, min: 20, max: 5000, step: 10, looks: true }, { key: "rows", label: "Price rows", value: 100, min: 20, max: 400, step: 10, looks: true },
      { key: "area", label: "Value area %", value: 70, min: 50, max: 95, step: 5, looks: true }, SIDE, { key: "width", label: "Width %", value: 25, min: 5, max: 60, step: 5, looks: true },
      NUMBERS, { key: "lines", label: "Lines", value: 1, min: 0, max: 2, looks: true, choices: ["None", "Point of control", "And value area"] }, OPACITY] },
  { kind: "hvn", label: "HVN", placement: "overlay",
    description: "High volume nodes: the price areas where most of the volume of the last candles traded, with the volume at every price as a profile at the side you choose. Estimated from the candles; a footprint chart uses its real trades where it has them",
    params: [{ key: "candles", label: "Candles", value: 300, min: 20, max: 5000, step: 10 }, { key: "most", label: "Most", value: 4, min: 1, max: 10 },
      { key: "profile", label: "Profile %", value: 20, min: 0, max: 50, step: 5, looks: true }, SIDE, NUMBERS, OPACITY] },
  { kind: "absorption", label: "Heavy absorption", placement: "overlay", footprintOnly: true,
    description: "Marks finished candles whose low took unusually heavy selling, or whose high took unusually heavy buying, without the price giving way",
    params: [{ key: "strength", label: "× usual", value: 2.5, min: 1.5, max: 10, step: 0.5 }, { key: "before", label: "Compared with", value: 20, min: 10, max: 200, step: 5 }] },
  { kind: "expected", label: "Expected range", placement: "overlay", params: [],
    description: "How far options expected the price to move on each day, around its opening price at midnight UTC: one and two usual moves, from Deribit's volatility index at the start of the day. For Bitcoin and Ether, on charts below one day" },
  { kind: "quarters", label: "Time quarters", placement: "overlay", description: "The day, its four parts of six hours and their four parts of 90 minutes, as boxes below the candles",
    params: [{ key: "ny", label: "New York day", value: 1, min: 0, max: 1, looks: true }] },
  { kind: "volume", label: "Volume", placement: "pane", description: "Traded volume per bar", params: [] },
  { kind: "rsi", label: "RSI", placement: "pane", description: "Wilder's relative strength index, 0 to 100",
    params: [{ key: "length", label: "Length", value: 14, min: 2, max: 200 }] },
  { kind: "macd", label: "MACD", placement: "pane", description: "Fast EMA minus slow EMA, its signal line and the difference",
    params: [{ key: "fast", label: "Fast", value: 12, min: 2, max: 200 }, { key: "slow", label: "Slow", value: 26, min: 3, max: 400 },
      { key: "signal", label: "Signal", value: 9, min: 2, max: 200 }] },
  { kind: "atr", label: "ATR", placement: "pane", description: "Wilder's average true range, in price units",
    params: [{ key: "length", label: "Length", value: 14, min: 2, max: 200 }] },
  { kind: "stoch", label: "Stochastic", placement: "pane", description: "Where the close sits in the recent high-low range (%K), and its average (%D)",
    params: [{ key: "length", label: "%K length", value: 14, min: 2, max: 200 }, { key: "smooth", label: "%D length", value: 3, min: 1, max: 50 }] },
];

/** Panes of the footprint chart (D-131): their values come from its trades, so only that chart has them. */
export const TRADE_PANES: IndicatorDef[] = [
  { kind: "delta", label: "Delta", placement: "pane", description: "Bought minus sold volume of each candle", params: [] },
  { kind: "cumdelta", label: "Cumulative delta", placement: "pane", description: "Running total of delta since midnight UTC. Where the loaded trades do not reach back that far, or some are missing, it counts from where they begin, says from when, and the line breaks", params: [] },
];

export const DEF: Record<IndicatorKind, IndicatorDef> = Object.fromEntries([...INDICATORS, ...TRADE_PANES].map((d) => [d.kind, d])) as Record<IndicatorKind, IndicatorDef>;

/** One indicator on one chart. `id` stays the same while it is on the chart (pane sizes are stored by it). */
export interface IndicatorConfig { id: string; kind: IndicatorKind; params: Record<string, number> }

export function newIndicator(kind: IndicatorKind, existing: readonly IndicatorConfig[]): IndicatorConfig {
  let n = 1;
  while (existing.some((c) => c.id === `${kind}${n}`)) n++;
  return { id: `${kind}${n}`, kind, params: Object.fromEntries(DEF[kind].params.map((p) => [p.key, p.value])) };
}

/** Clamp parameters into their allowed range (saved settings may be old or edited by hand). */
export function cleanParams(kind: IndicatorKind, params: Record<string, number>): Record<string, number> {
  return Object.fromEntries(DEF[kind].params.map((p) => {
    const v = Number(params[p.key]);
    return [p.key, Number.isFinite(v) ? Math.min(p.max, Math.max(p.min, v)) : p.value];
  }));
}

export function indicatorTitle(c: IndicatorConfig): string {
  const d = DEF[c.kind];
  const values = d.params.filter((p) => !p.looks).map((p) => c.params[p.key] ?? p.value);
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
  width?: number;
  look?: { right: boolean; numbers: boolean; opacity: number };
  /** The Volume profile indicator: what it counts from. */
  volumeProfile?: ProfileData;
  absorbed?: Absorbed[];
  precision: number;
}

interface IBar { time: number; open: number; high: number; low: number; close: number; volume: number }

const OVERLAY_COLOURS: TokenKey[] = ["accent", "orange", "neutral", "text", "muted"];

export function overlayColour(index: number): TokenKey {
  return OVERLAY_COLOURS[index % OVERLAY_COLOURS.length]!;
}

/** Volume-weighted average price from each trading day's first bar (typical price × volume). */
export function vwap(bars: IBar[], interval: string, alwaysOpen: boolean): (number | null)[] {
  const out: (number | null)[] = bars.map(() => null);
  for (const day of tradingDays(bars, interval, alwaysOpen)) {
    let pv = 0, vol = 0;
    for (const i of day) {
      const b = bars[i]!;
      pv += ((b.high + b.low + b.close) / 3) * b.volume;
      vol += b.volume;
      out[i] = vol > 0 ? pv / vol : null;
    }
  }
  return out;
}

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
  trades?: { byTime: ReadonlyMap<number, FootprintBar>; bars: readonly FootprintBar[]; rowSize: number } | null): IndicatorOutput {
  const p = cleanParams(c.kind, c.params);
  const closes = bars.map((b) => b.close);
  switch (c.kind) {
    case "sma":
      return { lines: [{ name: `SMA ${p.length}`, values: sma(closes, p.length!), color: "accent" }], precision: priceDigits };
    case "ema":
      return { lines: [{ name: `EMA ${p.length}`, values: ema(closes, p.length!), color: "accent" }], precision: priceDigits };
    case "bb": {
      const mid = sma(closes, p.length!), sd = stdev(closes, p.length!);
      const band = (sign: number) => mid.map((m, i) => (m === null || sd[i] == null ? null : m + sign * p.mult! * sd[i]!));
      return { lines: [
        { name: "BB upper", values: band(1), color: "accent", dashed: true },
        { name: "BB middle", values: mid, color: "accent" },
        { name: "BB lower", values: band(-1), color: "accent", dashed: true },
      ], precision: priceDigits };
    }
    case "vwap":
      return { lines: [{ name: "VWAP", values: vwap(bars, interval, alwaysOpen), color: "orange" }], precision: priceDigits };
    case "volume":
      return { lines: [], histogram: { name: "Volume", values: bars.map((b) => b.volume), up: bars.map((b) => b.close >= b.open) }, precision: 0 };
    case "rsi":
      return { lines: [{ name: `RSI ${p.length}`, values: rsi(closes, p.length!), color: "accent" }], levels: [30, 70], range: [0, 100], precision: 1 };
    case "macd": {
      const fast = ema(closes, p.fast!), slow = ema(closes, p.slow!);
      const line = fast.map((f, i) => (f === null || slow[i] === null ? null : f - slow[i]!));
      const signal = emaOfNullable(line, p.signal!);
      const diff = line.map((v, i) => (v === null || signal[i] === null ? null : v - signal[i]!));
      return { lines: [{ name: "MACD", values: line, color: "accent" }, { name: "Signal", values: signal, color: "orange" }],
        histogram: { name: "Histogram", values: diff, up: diff.map((d) => (d ?? 0) >= 0) }, levels: [0], precision: priceDigits };
    }
    case "atr":
      return { lines: [{ name: `ATR ${p.length}`, values: atr(bars, p.length!), color: "accent" }], precision: priceDigits };
    case "hvn": {
      const profile = volumeByPrice(bars, p.candles!, trades?.byTime, trades?.rowSize);
      return { lines: [], nodes: highVolumeNodes(bars, p.candles!, p.most!, trades?.byTime, trades?.rowSize, profile), profile, width: p.profile! / 100,
        look: { right: p.side === 1, numbers: p.numbers === 1, opacity: p.opacity! / 100 }, precision: priceDigits };
    }
    // Drawn by chart/volumeProfile.ts, which follows the view.
    case "vp":
      return { lines: [], volumeProfile: { bars, settings: p, exact: trades?.byTime, rowSize: trades?.rowSize ?? 0 }, precision: priceDigits };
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
        levels: [20, 80], range: [0, 100], precision: 1 };
    }
  }
}

/** A colour token's current value (read at draw time, D-087). */
export function tokenColour(token: TokenKey): string {
  return palette[token];
}

export const DEFAULT_INDICATORS: IndicatorConfig[] = [{ id: "volume1", kind: "volume", params: {} }];
