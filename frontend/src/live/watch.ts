/**
 * Condition alerts while the page is open (OBRIUM item 7, D-175): what is saved, which data each rule needs, and one
 * pass of the rules (live/conditions.ts) over what the feeds hold. The feeds themselves are started by the screen.
 */
import { INDICATORS, newIndicator, indicatorTitle } from "../chart/indicators";
import type { Trade } from "./tape";
import { check, fresh, type Condition, type Memory, type Rule, type Snapshot } from "./conditions";
import { INTERVAL_S } from "./candleFeed";
import { LEVEL_LINES } from "../chart/keyLevels";

export const ALERTS_KEY = "alerts.v1";
export const MAX_ALERTS = 30, LOG_KEPT = 50;

export interface Alert extends Rule { name: string; memory: Memory }
export interface Fired { rule: string; symbol: string; text: string; time: number; value: number | null }
export interface AlertState { v: 1; rules: Alert[]; log: Fired[] }

/** The kinds that have live data in the app. Strategy signals do not yet. */
export const KINDS: { kind: Condition["kind"]; label: string }[] = [
  { kind: "price", label: "Price crosses" }, { kind: "level", label: "Price touches a key level" }, { kind: "move", label: "Price moves %" }, { kind: "indicator", label: "Indicator value" },
  { kind: "volume", label: "Volume spike" }, { kind: "trade", label: "Large trade" }, { kind: "imbalance", label: "Order book imbalance" },
  { kind: "news", label: "Headline with a word" }, { kind: "event", label: "Calendar event soon" },
  { kind: "funding", label: "Funding rate" }, { kind: "oi", label: "Open interest change %" }, { kind: "liquidations", label: "Liquidations" },
  { kind: "cumdelta", label: "Cumulative delta" }, { kind: "strategy", label: "Builder strategy entry" },
];
/** Indicators that draw a line a level can be compared with. */
export const ALERT_INDICATORS = INDICATORS.filter((d) => ["sma", "ema", "bb", "vwap", "rsi", "macd", "atr", "stoch"].includes(d.kind));

export function newCondition(kind: Condition["kind"]): Condition {
  switch (kind) {
    case "price": return { kind, dir: "above", level: 1 };
    case "level": return { kind, line: "Previous day high" };
    case "move": return { kind, pct: 2, minutes: 15 };
    case "indicator": return { kind, config: newIndicator("rsi", []), line: 0, dir: "above", level: 70 };
    case "volume": return { kind, times: 3, bars: 20 };
    case "trade": return { kind, minUsd: 1_000_000 };
    case "imbalance": return { kind, side: "bids", ratio: 3 };
    case "news": return { kind, keyword: "bitcoin" };
    case "event": return { kind, minutes: 15 };
    case "funding": return { kind, dir: "above", level: 0.05 };
    case "oi": return { kind, pct: 3, minutes: 60 };
    case "liquidations": return { kind, minUsd: 1_000_000, minutes: 5 };
    case "cumdelta": return { kind, dir: "above", level: 1000 };
    case "strategy": return { kind, id: "", side: "long" };
    default: return { kind: "price", dir: "above", level: 1 };
  }
}

const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const dir = (x: unknown) => x === "above" || x === "below";

function sound(c: Condition): boolean {
  switch (c?.kind) {
    case "price": return dir(c.dir) && num(c.level);
    case "level": return LEVEL_LINES.includes(c.line);
    case "move": return num(c.pct) && c.pct !== 0 && num(c.minutes) && c.minutes > 0;
    case "indicator": return dir(c.dir) && num(c.level) && num(c.line) && ALERT_INDICATORS.some((d) => d.kind === c.config?.kind);
    case "volume": return num(c.times) && c.times > 0 && Number.isInteger(c.bars) && c.bars > 0;
    case "trade": return num(c.minUsd) && c.minUsd > 0;
    case "imbalance": return (c.side === "bids" || c.side === "asks") && num(c.ratio) && c.ratio > 0;
    case "news": return typeof c.keyword === "string" && c.keyword.trim().length > 0;
    case "event": return num(c.minutes) && c.minutes > 0 && (c.match === undefined || typeof c.match === "string");
    case "strategy": return typeof c.id === "string" && /^[a-z0-9][a-z0-9_-]{0,80}$/.test(c.id) && (c.side === "long" || c.side === "short");
    case "funding": case "cumdelta": return dir(c.dir) && num(c.level);
    case "oi": return num(c.pct) && c.pct !== 0 && num(c.minutes) && c.minutes > 0 && c.minutes <= 1440;
    case "liquidations": return num(c.minUsd) && c.minUsd > 0 && num(c.minutes) && c.minutes > 0 && c.minutes <= 1440;
    default: return false;   // kinds without live data are not run
  }
}

export function cleanAlerts(raw: unknown): AlertState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<AlertState>;
  const rules = (Array.isArray(r.rules) ? r.rules : []).filter((a): a is Alert => !!a && typeof a.id === "string" && typeof a.symbol === "string"
    && a.interval in INTERVAL_S && Array.isArray(a.conditions) && a.conditions.length > 0 && a.conditions.length <= 3 && a.conditions.every(sound))
    .slice(0, MAX_ALERTS).map((a): Alert => ({
      id: a.id, symbol: a.symbol, interval: a.interval, conditions: a.conditions, name: typeof a.name === "string" ? a.name.slice(0, 60) : "",
      join: a.join === "or" ? "or" : "and", repeat: a.repeat === "once" || a.repeat === "candle" ? a.repeat : "always",
      cooldownMs: num(a.cooldownMs) && a.cooldownMs > 0 ? a.cooldownMs : 0, expires: num(a.expires) ? a.expires : null, onClose: a.onClose === true,
      // What the market looked like last time is stale: only when it fired is kept, so "once" and cooldown still hold.
      memory: { ...fresh(), fired: num(a.memory?.fired) ? a.memory.fired : null, candle: num(a.memory?.candle) ? a.memory.candle : null },
    }));
  const log = (Array.isArray(r.log) ? r.log : []).filter((f): f is Fired => !!f && typeof f.text === "string" && num(f.time)).slice(0, LOG_KEPT);
  return { v: 1, rules, log };
}

const BAR_KINDS = new Set(["price", "level", "move", "indicator", "volume"]);
export const needs = (a: Rule) => ({
  bars: a.conditions.some((c) => BAR_KINDS.has(c.kind)),
  market: a.conditions.some((c) => c.kind === "trade" || c.kind === "imbalance"),
  news: a.conditions.some((c) => c.kind === "news"),
  events: a.conditions.some((c) => c.kind === "event"),
  deriv: a.conditions.some((c) => c.kind === "funding" || c.kind === "liquidations" || c.kind === "oi" || c.kind === "cumdelta"),
  delta: a.conditions.some((c) => c.kind === "cumdelta"),
  interest: a.conditions.some((c) => c.kind === "oi"),
  signals: a.conditions.some((c) => c.kind === "strategy"),
});

/** What the feeds hold right now; empty where a feed is not live, which the rules treat as unknown or quiet. */
export interface Sources {
  now: number;
  bars: readonly { time: number; open: number; high: number; low: number; close: number; volume: number; closed: boolean }[];
  trades: readonly Trade[];
  book: { bidUsd: number; askUsd: number } | null;
  news: Snapshot["news"];
  events: Snapshot["events"];
  funding: Snapshot["funding"];
  openInterest: Snapshot["openInterest"];
  liquidations: Snapshot["liquidations"];
  cumDelta?: number | null;
  signals?: Snapshot["signals"];
}

/** Money resting within 1 % of the middle price on each side. */
export function bookNear(bids: ReadonlyMap<number, number>, asks: ReadonlyMap<number, number>): { bidUsd: number; askUsd: number } | null {
  let bid = -Infinity, ask = Infinity;
  for (const p of bids.keys()) if (p > bid) bid = p;
  for (const p of asks.keys()) if (p < ask) ask = p;
  if (!Number.isFinite(bid) || !Number.isFinite(ask)) return null;
  const mid = (bid + ask) / 2;
  let bidUsd = 0, askUsd = 0;
  for (const [p, q] of bids) if (p >= mid * 0.99) bidUsd += p * q;
  for (const [p, q] of asks) if (p <= mid * 1.01) askUsd += p * q;
  return { bidUsd, askUsd };
}

export function snapshot(a: Rule, s: Sources, digits: number): Snapshot {
  return {
    now: s.now, interval: a.interval, alwaysOpen: true, priceDigits: digits,
    bars: s.bars.map((b) => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume, provisional: !b.closed })),
    trades: s.trades.filter((t) => s.now - t.t <= 120_000).map((t) => ({ time: t.t, usd: t.p * t.q, buy: !t.sell })),
    book: s.book, news: s.news, events: s.events,
    funding: s.funding, openInterest: s.openInterest, liquidations: s.liquidations, signals: s.signals ?? [], cumDelta: s.cumDelta ?? null,
  };
}

const short = (n: number) => (n >= 1e6 ? `$${n / 1e6}M` : n >= 1e3 ? `$${n / 1e3}K` : `$${n}`);
function words(c: Condition): string {
  switch (c.kind) {
    case "strategy": return `strategy ${c.id}: ${c.side} entry`;
    case "price": return `price ${c.dir} ${c.level}`;
    case "level": return `price touches the ${c.line[0]!.toLowerCase()}${c.line.slice(1)}`;
    case "move": return `${c.pct > 0 ? "up" : "down"} ${Math.abs(c.pct)} % in ${c.minutes} min`;
    case "indicator": return `${indicatorTitle(c.config)} ${c.dir} ${c.level}`;
    case "volume": return `volume ${c.times}× the last ${c.bars} candles`;
    case "trade": return `a trade of ${short(c.minUsd)} or more`;
    case "imbalance": return `${c.side} ${c.ratio}× the other side within 1 %`;
    case "news": return `a headline with "${c.keyword}"`;
    case "event": return `${c.match ? `"${c.match}"` : "an event"} within ${c.minutes} min`;
    case "funding": return `funding ${c.dir} ${c.level} %`;
    case "oi": return `open interest ${c.pct > 0 ? "up" : "down"} ${Math.abs(c.pct)} % in ${c.minutes} min`;
    case "liquidations": return `${short(c.minUsd)} liquidated within ${c.minutes} min`;
    case "cumdelta": return `cumulative delta ${c.dir} ${c.level}`;
  }
}
export const describeAlert = (a: Rule): string => a.conditions.map(words).join(` ${a.join} `);

/** One look at every rule. The state is the same object when nothing that is saved or shown has changed. */
export function pass(state: AlertState, sourcesFor: (a: Alert) => Sources, digitsFor: (symbol: string) => number): { state: AlertState; fired: Fired[] } {
  const fired: Fired[] = [];
  let changed = false;
  const rules = state.rules.map((a) => {
    const sources = sourcesFor(a), got = check(a, a.memory, snapshot(a, sources, digitsFor(a.symbol)));
    if (got.state === a.memory) return a;
    const m = a.memory, n = got.state;
    if (m.met === n.met && m.key === n.key && m.fired === n.fired && m.candle === n.candle && m.bar === n.bar) return a;
    changed = true;
    if (got.fired) fired.push({ rule: a.id, symbol: a.symbol, text: a.name || describeAlert(a), time: sources.now, value: sources.bars[sources.bars.length - 1]?.close ?? null });
    return { ...a, memory: n };
  });
  return { state: changed ? { v: 1, rules, log: [...fired, ...state.log].slice(0, LOG_KEPT) } : state, fired };
}

export function loadAlerts(): AlertState {
  try { return cleanAlerts(JSON.parse(localStorage.getItem(ALERTS_KEY) ?? "null")); } catch { return cleanAlerts(null); }
}
export function saveAlerts(state: AlertState): void {
  try { localStorage.setItem(ALERTS_KEY, JSON.stringify(state)); } catch { /* kept until the page closes */ }
}
