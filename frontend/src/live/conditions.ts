/**
 * Condition alerts, the rules (OBRIUM item 7, D-174). Pure: a rule, what it remembered and a snapshot of the market go in;
 * whether it fires comes out. Nothing here talks to a network or reads a clock.
 *
 * A rule fires when it becomes true, not while it stays true. Its first look only records how things stand. Data that is
 * missing is unknown, never guessed: an unknown rule neither fires nor forgets that it was true.
 */
import { cleanParams, computeIndicator, type IndicatorConfig } from "../chart/indicators";
import { levelSeries } from "../chart/keyLevels";

export type Dir = "above" | "below";
export type Condition =
  | { kind: "price"; dir: Dir; level: number }
  | { kind: "level"; line: string }
  | { kind: "move"; pct: number; minutes: number }
  | { kind: "indicator"; config: IndicatorConfig; line: number; dir: Dir; level: number }
  | { kind: "funding"; dir: Dir; level: number }
  | { kind: "oi"; pct: number; minutes: number }
  | { kind: "cumdelta"; dir: Dir; level: number }
  | { kind: "volume"; times: number; bars: number }
  | { kind: "trade"; minUsd: number }
  | { kind: "liquidations"; minUsd: number; minutes: number }
  | { kind: "imbalance"; side: "bids" | "asks"; ratio: number }
  | { kind: "news"; keyword: string }
  | { kind: "event"; minutes: number; match?: string }
  | { kind: "strategy"; id: string; side: "long" | "short" };

export interface Rule {
  id: string;
  symbol: string;
  interval: string;
  conditions: Condition[];
  join: "and" | "or";
  repeat: "once" | "always" | "candle";
  cooldownMs: number;
  expires: number | null;
  /** Judge only when a candle has closed, and only on closed candles. */
  onClose: boolean;
}

export interface Snapshot {
  now: number;
  interval: string;
  alwaysOpen: boolean;
  priceDigits: number;
  /** Oldest first; `time` in seconds; the last one may still be forming. */
  bars: readonly { time: number; open: number; high: number; low: number; close: number; volume: number; provisional?: boolean }[];
  /** Funding rate in percent. */
  funding: number | null;
  openInterest: readonly { time: number; value: number }[];
  trades: readonly { time: number; usd: number; buy: boolean }[];
  liquidations: readonly { time: number; usd: number }[];
  book: { bidUsd: number; askUsd: number } | null;
  news: readonly { id: string; time: number; title: string }[];
  events: readonly { id: string; time: number; title: string }[];
  /** Signals of Builder strategies, computed by the engine that backtests them. */
  signals: readonly { id: string; time: number; side: "long" | "short" }[];
  cumDelta: number | null;
}

/** What a rule carries from one look to the next. */
export interface Memory { met: boolean | null; key: string; fired: number | null; candle: number | null; bar: number | null }
export const fresh = (): Memory => ({ met: null, key: "", fired: null, candle: null, bar: null });

/** `key` names the thing that happened (a headline, a trade), so each one fires once. */
interface Seen { met: boolean; key?: string }
const unknown = null;
const side = (value: number, dir: Dir, level: number): Seen => ({ met: dir === "above" ? value > level : value < level });
/** A rise of at least `pct`, or for a negative `pct` a fall of at least that much. */
const changed = (now: number, then: number, pct: number): Seen => {
  const change = ((now - then) / Math.abs(then)) * 100;
  return { met: pct >= 0 ? change >= pct : change <= pct };
};
const newest = <T extends { time: number }>(list: readonly T[]): T | undefined => list.reduce<T | undefined>((a, b) => (!a || b.time > a.time ? b : a), undefined);
/** A trade or headline older than this is no longer news. */
const RECENT_TRADE_MS = 60_000, RECENT_NEWS_MS = 3_600_000;

function look(c: Condition, s: Snapshot, bars: Snapshot["bars"]): Seen | null {
  const last = bars[bars.length - 1];
  switch (c.kind) {
    case "price": return last ? side(last.close, c.dir, c.level) : unknown;
    case "level": {
      // The level as it stands at the newest candle; unknown where the candles do not reach back far enough.
      const value = last && levelSeries(bars, s.interval, cleanParams("levels", {})).find((l) => l.name === c.line)?.values[bars.length - 1];
      return last && value != null ? { met: last.low <= value && value <= last.high } : unknown;
    }
    case "move": {
      if (!last) return unknown;
      const then = [...bars].reverse().find((b) => b.time <= last.time - c.minutes * 60);
      return then ? changed(last.close, then.close, c.pct) : unknown;
    }
    case "indicator": {
      const value = computeIndicator(c.config, [...bars], s.interval, s.alwaysOpen, s.priceDigits).lines[c.line]?.values[bars.length - 1];
      return value == null ? unknown : side(value, c.dir, c.level);
    }
    case "funding": return s.funding === null ? unknown : side(s.funding, c.dir, c.level);
    case "cumdelta": return s.cumDelta === null ? unknown : side(s.cumDelta, c.dir, c.level);
    case "oi": {
      const now = newest(s.openInterest), then = now && newest(s.openInterest.filter((x) => x.time <= now.time - c.minutes * 60_000));
      return now && then && then.value ? changed(now.value, then.value, c.pct) : unknown;
    }
    case "volume": {
      if (!last || bars.length <= c.bars) return unknown;
      const before = bars.slice(-1 - c.bars, -1), usual = before.reduce((a, b) => a + b.volume, 0) / before.length;
      return { met: usual > 0 && last.volume >= c.times * usual };
    }
    case "trade": {
      const big = newest(s.trades.filter((t) => t.usd >= c.minUsd && s.now - t.time <= RECENT_TRADE_MS));
      return big ? { met: true, key: `${big.time}:${big.usd}` } : { met: false };
    }
    case "liquidations": return { met: s.liquidations.reduce((a, x) => a + (s.now - x.time <= c.minutes * 60_000 ? x.usd : 0), 0) >= c.minUsd };
    case "imbalance": {
      if (!s.book) return unknown;
      const [mine, other] = c.side === "bids" ? [s.book.bidUsd, s.book.askUsd] : [s.book.askUsd, s.book.bidUsd];
      return { met: mine > 0 && mine >= c.ratio * other };
    }
    case "news": {
      const word = c.keyword.trim().toLowerCase();
      const hit = word ? newest(s.news.filter((n) => n.title.toLowerCase().includes(word) && s.now - n.time <= RECENT_NEWS_MS)) : undefined;
      return hit ? { met: true, key: hit.id } : { met: false };
    }
    case "event": {
      const word = c.match?.trim().toLowerCase() ?? "";
      const next = s.events.filter((e) => e.time > s.now && e.time - s.now <= c.minutes * 60_000 && e.title.toLowerCase().includes(word)).sort((a, b) => a.time - b.time)[0];
      return next ? { met: true, key: next.id } : { met: false };
    }
    case "strategy": {
      const hit = newest(s.signals.filter((x) => x.id === c.id && x.side === c.side));
      return hit ? { met: true, key: `${hit.id}:${hit.time}` } : { met: false };
    }
  }
}

export interface Checked { fired: boolean; state: Memory; /** The kinds whose data is missing. */ missing: Condition["kind"][] }

export function check(rule: Rule, state: Memory, snap: Snapshot): Checked {
  const quiet: Checked = { fired: false, state, missing: [] };
  if ((rule.expires !== null && snap.now > rule.expires) || (rule.repeat === "once" && state.fired !== null) || !rule.conditions.length) return quiet;
  const bars = rule.onClose ? snap.bars.filter((b) => !b.provisional) : snap.bars;
  const bar = bars[bars.length - 1]?.time ?? null;
  if (rule.onClose && (bar === null || bar === state.bar)) return quiet;

  const seen = rule.conditions.map((c) => look(c, snap, bars));
  const missing = rule.conditions.filter((_, i) => !seen[i]).map((c) => c.kind);
  const yes = seen.filter((x) => x?.met).length, no = seen.filter((x) => x && !x.met).length;
  // One true is enough for "or", one false is enough against "and"; otherwise a gap leaves the answer open.
  const met = rule.join === "or" ? (yes ? true : missing.length ? null : false) : (no ? false : missing.length ? null : true);
  if (met === null) return { fired: false, state, missing };

  const key = met ? seen.map((x) => (x?.met ? x.key ?? "" : "")).join("|") : state.key;
  // Where something happened that has a name (a headline, a trade), only a new name fires: a feed that drops and returns does not repeat it.
  const named = seen.some((x) => x?.met && x.key);
  const rose = state.met !== null && met && (named ? key !== state.key : !state.met);
  const candle = snap.bars[snap.bars.length - 1]?.time ?? null;
  const held = (state.fired !== null && snap.now - state.fired < rule.cooldownMs) || (rule.repeat === "candle" && candle !== null && candle === state.candle);
  const fired = rose && !held;
  return { fired, missing, state: { met, key, bar, fired: fired ? snap.now : state.fired, candle: fired ? candle : state.candle } };
}
