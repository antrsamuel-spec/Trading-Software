/**
 * Chart demonstrations for the Academy (D-090): pure functions from the bars on screen to
 * annotations (markers, lines, overlays, shaded areas) plus sentences with the real numbers.
 * Colours are palette token names, resolved when the chart draws, so theme changes apply.
 */
import type { Bar, ExecutionSettings, FootprintBar, ObservedRoll, RollRecord, SymbolInfo } from "../api";
import { brokenAfter, heavyAbsorption, highVolumeNodes, volumeByPrice } from "../chart/volumeNodes";
import { compact } from "../footprintGrid";
import { formatFull, pricePrecision, type Zone } from "../format";

export type Tone = "accent" | "orange" | "up" | "down" | "neutral" | "text";

export interface DemoMarker {
  time: number;
  position: "above" | "below" | "price";
  price?: number;
  shape: "arrowUp" | "arrowDown" | "circle" | "square";
  tone: Tone;
  text: string;
}
export interface DemoLine { price: number; title: string; tone: Tone; dashed?: boolean }
export interface DemoOverlay { title: string; tone: Tone; points: { time: number; value: number }[]; dashed?: boolean }
/** A vertical band over bars (bar open times, inclusive). */
export interface DemoBand { from: number; to: number; tone: Tone }
/** A price zone over a range of bars. */
export interface DemoZone { from: number; to: number; top: number; bottom: number; tone: Tone }

export interface Annotations {
  markers: DemoMarker[];
  lines: DemoLine[];
  overlays: DemoOverlay[];
  bands: DemoBand[];
  zones: DemoZone[];
  /** Bar times to bring into view. */
  focus: { from: number; to: number } | null;
}

export interface DemoResult {
  annotations: Annotations;
  notes: string[];
  /** False when the data on screen does not contain what the demo looks for. */
  ok: boolean;
}

export interface CandleInput {
  bars: Bar[];
  symbol?: SymbolInfo;
  interval: string;
  zone: Zone;
  rolls?: RollRecord[];
  observed?: ObservedRoll[];
  execution?: ExecutionSettings;
}

export interface FootprintInput {
  bars: FootprintBar[];
  rowSize: number;
  symbol?: SymbolInfo;
  zone: Zone;
}

export const EMPTY: Annotations = { markers: [], lines: [], overlays: [], bands: [], zones: [], focus: null };

const SECONDS: Record<string, number> = { "1m": 60, "3m": 180, "5m": 300, "15m": 900, "30m": 1800, "1h": 3600, "2h": 7200, "4h": 14400, "6h": 21600, "12h": 43200, "1d": 86400 };
const STANDARD_CAPITAL = 100_000;

// ---- small maths helpers (causal: each value uses only bars up to its own) ---------------

export function sma(values: number[], n: number): (number | null)[] {
  let sum = 0;
  return values.map((v, i) => {
    sum += v;
    if (i >= n) sum -= values[i - n]!;
    return i >= n - 1 ? sum / n : null;
  });
}

export function ema(values: number[], n: number): (number | null)[] {
  const k = 2 / (n + 1);
  let prev: number | null = null;
  const seed = sma(values, n);
  return values.map((v, i) => {
    if (i < n - 1) return null;
    prev = prev === null ? seed[i]! : v * k + prev * (1 - k);
    return prev;
  });
}

/** Wilder's RSI. */
export function rsi(closes: number[], n = 14): (number | null)[] {
  let gain = 0, loss = 0;
  return closes.map((c, i) => {
    if (i === 0) return null;
    const change = c - closes[i - 1]!;
    const up = Math.max(change, 0), down = Math.max(-change, 0);
    if (i <= n) {
      gain += up / n;
      loss += down / n;
      if (i < n) return null;
    } else {
      gain = (gain * (n - 1) + up) / n;
      loss = (loss * (n - 1) + down) / n;
    }
    return loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  });
}

/** Wilder's average true range. */
export function atr(bars: { high: number; low: number; close: number }[], n = 14): (number | null)[] {
  let value: number | null = null;
  let sum = 0;
  return bars.map((b, i) => {
    const prev = i > 0 ? bars[i - 1]!.close : b.close;
    const tr = Math.max(b.high - b.low, Math.abs(b.high - prev), Math.abs(b.low - prev));
    if (i < n) {
      sum += tr;
      if (i === n - 1) value = sum / n;
      return value;
    }
    value = (value! * (n - 1) + tr) / n;
    return value;
  });
}

export function stdev(values: number[], n: number): (number | null)[] {
  const mean = sma(values, n);
  return values.map((_, i) => {
    const m = mean[i];
    if (m == null) return null;
    let s = 0;
    for (let k = i - n + 1; k <= i; k++) s += (values[k]! - m) ** 2;
    return Math.sqrt(s / n);
  });
}

function line(times: number[], values: (number | null)[]): { time: number; value: number }[] {
  return values.flatMap((v, i) => (v == null ? [] : [{ time: times[i]!, value: v }]));
}

// ---- formatting ---------------------------------------------------------------------------

function ctx(input: { symbol?: SymbolInfo }) {
  const s = input.symbol;
  const tick = s?.tick_size ?? 0.01;
  const digits = pricePrecision(tick);
  const pointValue = s?.point_value ?? 1;
  const crypto = s?.commission_model === "percent";
  const unit = crypto ? `1 ${s?.symbol ?? "coin"}` : "1 contract";
  return {
    tick, digits, pointValue, crypto, unit, name: s?.symbol ?? "this market",
    price: (p: number) => p.toFixed(digits),
    points: (p: number) => `${Number(p.toFixed(digits)).toLocaleString("en-US", { maximumFractionDigits: digits })} point${Math.abs(p) === 1 ? "" : "s"}`,
    usd: (v: number) => `$${Math.abs(v) >= 100 ? Math.round(v).toLocaleString("en-US") : v.toFixed(2)}`,
    round: (p: number) => Math.round(p / tick) * tick,
  };
}

const complete = (bars: Bar[]) => bars.filter((b) => !b.provisional);
const empty = (note: string): DemoResult => ({ annotations: EMPTY, notes: [note], ok: false });
const result = (a: Partial<Annotations>, notes: string[]): DemoResult => ({ annotations: { ...EMPTY, ...a }, notes, ok: true });

/** Groups of bar indexes, one per trading day (CME days end at the daily break; crypto at 00:00 UTC). */
export function tradingDays(bars: { time: number }[], interval: string, alwaysOpen: boolean): number[][] {
  const groups: number[][] = [];
  const step = SECONDS[interval] ?? 300;
  bars.forEach((b, i) => {
    const prev = bars[i - 1];
    let fresh = !prev;
    if (prev) {
      if (interval === "1d") fresh = true;
      else if (alwaysOpen) fresh = Math.floor(b.time / 86400) !== Math.floor(prev.time / 86400);
      else fresh = b.time - prev.time > step + 1800;
    }
    if (fresh) groups.push([i]);
    else groups[groups.length - 1]!.push(i);
  });
  return groups;
}

/** The last run of consecutive regular-session bars: [first, last] indexes. */
function lastRthRun(bars: Bar[]): [number, number] | null {
  let end = -1;
  for (let i = bars.length - 1; i >= 0; i--) if (bars[i]!.session === "rth") { end = i; break; }
  if (end < 0) return null;
  let start = end;
  while (start > 0 && bars[start - 1]!.session === "rth" && bars[start]!.time - bars[start - 1]!.time <= 3600) start--;
  return [start, end];
}

// ---- candle demos -------------------------------------------------------------------------

type CandleDemo = (input: CandleInput) => DemoResult;

const lastPrice: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  const last = bars[bars.length - 1], first = bars[0];
  if (!last || !first) return empty("No bars loaded yet.");
  const hi = Math.max(...bars.map((b) => b.high)), lo = Math.min(...bars.map((b) => b.low));
  const change = last.close - first.open;
  return result({
    lines: [
      { price: last.close, title: "Latest close", tone: "accent" },
      { price: hi, title: "Highest on screen", tone: "up", dashed: true },
      { price: lo, title: "Lowest on screen", tone: "down", dashed: true },
    ],
  }, [
    `${input.symbol?.name ?? c.name}: the latest complete bar closed at ${c.price(last.close)} (${formatFull(last.time, input.zone)}).`,
    `Over the ${bars.length.toLocaleString("en-US")} bars loaded, the price ranged from ${c.price(lo)} to ${c.price(hi)}: ${c.points(hi - lo)}, ` +
      `worth ${c.usd((hi - lo) * c.pointValue)} for ${c.unit}.`,
    `From the first bar's open to now it moved ${change >= 0 ? "up" : "down"} ${c.points(Math.abs(change))} (${((change / first.open) * 100).toFixed(2)}%).`,
  ]);
};

const tickRuler: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  const last = bars[bars.length - 1];
  if (!last || !input.symbol) return empty("No bars loaded yet.");
  const s = input.symbol;
  const range = last.high - last.low;
  return result({
    lines: [
      { price: last.close, title: "Close", tone: "accent" },
      { price: last.close + s.tick_size, title: `+1 tick = $${s.tick_value}`, tone: "up", dashed: true },
      { price: last.close + 1, title: `+1 point = $${s.point_value}`, tone: "orange", dashed: true },
    ],
    focus: { from: bars[Math.max(0, bars.length - 40)]!.time, to: last.time },
  }, [
    `${s.symbol} moves in steps of ${s.tick_size} (one tick). Each tick is worth $${s.tick_value} for ${c.unit}; one full point is ${1 / s.tick_size} ticks, worth $${s.point_value}.`,
    `The latest bar's range was ${c.points(range)} = ${Math.round(range / s.tick_size).toLocaleString("en-US")} ticks = ${c.usd(range * s.point_value)} for ${c.unit}.`,
    c.crypto ? `Crypto quantities can be fractions: 0.01 ${s.symbol} would gain or lose 1% of these amounts.` :
      `Futures trade in whole contracts, so these are the smallest amounts one contract can win or lose per step.`,
  ]);
};

/** A recent, typical-looking candle: a clear body, both wicks visible, not hidden at the right edge. */
function clearCandle(bars: Bar[]): number {
  const ranges = bars.slice(-100).map((b) => b.high - b.low).sort((a, b) => a - b);
  const median = ranges[Math.floor(ranges.length / 2)] ?? 0;
  for (let i = bars.length - 4; i >= Math.max(0, bars.length - 120); i--) {
    const b = bars[i]!;
    const range = b.high - b.low;
    if (range <= 0 || range < median) continue;
    const body = Math.abs(b.close - b.open);
    const upper = b.high - Math.max(b.open, b.close), lower = Math.min(b.open, b.close) - b.low;
    if (body >= 0.4 * range && body <= 0.8 * range && upper >= 0.1 * range && lower >= 0.1 * range) return i;
  }
  for (let i = bars.length - 1; i >= Math.max(0, bars.length - 60); i--) {
    const b = bars[i]!;
    if (b.high > b.low && Math.abs(b.close - b.open) >= 0.45 * (b.high - b.low)) return i;
  }
  return bars.length - 1;
}

const candleAnatomy: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  if (!bars.length) return empty("No bars loaded yet.");
  const i = clearCandle(bars);
  const b = bars[i]!;
  const up = b.close >= b.open;
  return result({
    markers: [
      { time: b.time, position: "price", price: b.open, shape: "circle", tone: "text", text: `Open ${c.price(b.open)}` },
      { time: b.time, position: "price", price: b.close, shape: "circle", tone: up ? "up" : "down", text: `Close ${c.price(b.close)}` },
      { time: b.time, position: "above", shape: "arrowDown", tone: "accent", text: `High ${c.price(b.high)}` },
      { time: b.time, position: "below", shape: "arrowUp", tone: "accent", text: `Low ${c.price(b.low)}` },
    ],
    bands: [{ from: b.time, to: b.time, tone: "accent" }],
    focus: { from: bars[Math.max(0, i - 30)]!.time, to: bars[Math.min(bars.length - 1, i + 10)]!.time },
  }, [
    `The highlighted ${input.interval} candle (${formatFull(b.time, input.zone)}) opened at ${c.price(b.open)} and closed at ${c.price(b.close)}: ` +
      `a ${up ? "green (rising)" : "red (falling)"} candle, because it closed ${up ? "above" : "below"} its open.`,
    `Its body (open to close) is ${c.points(Math.abs(b.close - b.open))}. The wicks reach the high, ${c.price(b.high)}, and the low, ${c.price(b.low)}: ` +
      `prices that traded but did not hold until the close.`,
    `Upper wick ${c.points(b.high - Math.max(b.open, b.close))}, lower wick ${c.points(Math.min(b.open, b.close) - b.low)}.`,
  ]);
};

const wicks: CandleDemo = (input) => {
  const bars = complete(input.bars).slice(-300);
  const c = ctx(input);
  if (bars.length < 5) return empty("Too few bars on screen.");
  let up = 0, down = 0;
  bars.forEach((b, i) => {
    const u = b.high - Math.max(b.open, b.close), d = Math.min(b.open, b.close) - b.low;
    if (u > bars[up]!.high - Math.max(bars[up]!.open, bars[up]!.close)) up = i;
    if (d > Math.min(bars[down]!.open, bars[down]!.close) - bars[down]!.low) down = i;
  });
  const bu = bars[up]!, bd = bars[down]!;
  const uw = bu.high - Math.max(bu.open, bu.close), dw = Math.min(bd.open, bd.close) - bd.low;
  return result({
    markers: [
      { time: bu.time, position: "above", shape: "arrowDown", tone: "down", text: `Upper wick ${c.points(uw)}` },
      { time: bd.time, position: "below", shape: "arrowUp", tone: "up", text: `Lower wick ${c.points(dw)}` },
    ],
    bands: [{ from: bu.time, to: bu.time, tone: "down" }, { from: bd.time, to: bd.time, tone: "up" }],
  }, [
    `Longest upper wick in the last ${bars.length} bars: ${c.points(uw)} (${formatFull(bu.time, input.zone)}). Buyers pushed up to ${c.price(bu.high)}, ` +
      `but the bar closed ${c.points(bu.high - bu.close)} lower: higher prices were rejected.`,
    `Longest lower wick: ${c.points(dw)} (${formatFull(bd.time, input.zone)}). Sellers reached ${c.price(bd.low)}, then the price recovered by the close.`,
    "A long wick alone is not a signal: test whether such bars were followed by anything (Research window).",
  ]);
};

const hourIn5m: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  const step = SECONDS[input.interval] ?? 300;
  if (step >= 3600) return empty("This demo needs bars shorter than one hour (choose 5m).");
  const expected = 3600 / step;
  const last = bars[bars.length - 1];
  if (!last) return empty("No bars loaded yet.");
  for (let h = Math.floor(last.time / 3600) * 3600; h > last.time - 86400 * 4; h -= 3600) {
    const inHour = bars.filter((b) => b.time >= h && b.time < h + 3600);
    if (inHour.length < expected * 0.8 || inHour[inHour.length - 1]!.time !== h + 3600 - step) continue;
    const o = inHour[0]!.open, cl = inHour[inHour.length - 1]!.close;
    const hi = Math.max(...inHour.map((b) => b.high)), lo = Math.min(...inHour.map((b) => b.low));
    return result({
      bands: [{ from: inHour[0]!.time, to: inHour[inHour.length - 1]!.time, tone: "accent" }],
      lines: [{ price: hi, title: "Hour high", tone: "up", dashed: true }, { price: lo, title: "Hour low", tone: "down", dashed: true }],
      focus: { from: h - 3600 * 2, to: h + 3600 * 2 },
    }, [
      `The shaded hour (${formatFull(h, input.zone)}) holds ${inHour.length} ${input.interval} candles.`,
      `One 1-hour candle would show only four numbers: open ${c.price(o)} (the first bar's open), high ${c.price(hi)}, low ${c.price(lo)}, ` +
        `close ${c.price(cl)} (the last bar's close).`,
      `What the hourly candle hides is the path: ${inHour.filter((b) => b.close >= b.open).length} of these ${inHour.length} smaller bars rose. ` +
        "Switch to 1h with the timeframe buttons to see the same hour as one candle.",
    ]);
  }
  return empty("No complete hour found in the last days of data.");
};

/** Crypto never closes (D-093): show the last full UTC day and when in the day trading is busiest. */
function cryptoDay(input: CandleInput, bars: Bar[]): DemoResult {
  const c = ctx(input);
  const step = SECONDS[input.interval] ?? 300;
  if (step >= 86400) return empty("Choose an intraday timeframe (for example 15m) to see the UTC day.");
  const groups = tradingDays(bars, input.interval, true).filter((g) => g.length * step >= 86400 * 0.9);
  const day = groups[groups.length - 1];
  if (!day) return empty("No complete UTC day on screen: choose a longer range.");
  const dayBars = day.map((i) => bars[i]!);
  const byHour = new Array(24).fill(0) as number[];
  const count = new Array(24).fill(0) as number[];
  for (const b of bars) { const h = new Date(b.time * 1000).getUTCHours(); byHour[h]! += b.volume; count[h]! += 1; }
  const avg = byHour.map((v, h) => (count[h] ? v / count[h]! : 0));
  const busiest = avg.indexOf(Math.max(...avg)), quietest = avg.indexOf(Math.min(...avg.filter((v) => v > 0)));
  const hi = Math.max(...dayBars.map((b) => b.high)), lo = Math.min(...dayBars.map((b) => b.low));
  const first = dayBars[0]!, last = dayBars[dayBars.length - 1]!;
  return result({
    bands: [{ from: first.time, to: last.time, tone: "accent" }],
    markers: [
      { time: first.time, position: "below", shape: "arrowUp", tone: "accent", text: "00:00 UTC: the day starts" },
      { time: last.time, position: "above", shape: "arrowDown", tone: "accent", text: "24:00 UTC" },
    ],
    focus: { from: first.time - 6 * 3600, to: last.time },
  }, [
    `${input.symbol?.symbol ?? "Crypto"} never closes: there are no sessions, gaps or weekends. The shaded block is the last full UTC day (${formatFull(first.time, input.zone)} onward), Binance's definition of a day.`,
    `That day ranged ${c.points(hi - lo)} (${c.price(lo)} to ${c.price(hi)}), from an open of ${c.price(first.open)} to a close of ${c.price(last.close)}.`,
    `Over the bars loaded, the busiest hour was ${String(busiest).padStart(2, "0")}:00 UTC and the quietest ${String(quietest).padStart(2, "0")}:00 UTC (average volume ${(avg[busiest]! / Math.max(1e-9, avg[quietest]!)).toFixed(1)}× as high): activity still follows the world's working hours.`,
  ]);
}

const sessions: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  if (input.symbol?.always_open) return cryptoDay(input, bars);
  const run = lastRthRun(bars);
  if (!run) return empty("No regular-hours bars on screen: choose a longer range.");
  const [s, e] = run;
  const rth = bars.slice(s, e + 1);
  let k = s - 1;
  while (k >= 0 && bars[k]!.session !== "rth" && bars[s]!.time - bars[k]!.time < 86400) k--;
  const overnight = bars.slice(k + 1, s);
  const range = (xs: Bar[]) => (xs.length ? Math.max(...xs.map((b) => b.high)) - Math.min(...xs.map((b) => b.low)) : 0);
  const vol = (xs: Bar[]) => xs.reduce((sum, b) => sum + b.volume, 0);
  const share = vol(rth) / Math.max(1, vol(rth) + vol(overnight));
  return result({
    bands: [{ from: rth[0]!.time, to: rth[rth.length - 1]!.time, tone: "accent" }],
    markers: [
      { time: rth[0]!.time, position: "below", shape: "arrowUp", tone: "accent", text: "Regular session opens 08:30 CT" },
      { time: rth[rth.length - 1]!.time, position: "above", shape: "arrowDown", tone: "accent", text: "Closes 15:00 CT" },
    ],
    focus: { from: (overnight[0] ?? rth[0]!).time, to: rth[rth.length - 1]!.time },
  }, [
    `Shaded: the last regular session, ${formatFull(rth[0]!.time, input.zone)} onward (${rth.length} bars). The faintly tinted bars around it are overnight (ETH).`,
    `Regular-hours range: ${c.points(range(rth))}. The overnight part of the same trading day before it: ${c.points(range(overnight))}.`,
    overnight.length ? `${(share * 100).toFixed(0)}% of that trading day's volume so far traded in regular hours, in about a quarter of the clock time.` :
      "The overnight bars before this session are not on screen.",
  ]);
};

const volumeSpikes: CandleDemo = (input) => {
  const bars = complete(input.bars).slice(-300);
  if (bars.length < 20) return empty("Too few bars on screen.");
  const avg = bars.reduce((s, b) => s + b.volume, 0) / bars.length;
  const top = [...bars.keys()].sort((a, b) => bars[b]!.volume - bars[a]!.volume).slice(0, 3);
  return result({
    markers: top.map((i, rank) => ({ time: bars[i]!.time, position: "above" as const, shape: "arrowDown" as const, tone: "orange" as Tone,
      text: `#${rank + 1}: ${(bars[i]!.volume / avg).toFixed(1)}× average volume` })),
    bands: top.map((i) => ({ from: bars[i]!.time, to: bars[i]!.time, tone: "orange" as Tone })),
  }, [
    `Average volume over the last ${bars.length} bars: ${Math.round(avg).toLocaleString("en-US")} per bar.`,
    `The three busiest bars traded ${top.map((i) => `${(bars[i]!.volume / avg).toFixed(1)}×`).join(", ")} that average. ` +
      "Look at the volume pane under the price: the same bars stand out there.",
    "Spikes often come at the session open and close, and around scheduled news.",
  ]);
};

const provisional: CandleDemo = (input) => {
  const bar = [...input.bars].reverse().find((b) => b.provisional);
  const c = ctx(input);
  if (!bar) {
    return result({}, ["No provisional bar right now: the market is closed, the current period just ended, or this timeframe is built only from finished bars.",
      "During trading hours on 1h or longer bars, the period still in progress appears faded."]);
  }
  const end = bar.time + (SECONDS[input.interval] ?? 3600);
  return result({
    markers: [{ time: bar.time, position: "above", shape: "arrowDown", tone: "neutral", text: "Provisional: still forming" }],
    bands: [{ from: bar.time, to: bar.time, tone: "neutral" }],
  }, [
    `The faded candle (${formatFull(bar.time, input.zone)}) is still forming. So far: open ${c.price(bar.open)}, last ${c.price(bar.close)}.`,
    `It is built from finished shorter bars and becomes a normal candle after ${formatFull(end, input.zone)}.`,
    "It is for looking only: backtests never use a bar that has not finished.",
  ]);
};

const rolls: CandleDemo = (input) => {
  const c = ctx(input);
  const events = [
    ...(input.rolls ?? []).map((r) => ({ t: Date.parse(r.switch_at_utc) / 1000,
      text: `Roll ${r.from_contract}→${r.to_contract}: older prices shifted by ${r.adjustment_points >= 0 ? "+" : ""}${r.adjustment_points} points (back-adjusted), so there is no fake jump.` })),
    ...(input.observed ?? []).map((r) => ({ t: Date.parse(r.first_bar_utc) / 1000,
      text: `Yahoo switched ${r.from_contract}→${r.to_contract} here: the ~${r.approx_gap_points}-point jump is NOT a real move; nobody holding a contract saw it.` })),
  ].sort((a, b) => a.t - b.t);
  const latest = events[events.length - 1];
  const bars = input.bars;
  if (!latest || !bars.length) return empty(`No roll in this window for ${c.name}. Rolls happen every three months on ES, NQ, YM and RTY; crypto perpetuals never roll.`);
  const near = bars.findIndex((b) => b.time >= latest.t);
  const i = near < 0 ? bars.length - 1 : near;
  return result({
    bands: [{ from: bars[i]!.time, to: bars[i]!.time, tone: "orange" }],
    focus: { from: bars[Math.max(0, i - 25)]!.time, to: bars[Math.min(bars.length - 1, i + 25)]!.time },
  }, [`${formatFull(bars[i]!.time, input.zone)}: ${latest.text}`, "The arrow above the bar is the chart's own roll marker."]);
};

function roundTripPoints(input: CandleInput, price: number): { points: number; usd: number; detail: string } {
  const s = input.symbol;
  const e = input.execution;
  const c = ctx(input);
  const slipTicks = e?.slippage_ticks ?? 1;
  if (!s) return { points: 0, usd: 0, detail: "" };
  const slippage = 2 * slipTicks * s.tick_size;
  if (s.commission_model === "percent") {
    const rate = e?.commission_rate_per_side ?? s.commission_rate_per_side;
    const commission = 2 * rate * price;
    return { points: commission + slippage, usd: commission + slippage,
      detail: `commission ${(rate * 100).toFixed(3)}% each way (${c.usd(commission)} per coin at this price) plus ${slipTicks} tick of slippage each way` };
  }
  const perSide = e?.commission_per_contract_per_side ?? 3.5;
  const usd = 2 * perSide + slippage * s.point_value;
  return { points: usd / s.point_value, usd,
    detail: `$${perSide.toFixed(2)} commission each way plus ${slipTicks} tick ($${(slipTicks * s.tick_value).toFixed(2)}) of slippage each way` };
}

const costRuler: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  const last = bars[bars.length - 1];
  if (!last || !input.symbol) return empty("No bars loaded yet.");
  const cost = roundTripPoints(input, last.close);
  const recent = bars.slice(-100);
  const ranges = recent.map((b) => b.high - b.low).sort((a, b) => a - b);
  const median = ranges[Math.floor(ranges.length / 2)] ?? 0;
  return result({
    lines: [
      { price: last.close, title: "Entry", tone: "accent" },
      { price: c.round(last.close + cost.points), title: "Break-even (long)", tone: "down", dashed: true },
      { price: c.round(last.close - cost.points), title: "Break-even (short)", tone: "down", dashed: true },
    ],
    focus: { from: bars[Math.max(0, bars.length - 50)]!.time, to: last.time },
  }, [
    `One round trip on ${c.name} costs about ${c.usd(cost.usd)} for ${c.unit}: ${cost.detail}.`,
    `That is ${c.points(cost.points)}: a trade entered at the close must move that far just to break even (dashed lines).`,
    `The median ${input.interval} bar over the last ${recent.length} bars spans ${c.points(median)}, so costs equal ${median > 0 ? ((cost.points / median) * 100).toFixed(0) : "?"}% of a typical bar. ` +
      "The shorter the timeframe, the larger that share.",
  ]);
};

function exampleTrade(input: CandleInput) {
  const bars = complete(input.bars);
  const c = ctx(input);
  const last = bars[bars.length - 1];
  const a = atr(bars, 14)[bars.length - 1];
  if (!last || a == null || !input.symbol) return null;
  const entry = last.close;
  const stop = c.round(entry - 1.5 * a);
  const risk = entry - stop;
  const target = c.round(entry + 2 * risk);
  return { bars, c, last, a, entry, stop, risk, target };
}

const rMultiple: CandleDemo = (input) => {
  const t = exampleTrade(input);
  if (!t) return empty("Not enough bars to measure the ATR (14 needed).");
  const { bars, c, last, entry, stop, risk, target, a } = t;
  const startT = bars[Math.max(0, bars.length - 12)]!.time;
  return result({
    lines: [
      { price: entry, title: "Entry (example)", tone: "accent" },
      { price: stop, title: "Stop  -1R", tone: "down" },
      { price: target, title: "Target +2R", tone: "up" },
    ],
    zones: [
      { from: startT, to: last.time, top: entry, bottom: stop, tone: "down" },
      { from: startT, to: last.time, top: target, bottom: entry, tone: "up" },
    ],
    focus: { from: bars[Math.max(0, bars.length - 60)]!.time, to: last.time },
  }, [
    `Example only, not a recommendation: a long at the latest close, ${c.price(entry)}, with the stop 1.5 × ATR(14) below (ATR ${c.points(a)}): ${c.price(stop)}.`,
    `1R = the distance to the stop = ${c.points(risk)} = ${c.usd(risk * c.pointValue)} for ${c.unit}. The 2R target is ${c.price(target)}, ${c.usd(2 * risk * c.pointValue)} away.`,
    "With a 2R target, the trade pays off on average if it wins more than one time in three (before costs).",
  ]);
};

const sizing: CandleDemo = (input) => {
  const t = exampleTrade(input);
  if (!t) return empty("Not enough bars to measure the ATR (14 needed).");
  const { bars, c, last, entry, stop, risk } = t;
  const capital = input.execution?.initial_capital ?? STANDARD_CAPITAL;
  const budget = capital * 0.01;
  const perUnit = risk * c.pointValue;
  const step = input.symbol?.quantity_step ?? 1;
  const qty = Math.floor(budget / perUnit / step) * step;
  const qtyText = c.crypto ? `${qty.toFixed(3)} ${c.name}` : `${qty} contract${qty === 1 ? "" : "s"}`;
  return result({
    lines: [
      { price: entry, title: "Entry (example)", tone: "accent" },
      { price: stop, title: "Stop", tone: "down" },
    ],
    zones: [{ from: bars[Math.max(0, bars.length - 12)]!.time, to: last.time, top: entry, bottom: stop, tone: "down" }],
    focus: { from: bars[Math.max(0, bars.length - 60)]!.time, to: last.time },
  }, [
    `Risking 1% of a ${c.usd(capital)} account means at most ${c.usd(budget)} lost if the stop is hit.`,
    `This stop is ${c.points(risk)} away, so ${c.unit} risks ${c.usd(perUnit)}. ${c.usd(budget)} ÷ ${c.usd(perUnit)} → ${qtyText}` +
      (qty <= 0 ? ": even one unit risks too much, so the backtester would skip this trade." : "."),
    "A wider stop means a smaller position, a tighter stop a bigger one: the money at risk stays the same.",
  ]);
};

const priceDrawdown: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  if (bars.length < 3) return empty("Too few bars on screen.");
  let peak = 0, bestPeak = 0, bestTrough = 0, worst = 0;
  bars.forEach((b, i) => {
    if (b.high > bars[peak]!.high) peak = i;
    const dd = (b.low - bars[peak]!.high) / bars[peak]!.high;
    if (dd < worst) { worst = dd; bestPeak = peak; bestTrough = i; }
  });
  const p = bars[bestPeak]!, t = bars[bestTrough]!;
  return result({
    markers: [
      { time: p.time, position: "above", shape: "arrowDown", tone: "up", text: `Peak ${c.price(p.high)}` },
      { time: t.time, position: "below", shape: "arrowUp", tone: "down", text: `Trough ${c.price(t.low)}` },
    ],
    zones: [{ from: p.time, to: t.time, top: p.high, bottom: t.low, tone: "down" }],
    focus: { from: bars[Math.max(0, bestPeak - 20)]!.time, to: bars[Math.min(bars.length - 1, bestTrough + 20)]!.time },
  }, [
    `The deepest fall on screen: from ${c.price(p.high)} (${formatFull(p.time, input.zone)}) to ${c.price(t.low)} (${formatFull(t.time, input.zone)}).`,
    `That is ${c.points(p.high - t.low)} or ${(worst * 100).toFixed(2)}%: ${c.usd((p.high - t.low) * c.pointValue)} for ${c.unit} held through it.`,
    "An account's drawdown is measured the same way, on its equity curve instead of the price.",
  ]);
};

function crosses(fast: (number | null)[], slow: (number | null)[]): { i: number; up: boolean }[] {
  const out: { i: number; up: boolean }[] = [];
  for (let i = 1; i < fast.length; i++) {
    const f0 = fast[i - 1], s0 = slow[i - 1], f1 = fast[i], s1 = slow[i];
    if (f0 == null || s0 == null || f1 == null || s1 == null) continue;
    if (f0 <= s0 && f1 > s1) out.push({ i, up: true });
    if (f0 >= s0 && f1 < s1) out.push({ i, up: false });
  }
  return out;
}

const nextBarFill: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  const closes = bars.map((b) => b.close);
  const fast = sma(closes, 10), slow = sma(closes, 30);
  const x = crosses(fast, slow).filter((k) => k.i < bars.length - 1).pop();
  if (!x) return empty("No crossover in this data yet: choose a longer range.");
  const d = bars[x.i]!, f = bars[x.i + 1]!;
  const times = bars.map((b) => b.time);
  return result({
    overlays: [
      { title: "SMA 10", tone: "accent", points: line(times, fast) },
      { title: "SMA 30", tone: "orange", points: line(times, slow) },
    ],
    markers: [
      { time: d.time, position: x.up ? "below" : "above", shape: "circle", tone: "accent", text: `Decision at close ${c.price(d.close)}` },
      { time: f.time, position: x.up ? "below" : "above", shape: x.up ? "arrowUp" : "arrowDown", tone: x.up ? "up" : "down",
        text: `Filled at next open ${c.price(f.open)}` },
    ],
    focus: { from: bars[Math.max(0, x.i - 30)]!.time, to: bars[Math.min(bars.length - 1, x.i + 15)]!.time },
  }, [
    `The 10-bar average crossed ${x.up ? "above" : "below"} the 30-bar average on the bar closing at ${c.price(d.close)} (${formatFull(d.time, input.zone)}).`,
    `Only after that bar has finished is the crossover known. The earliest honest fill is the next bar's open, ${c.price(f.open)}` +
      `${input.execution ? `, plus ${input.execution.slippage_ticks} tick of slippage` : ""}.`,
    `Filling at the decision bar's close instead would ${Math.abs(f.open - d.close) < c.tick / 2 ? "happen to give the same price here, but in general it" : `be ${c.points(Math.abs(f.open - d.close))} different here; it`} uses a price that was gone by the time you knew. That is look-ahead.`,
  ]);
};

const maCross: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  if (bars.length < 60) return empty("Too few bars for a 50-bar average.");
  const closes = bars.map((b) => b.close);
  const fast = sma(closes, 20), slow = sma(closes, 50);
  const times = bars.map((b) => b.time);
  const all = crosses(fast, slow).slice(-12);
  const last = bars[bars.length - 1]!;
  const f = fast[fast.length - 1]!, s = slow[slow.length - 1]!;
  return result({
    overlays: [
      { title: "SMA 20", tone: "accent", points: line(times, fast) },
      { title: "SMA 50", tone: "orange", points: line(times, slow) },
    ],
    markers: all.map((k) => ({ time: bars[k.i]!.time, position: k.up ? "below" as const : "above" as const,
      shape: k.up ? "arrowUp" as const : "arrowDown" as const, tone: (k.up ? "up" : "down") as Tone, text: k.up ? "Cross up" : "Cross down" })),
  }, [
    `Purple: the average close of the last 20 bars. Pink: of the last 50. Now: ${c.price(f)} versus ${c.price(s)}, so the short average is ${f > s ? "above" : "below"} the long one.`,
    `${all.length} crossovers are marked. In a trend they are few; in a sideways market they come often and many reverse quickly ("whipsaws").`,
    `Latest close ${c.price(last.close)} is ${last.close > s ? "above" : "below"} the 50-bar average.`,
  ]);
};

const maTypes: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  if (bars.length < 30) return empty("Too few bars on screen.");
  const closes = bars.map((b) => b.close);
  const times = bars.map((b) => b.time);
  const s = sma(closes, 20), e = ema(closes, 20);
  return result({
    overlays: [
      { title: "SMA 20", tone: "accent", points: line(times, s) },
      { title: "EMA 20", tone: "orange", points: line(times, e) },
    ],
  }, [
    `Purple is the simple average (every one of the last 20 closes counts equally); pink is the exponential average (recent closes count more).`,
    `Now: SMA ${c.price(s[s.length - 1]!)}, EMA ${c.price(e[e.length - 1]!)}. After a sharp move the exponential one turns first: it reacts faster, and also gets fooled more often.`,
  ]);
};

const rsiExtremes: CandleDemo = (input) => {
  const bars = complete(input.bars).slice(-400);
  if (bars.length < 30) return empty("Too few bars on screen.");
  const r = rsi(bars.map((b) => b.close), 14);
  const markers: DemoMarker[] = [];
  let state: "low" | "high" | null = null;
  r.forEach((v, i) => {
    if (v == null) return;
    const now = v < 30 ? "low" : v > 70 ? "high" : null;
    if (now && now !== state) {
      markers.push({ time: bars[i]!.time, position: now === "low" ? "below" : "above", shape: now === "low" ? "arrowUp" : "arrowDown",
        tone: now === "low" ? "up" : "down", text: `RSI ${v.toFixed(0)}` });
    }
    state = now;
  });
  const current = r[r.length - 1]!;
  return result({ markers: markers.slice(-16) }, [
    `The 14-bar RSI compares recent gains with recent losses on a 0 to 100 scale. It is ${current.toFixed(1)} now.`,
    `Marked: the first bar of each stretch below 30 ("oversold", green) or above 70 ("overbought", red), ${markers.length} in the last ${bars.length} bars.`,
    "In strong trends RSI can stay above 70 or below 30 for a long time: extreme does not mean about to reverse.",
  ]);
};

const bollinger: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  if (bars.length < 30) return empty("Too few bars on screen.");
  const closes = bars.map((b) => b.close);
  const times = bars.map((b) => b.time);
  const mid = sma(closes, 20), sd = stdev(closes, 20);
  const upper = mid.map((m, i) => (m == null ? null : m + 2 * sd[i]!));
  const lower = mid.map((m, i) => (m == null ? null : m - 2 * sd[i]!));
  const outside = bars.flatMap((b, i) => (upper[i] != null && (b.close > upper[i]! || b.close < lower[i]!) ? [i] : [])).slice(-20);
  const n = bars.length - 1;
  return result({
    overlays: [
      { title: "Upper band", tone: "orange", points: line(times, upper), dashed: true },
      { title: "SMA 20", tone: "accent", points: line(times, mid) },
      { title: "Lower band", tone: "orange", points: line(times, lower), dashed: true },
    ],
    markers: outside.map((i) => ({ time: bars[i]!.time, position: bars[i]!.close > upper[i]! ? "above" as const : "below" as const,
      shape: "circle" as const, tone: "neutral" as Tone, text: "" })),
  }, [
    `Middle line: 20-bar average. Bands: 2 standard deviations above and below it, now ${c.price(upper[n]!)} and ${c.price(lower[n]!)} (${c.points(upper[n]! - lower[n]!)} apart).`,
    `Grey dots mark closes outside the bands (${outside.length} recent ones). The bands widen when the market gets more volatile and narrow when it calms down.`,
  ]);
};

const atrDemo: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  const a = atr(bars, 14)[bars.length - 1];
  const last = bars[bars.length - 1];
  if (a == null || !last) return empty("Not enough bars to measure the ATR (14 needed).");
  return result({
    lines: [
      { price: c.round(last.close + a), title: "+1 ATR", tone: "orange", dashed: true },
      { price: last.close, title: "Close", tone: "accent" },
      { price: c.round(last.close - a), title: "-1 ATR", tone: "orange", dashed: true },
    ],
    focus: { from: bars[Math.max(0, bars.length - 60)]!.time, to: last.time },
  }, [
    `ATR(14) on ${input.interval} bars: ${c.points(a)}, worth ${c.usd(a * c.pointValue)} for ${c.unit}. It is how far one bar typically travels, gaps included.`,
    "Stops measured in ATR adapt to the market: in a calm week a 2-ATR stop is close, in a wild week it is far, and position sizing shrinks to match.",
  ]);
};

const vwapDemo: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  if (bars.length < 5) return empty("Too few bars on screen.");
  if (input.interval === "1d") return empty("VWAP restarts every day: choose an intraday timeframe such as 5m.");
  const groups = tradingDays(bars, input.interval, input.symbol?.always_open ?? false);
  const values: (number | null)[] = new Array(bars.length).fill(null);
  for (const g of groups) {
    let pv = 0, v = 0;
    for (const i of g) {
      const b = bars[i]!;
      pv += ((b.high + b.low + b.close) / 3) * b.volume;
      v += b.volume;
      values[i] = v > 0 ? pv / v : null;
    }
  }
  const segments = groups.map((g) => ({ title: "VWAP", tone: "accent" as Tone,
    points: g.flatMap((i) => (values[i] == null ? [] : [{ time: bars[i]!.time, value: values[i]! }])) }));
  const last = bars[bars.length - 1]!, vw = values[values.length - 1] ?? last.close;
  const today = groups[groups.length - 1]!;
  const above = today.filter((i) => bars[i]!.close > (values[i] ?? 0)).length;
  return result({
    overlays: segments.slice(-10),
    markers: groups.slice(-10).map((g) => ({ time: bars[g[0]!]!.time, position: "below" as const, shape: "square" as const, tone: "neutral" as Tone, text: "VWAP restarts" })),
  }, [
    `VWAP = the average price of everything traded today, each trade weighted by its size. Now ${c.price(vw)}; the latest close ${c.price(last.close)} is ${c.points(Math.abs(last.close - vw))} ${last.close >= vw ? "above" : "below"} it.`,
    `Today ${above} of ${today.length} bars closed above VWAP. Above VWAP, the average buyer today is in profit; below it, the average seller is.`,
    input.symbol?.always_open ? "For crypto the day restarts at 00:00 UTC." : "For CME futures the day restarts after the daily break (17:00 Chicago time).",
  ]);
};

const swings: CandleDemo = (input) => {
  const bars = complete(input.bars).slice(-250);
  const c = ctx(input);
  const k = 3;
  if (bars.length < 2 * k + 5) return empty("Too few bars on screen.");
  const markers: DemoMarker[] = [];
  let lastHigh: number | null = null, lastLow: number | null = null;
  for (let i = k; i < bars.length - k; i++) {
    const b = bars[i]!;
    const left = bars.slice(i - k, i), right = bars.slice(i + 1, i + 1 + k);
    if (left.every((x) => b.high > x.high) && right.every((x) => b.high >= x.high)) {
      const label = lastHigh === null ? "SH" : b.high > lastHigh ? "HH" : "LH";
      markers.push({ time: b.time, position: "above", shape: "arrowDown", tone: label === "HH" ? "up" : label === "LH" ? "down" : "neutral", text: label });
      lastHigh = b.high;
    }
    if (left.every((x) => b.low < x.low) && right.every((x) => b.low <= x.low)) {
      const label = lastLow === null ? "SL" : b.low > lastLow ? "HL" : "LL";
      markers.push({ time: b.time, position: "below", shape: "arrowUp", tone: label === "HL" ? "up" : label === "LL" ? "down" : "neutral", text: label });
      lastLow = b.low;
    }
  }
  const recent = markers.slice(-14);
  const highs = recent.filter((m) => m.position === "above").slice(-2).map((m) => m.text);
  const lows = recent.filter((m) => m.position === "below").slice(-2).map((m) => m.text);
  const lastHighLabel = highs[highs.length - 1], lastLowLabel = lows[lows.length - 1];
  const trend = lastHighLabel === "HH" && lastLowLabel === "HL" ? "an uptrend (a higher high and a higher low)"
    : lastHighLabel === "LH" && lastLowLabel === "LL" ? "a downtrend (a lower high and a lower low)"
    : "no clean trend: the latest high and low disagree, typical of a range or a turning point";
  return result({ markers: recent }, [
    `A swing high is a bar whose high beats the ${k} bars on each side; a swing low, the same for lows. Each is only confirmed ${k} bars later.`,
    `The last two swing highs read ${highs.join(" then ") || "none"}; the last two swing lows ${lows.join(" then ") || "none"}. The latest pair says ${trend}.`,
    `Last swing high ${lastHigh != null ? c.price(lastHigh) : "-"}, last swing low ${lastLow != null ? c.price(lastLow) : "-"}.`,
  ]);
};

const priorDay: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  if (input.interval === "1d") return empty("Choose an intraday timeframe (for example 15m) to see prior-day levels inside today.");
  const groups = tradingDays(bars, input.interval, input.symbol?.always_open ?? false);
  const today = groups[groups.length - 1], prev = groups[groups.length - 2];
  if (!today || !prev) return empty("Need at least two trading days on screen.");
  const pb = prev.map((i) => bars[i]!);
  const hi = Math.max(...pb.map((b) => b.high)), lo = Math.min(...pb.map((b) => b.low)), cl = pb[pb.length - 1]!.close;
  const open = bars[today[0]!]!.open;
  const last = bars[bars.length - 1]!;
  return result({
    lines: [
      { price: hi, title: "Prior-day high", tone: "up", dashed: true },
      { price: lo, title: "Prior-day low", tone: "down", dashed: true },
      { price: cl, title: "Prior-day close", tone: "neutral", dashed: true },
      { price: open, title: "Today's open", tone: "accent" },
    ],
    bands: [{ from: bars[prev[0]!]!.time, to: bars[prev[prev.length - 1]!]!.time, tone: "neutral" }],
    focus: { from: bars[prev[0]!]!.time, to: last.time },
  }, [
    `Shaded: the previous trading day. Its high ${c.price(hi)}, low ${c.price(lo)} and close ${c.price(cl)} are drawn across today.`,
    `Today opened ${c.points(Math.abs(open - cl))} ${open >= cl ? "above" : "below"} that close (a "gap" when it is large).`,
    `Now ${c.price(last.close)}: ${last.close > hi ? "above the prior-day high" : last.close < lo ? "below the prior-day low" : "inside the prior day's range"}. ` +
      "Many traders watch these levels, which is the only reason they might matter.",
  ]);
};

const openingRange: CandleDemo = (input) => {
  const bars = complete(input.bars);
  const c = ctx(input);
  let run: [number, number] | null;
  if (input.symbol?.always_open) {
    // Crypto (D-093): the "open" is 00:00 UTC, as in the builder's opening-range indicator.
    const days = tradingDays(bars, input.interval, true).filter((g) => g.length >= 6);
    const day = days[days.length - 1];
    run = day ? [day[0]!, day[day.length - 1]!] : null;
  } else run = lastRthRun(bars);
  if (!run) return empty("No complete day on screen: choose a longer range.");
  const [s, e] = run;
  const start = bars[s]!.time;
  const first = bars.slice(s, e + 1).filter((b) => b.time < start + 1800);
  const after = bars.slice(s + first.length, e + 1);
  const hi = Math.max(...first.map((b) => b.high)), lo = Math.min(...first.map((b) => b.low));
  const up = after.find((b) => b.close > hi), down = after.find((b) => b.close < lo);
  const firstBreak = up && (!down || up.time < down.time) ? { b: up, dir: "up" } : down ? { b: down, dir: "down" } : null;
  return result({
    bands: [{ from: first[0]!.time, to: first[first.length - 1]!.time, tone: "accent" }],
    lines: [{ price: hi, title: "Opening-range high", tone: "up", dashed: true }, { price: lo, title: "Opening-range low", tone: "down", dashed: true }],
    markers: firstBreak ? [{ time: firstBreak.b.time, position: firstBreak.dir === "up" ? "below" : "above",
      shape: firstBreak.dir === "up" ? "arrowUp" : "arrowDown", tone: firstBreak.dir === "up" ? "up" : "down", text: `First close ${firstBreak.dir === "up" ? "above" : "below"}` }] : [],
    focus: { from: bars[Math.max(0, s - 10)]!.time, to: bars[e]!.time },
  }, [
    `Shaded: the first 30 minutes of the ${input.symbol?.always_open ? "last UTC day (from 00:00 UTC)" : "last regular session"} (${formatFull(start, input.zone)}). Range ${c.price(lo)} to ${c.price(hi)}, ${c.points(hi - lo)}.`,
    firstBreak ? `The first close outside it was ${firstBreak.dir === "up" ? "above the high" : "below the low"} at ${formatFull(firstBreak.b.time, input.zone)}.`
      : "No bar closed outside the opening range in this session (so far).",
    "An opening-range breakout strategy enters on that first close outside, at the next bar's open. Whether that has an edge is for the backtester to say.",
  ]);
};

const gammaLevels: CandleDemo = (input) => result({}, [
  `The dashed lines are estimated gamma levels for ${input.symbol?.symbol ?? "this market"}, built from Deribit's options open interest (labelled ESTIMATE).`,
  "Call wall: the strike with the most call gamma. Put wall: the most put gamma. Zero gamma: where the estimated dealer hedging flips sign.",
  "They assume dealers are long calls and short puts. Nobody can observe that, so treat the lines as a rough map, not a signal.",
]);

const hvnLevels: CandleDemo = (input) => {
  const bars = complete(input.bars).slice(-300), c = ctx(input), p = volumeByPrice(bars, 300);
  if (bars.length < 50 || !p) return empty("Too few bars on screen.");
  const nodes = highVolumeNodes(bars, 300, 4), first = bars[0]!.time, last = bars[bars.length - 1]!;
  if (!nodes.length) return empty("The volume of these candles is spread evenly: no price stands out. Try another timeframe.");
  const strongest = nodes.reduce((a, b) => (b.volume > a.volume ? b : a));
  // The emptiest row between the highest and the lowest node.
  let gap: { price: number; volume: number } | null = null;
  p.volume.forEach((v, k) => { const at = (p.first + k + 0.5) * p.step; if (at < nodes[0]!.from && at > nodes[nodes.length - 1]!.to && (!gap || v < gap.volume)) gap = { price: at, volume: v }; });
  const empties = gap as { price: number; volume: number } | null, peak = Math.max(...p.volume);
  return result({
    zones: nodes.map((n) => ({ from: first, to: last.time, top: n.to, bottom: n.from, tone: "accent" as Tone })),
    lines: [...nodes.map((n) => ({ price: n.peak, title: `${compact(n.volume)}, ${(n.share * 100).toFixed(0)}%`, tone: "accent" as Tone })),
      ...(empties ? [{ price: empties.price, title: "Few trades", tone: "neutral" as Tone, dashed: true }] : [])],
  }, [
    `The last ${bars.length} candles have ${nodes.length === 1 ? "one busy area" : `${nodes.length} busy areas`}. The strongest, around ${c.price(strongest.peak)}, holds ${compact(strongest.volume)} ${c.name}: ${(strongest.share * 100).toFixed(0)}% of everything traded.`,
    empties ? `Between them, around ${c.price(empties.price)}, a row holds only ${((100 * empties.volume) / peak).toFixed(0)}% of the busiest row: the price crossed it quickly.` : "",
    "These candles have no trade prices inside them, so the volume at each price is an estimate.",
  ].filter(Boolean));
};

export const CANDLE_DEMOS: Record<string, CandleDemo> = {
  "last-price": lastPrice, "tick-ruler": tickRuler, "candle-anatomy": candleAnatomy, wicks, "hour-in-5m": hourIn5m,
  sessions, "volume-spikes": volumeSpikes, provisional, rolls, "cost-ruler": costRuler, "r-multiple": rMultiple, sizing,
  "price-drawdown": priceDrawdown, "next-bar-fill": nextBarFill, "ma-cross": maCross, "ma-types": maTypes,
  "rsi-extremes": rsiExtremes, bollinger, atr: atrDemo, vwap: vwapDemo, swings, "prior-day-levels": priorDay,
  "hvn-levels": hvnLevels, "opening-range": openingRange, "gamma-levels": gammaLevels,
};

// ---- footprint demos ----------------------------------------------------------------------

type FootprintDemo = (input: FootprintInput) => DemoResult;

const fpComplete = (bars: FootprintBar[]) => {
  const done = bars.filter((b) => b.complete);
  return done.length ? done : bars;
};

const fpAnatomy: FootprintDemo = (input) => {
  const bars = fpComplete(input.bars);
  const c = ctx(input);
  const b = bars[bars.length - 1];
  if (!b) return empty("The trades behind the last candles are still loading.");
  const poc = b.levels.find((l) => l.price === b.poc);
  const busiestAsk = [...b.levels].sort((x, y) => y.ask - x.ask)[0];
  return result({
    markers: [{ time: b.time, position: "price", price: b.poc + input.rowSize / 2, shape: "circle", tone: "accent", text: "POC" }],
    bands: [{ from: b.time, to: b.time, tone: "accent" }],
    focus: { from: bars[Math.max(0, bars.length - 6)]!.time, to: b.time },
  }, [
    `The highlighted bar (${formatFull(b.time, input.zone)}) has ${b.levels.length} rows of ${input.rowSize}. Each row shows bid × ask: volume sold by aggressive sellers × bought by aggressive buyers at that price.`,
    poc ? `Point of control (most volume): ${c.price(b.poc)}, with ${poc.bid.toLocaleString("en-US")} × ${poc.ask.toLocaleString("en-US")}.` : `Point of control: ${c.price(b.poc)}.`,
    `Bar delta = ask − bid = ${b.delta >= 0 ? "+" : ""}${b.delta.toLocaleString("en-US", { maximumFractionDigits: 3 })}: ${b.delta >= 0 ? "aggressive buyers" : "aggressive sellers"} won this bar. Volume ${b.volume.toLocaleString("en-US", { maximumFractionDigits: 3 })} from ${b.trades.toLocaleString("en-US")} trades.`,
    busiestAsk ? `Most aggressive buying happened at ${c.price(busiestAsk.price)} (${busiestAsk.ask.toLocaleString("en-US")} bought). Zoom in (scroll) until the numbers appear in the cells.` : "",
  ].filter(Boolean));
};

const fpDelta: FootprintDemo = (input) => {
  const bars = fpComplete(input.bars);
  if (bars.length < 3) return empty("The trades behind the last candles are still loading; this needs three of them.");
  const maxI = bars.reduce((m, b, i) => (b.delta > bars[m]!.delta ? i : m), 0);
  const minI = bars.reduce((m, b, i) => (b.delta < bars[m]!.delta ? i : m), 0);
  const first = bars[0]!, last = bars[bars.length - 1]!;
  const priceUp = last.close > first.open;
  const cdUp = last.cumulative_delta > first.cumulative_delta - first.delta;
  const fmt = (v: number) => `${v >= 0 ? "+" : ""}${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  return result({
    markers: [
      { time: bars[maxI]!.time, position: "price", price: bars[maxI]!.high, shape: "arrowDown", tone: "up", text: `Δ ${fmt(bars[maxI]!.delta)}` },
      { time: bars[minI]!.time, position: "price", price: bars[minI]!.low, shape: "arrowUp", tone: "down", text: `Δ ${fmt(bars[minI]!.delta)}` },
    ],
    bands: [{ from: bars[maxI]!.time, to: bars[maxI]!.time, tone: "up" }, { from: bars[minI]!.time, to: bars[minI]!.time, tone: "down" }],
  }, [
    `Strongest buying bar: delta ${fmt(bars[maxI]!.delta)} (${formatFull(bars[maxI]!.time, input.zone)}). Strongest selling bar: ${fmt(bars[minI]!.delta)}.`,
    "The pane under the footprints shows each bar's delta; the line below it is cumulative delta, the running total.",
    `Over this window the price went ${priceUp ? "up" : "down"} and cumulative delta went ${cdUp ? "up" : "down"}: ` +
      (priceUp === cdUp ? "they agree, aggressive traders pushed in the direction the price moved." : "they disagree (a divergence): the move happened without aggressive traders behind it, often a sign of passive orders doing the work."),
  ]);
};

/** Runs of 3+ diagonal imbalances (D-058: ask >= 3x bid one row lower; bid >= 3x ask one row higher). */
export function imbalanceRuns(bar: FootprintBar, rowSize: number, ratio = 3, minRun = 3): { side: "buy" | "sell"; low: number; high: number }[] {
  const byPrice = new Map(bar.levels.map((l) => [Math.round(l.price / rowSize), l]));
  const rows = [...byPrice.keys()].sort((a, b) => a - b);
  if (!rows.length) return [];
  const out: { side: "buy" | "sell"; low: number; high: number }[] = [];
  for (const side of ["buy", "sell"] as const) {
    let start: number | null = null, prev: number | null = null;
    const close = () => {
      if (start !== null && prev !== null && prev - start + 1 >= minRun) out.push({ side, low: start * rowSize, high: (prev + 1) * rowSize });
      start = null;
    };
    for (let r = rows[0]!; r <= rows[rows.length - 1]!; r++) {
      const l = byPrice.get(r);
      const hit = !!l && (side === "buy"
        ? r !== rows[0] && l.ask > 0 && l.ask >= ratio * (byPrice.get(r - 1)?.bid ?? 0)
        : r !== rows[rows.length - 1] && l.bid > 0 && l.bid >= ratio * (byPrice.get(r + 1)?.ask ?? 0));
      if (hit) {
        if (start === null) start = r;
        prev = r;
      } else close();
    }
    close();
  }
  return out;
}

const fpImbalance: FootprintDemo = (input) => {
  const bars = fpComplete(input.bars);
  const c = ctx(input);
  if (!bars.length) return empty("The trades behind the last candles are still loading.");
  const zones: DemoZone[] = [];
  const markers: DemoMarker[] = [];
  let buys = 0, sells = 0;
  for (const b of bars) {
    for (const run of imbalanceRuns(b, input.rowSize)) {
      const buy = run.side === "buy";
      zones.push({ from: b.time, to: b.time, top: run.high, bottom: run.low, tone: buy ? "up" : "down" });
      const rows = Math.round((run.high - run.low) / input.rowSize);
      markers.push({ time: b.time, position: "price", price: buy ? run.low : run.high, shape: buy ? "arrowUp" : "arrowDown",
        tone: buy ? "up" : "down", text: `${buy ? "Buy" : "Sell"} stack ×${rows}` });
      if (buy) buys++; else sells++;
    }
  }
  const lastZone = zones[zones.length - 1];
  const at = lastZone ? bars.findIndex((b) => b.time === lastZone.from) : -1;
  return result({
    zones,
    markers: markers.slice(-40),
    focus: at >= 0 ? { from: bars[Math.max(0, at - 2)]!.time, to: bars[Math.min(bars.length - 1, at + 1)]!.time } : null,
  }, [
    "A buy imbalance: a row's ask volume is at least 3× the bid volume one row lower (buyers lifting offers much harder than sellers hit bids just below). A sell imbalance mirrors it.",
    `Shaded: every stack of 3 or more imbalances in a row. Found ${buys} buying and ${sells} selling stacks in ${bars.length} bars at row size ${input.rowSize}.`,
    lastZone ? `The latest one spans ${c.price(lastZone.bottom)} to ${c.price(lastZone.top)}.` :
      "None here: try a smaller row size or a busier hour, or scroll back to load older trades.",
  ]);
};

const fpPoc: FootprintDemo = (input) => {
  const bars = fpComplete(input.bars);
  const c = ctx(input);
  if (!bars.length) return empty("The trades behind the last candles are still loading.");
  const far = bars.filter((b) => b.high > b.low && Math.abs(b.close - b.poc) / (b.high - b.low) > 0.6);
  return result({
    markers: [
      ...bars.slice(-30).map((b) => ({ time: b.time, position: "price" as const, price: b.poc + input.rowSize / 2, shape: "circle" as const, tone: "accent" as Tone, text: "" })),
      ...far.slice(-8).map((b) => ({ time: b.time, position: "price" as const, price: b.close > b.poc ? b.high : b.low,
        shape: b.close > b.poc ? "arrowDown" as const : "arrowUp" as const, tone: "orange" as Tone, text: "Closed far from POC" })),
    ],
  }, [
    "Purple dots: each bar's point of control, the row where the most volume traded: the price both sides agreed on most.",
    `${far.length} of ${bars.length} bars closed far from their POC (more than 60% of the bar's range away), marked with an arrow: the price left the area of agreement before the bar ended.`,
    bars.length ? `Latest POC: ${c.price(bars[bars.length - 1]!.poc)}.` : "",
  ].filter(Boolean));
};

const fpAbsorption: FootprintDemo = (input) => {
  const bars = fpComplete(input.bars), c = ctx(input);
  if (bars.length < 12) return empty("The trades behind the last candles are still loading: at least 12 finished candles are needed.");
  const of = (strength: number) => heavyAbsorption(bars, strength, 20, input.rowSize);
  const strength = [2.5, 1.5].find((s) => of(s).length) ?? 0, marks = strength ? of(strength) : [];
  if (!marks.length) return empty(`None of the ${bars.length} loaded candles took heavy trading at its low or high without giving way. That is normal: most candles have no absorption. Come back later, or scroll back to load more.`);
  const held = marks.map((m) => brokenAfter(m, bars, bars.findIndex((b) => b.time === m.time)));
  const k = marks.reduce((best, m, i) => (m.times > marks[best]!.times ? i : best), 0), m = marks[k]!, sell = m.side === "sell";
  return result({
    markers: marks.map((x, i) => ({ time: x.time, position: x.side === "sell" ? "below" as const : "above" as const, shape: "circle" as const, tone: x.side === "sell" ? "up" as Tone : "down" as Tone,
      text: i === k ? `${compact(x.volume)} ${x.side === "sell" ? "sold" : "bought"}, ${x.times.toFixed(1)}×` : "" })),
  }, [
    `The strongest of ${marks.length}: ${compact(m.volume)} ${c.name} ${sell ? "sold" : "bought"} at the ${sell ? "low" : "high"}, ${m.times.toFixed(1)} times the usual ${compact(m.usual)}. ${sell ? "Bought" : "Sold"} in the same rows: ${compact(m.other)}.`,
    held[k] === null ? `The price has not gone beyond that ${sell ? "low" : "high"} since.` : `The price went beyond that ${sell ? "low" : "high"} ${held[k]} ${held[k] === 1 ? "candle" : "candles"} later.`,
    `${held.filter((h) => h === null).length} of ${marks.length} still hold. The newest ones had little time to be broken.${strength < 2.5 ? " Nothing reached 2.5 times the usual volume, so weaker ones from 1.5 times are shown." : ""}`,
  ]);
};

export const FOOTPRINT_DEMOS: Record<string, FootprintDemo> = {
  "fp-anatomy": fpAnatomy, "fp-delta": fpDelta, "fp-imbalance": fpImbalance, "fp-poc": fpPoc, "fp-absorption": fpAbsorption,
};
