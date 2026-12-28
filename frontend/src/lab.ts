/** The edge lab (D-147, D-148): one condition, or many ideas at once. Types of the engine's answers and what both pages share. */
import { holdFor, type Catalogue, type Definition, type Operand, type Rule, type Section } from "./builder";
import type { DataSelection } from "./api";
import type { Further } from "./components/LabMarkets";
import { INTERVAL_S } from "./live/candleFeed";
import { fingerprint } from "./trials";

export type Way = "up" | "down";
/** One stretch of the history. All moves in basis points (0.01 %). */
export interface EventPart {
  count: number; mean_bps: number | null; median_bps: number | null; up_share: number | null; any_bps: number | null; any_up_share: number | null; diff_bps: number | null;
  z: number | null; p: number | null; sd_bps: number | null; funding_bps: number | null; cost_bps: number; net_bps: number | null; low_bps?: number | null; high_bps?: number | null; blocks?: number;
}
export interface EventRow { hold: number; in_sample: EventPart; out_of_sample: EventPart; all: EventPart }
export type Level = "promising" | "too_small" | "unstable" | "noise" | "opposite" | "few";
export interface EventCase { market: string; time: string; price: number; move_bps: number; net_bps: number; best_bps: number; worst_bps: number; unseen: boolean }
export interface EventGroup { name: string; rows: { label: string; count: number; mean_bps: number; diff_bps: number; range_bps: number | null; won_share: number }[] }
type Quantiles = { q10: number; q25: number; q50: number; q75: number; q90: number } | null;
/** What came after a rule was locked (D-156). */
export interface ForwardBlock {
  since: string; candles: number; count: number; running: number; mean_bps: number | null; any_bps: number | null; diff_bps: number | null;
  low_bps: number | null; high_bps: number | null; net_bps: number | null; right_share: number | null;
  cases: { market: string; time: string; price: number; move_bps: number; net_bps: number }[];
}
export interface EventsResponse {
  symbol: string; interval: string; condition: string; section: Section; markets: string[]; bars: number; bars_all: number; window: { start: string; end: string; split: string };
  hold: number; count: "every" | "first"; compare: "any" | "hour"; chosen: "auto" | Way; direction: Way; trials: number; required_z: number; cost_bps: number; per_year: number;
  main: EventRow; holds: EventRow[]; verdict: { level: Level; text: string };
  chance: { edges: number[]; shares: number[]; real: number; positions: number } | null;
  outcomes: { edges: number[]; cases: number[]; any: number[] } | null;
  path: { offsets: number[]; mean: number[]; low: number[]; high: number[]; q10: number[]; q90: number[]; any: number[] };
  groups: EventGroup[];
  power: { detectable_bps: number | null; cases_for_cost: number | null; years_for_cost: number | null };
  outliers: { dropped: number; net_bps: number | null; net_all_bps: number | null; won_share: number | null };
  excursions: { best: Quantiles; worst: Quantiles; winners_worst: Quantiles; losers_best: Quantiles; stops: { stop_bps: number; hit_share: number; net_bps: number }[] } | null;
  cases: EventCase[]; cases_total: number; running: { market: string; time: string; price: number }[];
  now: { market: string; on: boolean; since: string | null; at: string; share: number }[]; warnings: string[];
  forward: ForwardBlock | null;
}
export interface ScanRow {
  id: string; group: string; name: string; section: Section; hold: number; direction: Way; count: number; diff_bps: number; z: number; p: number; q: number; net_bps: number; stands_out: boolean; now: string[];
  unseen_count: number; unseen_diff_bps: number | null; unseen_z: number | null; unseen_net_bps: number | null; kept: boolean | null;
}
export interface ScanResponse {
  symbol: string; interval: string; markets: string[]; bars: number; window: { start: string; end: string; split: string }; holds: number[]; tests: number; rows: ScanRow[]; skipped: { name: string; why: string }[];
  cost_bps: number; needed_z: number; needed_z_plain: number; worlds: number; best_p: number;
  found: { passed: number; luck_mean: number; luck_high: number; stand_out: number; low_q: number };
  unseen: { kept: number; of: number; good_kept: number; good_of: number; good_earned: number };
  luck: { real: number[]; mean: number[]; low: number[]; high: number[] }; warnings: string[];
}
export interface Idea { id: string; group: string; name: string; needs: string; section: Section }

export const LEVELS: Record<Level, { label: string; className: string }> = {
  promising: { label: "Worth testing harder", className: "verdict good" },
  too_small: { label: "Real, but smaller than its costs", className: "verdict warn" },
  unstable: { label: "Gone in the unseen part", className: "verdict warn" },
  opposite: { label: "The other way round", className: "verdict warn" },
  noise: { label: "Chance does this too", className: "verdict bad" },
  few: { label: "Too few cases", className: "verdict bad" },
};

// ---- From other pages -----------------------------------------------------------------------------------------------------
/** A condition for the Research tab, sent by another page (an hour in SEAS, an idea in the scan). */
export interface ConditionSeed { section: Section; hold: number; selection?: DataSelection; further?: Further }
const listeners = new Set<(seed: ConditionSeed) => void>();
export const onCondition = (fn: (seed: ConditionSeed) => void): (() => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const openCondition = (seed: ConditionSeed): void => { for (const fn of listeners) fn(seed); };

// ---- Numbers as text -----------------------------------------------------------------------------------------------------
/** Basis points as percent with a sign: 12.3 -> "+0.12%". */
export function move(bps: number | null | undefined, digits = 2): string {
  if (bps === null || bps === undefined || !Number.isFinite(bps)) return "–";
  const text = Math.abs(bps / 100).toFixed(digits);
  return `${bps < 0 && Number(text) !== 0 ? "−" : "+"}${text}%`;
}
/** How often chance does it: 0.004 -> "1 in 250", 0.23 -> "23 of 100". */
export function odds(p: number | null | undefined): string {
  if (p === null || p === undefined) return "–";
  return p >= 0.1 ? `${Math.round(p * 100)} of 100` : `1 in ${Math.round(1 / p).toLocaleString("en-US")}`;
}
/** A number of candles as a length of time: 12 of "5m" -> "1 hour". */
export function lengthText(candles: number, interval: string): string {
  const minutes = candles * (INTERVAL_S[interval] ?? 3600) / 60, one = (v: number, word: string) => { const n = Number.isInteger(v) ? String(v) : v.toFixed(1); return `${n} ${word}${n === "1" ? "" : "s"}`; };
  return minutes < 60 ? one(minutes, "minute") : minutes < 2880 ? one(minutes / 60, "hour") : one(minutes / 1440, "day");
}
export const side = (v: number | null | undefined): string => (v === null || v === undefined || v === 0 ? "" : v > 0 ? "up" : "down");

// ---- Rules -------------------------------------------------------------------------------------------------------------------
function plainOperand(o: Operand): unknown {
  if (o.kind === "value") return { kind: "value", value: o.value };
  return { kind: o.kind, id: o.id, output: o.output, params: o.params ?? {}, offset: o.offset || undefined, mult: o.mult === 1 ? undefined : o.mult };
}
const plainRule = (r: Rule): unknown => ({ left: plainOperand(r.left), op: r.op, right: r.right && plainOperand(r.right), right2: r.right2 && plainOperand(r.right2), bars: r.bars });
/** The same condition, holding time, markets and candles are the same rule, whether the scan found it or you typed it. */
export function conditionRule(section: Section, hold: number, markets: readonly string[], interval: string): string {
  return fingerprint({ when: section.rules.map(plainRule), mode: section.rules.length > 1 ? section.mode : "all", hold, markets: [...markets].sort(), interval });
}

/** A Builder strategy that trades the condition the way it was measured: same entry, out after the holding time. */
export function toDefinition(catalogue: Catalogue, section: Section, condition: string, way: Way, hold: number): Definition {
  const d: Definition = structuredClone(catalogue.empty);
  d.name = `When ${condition}`.slice(0, 80);
  d.description = `Draft from the condition lab: ${way === "up" ? "buys" : "sells short"} when ${condition}, out after ${hold} ${hold === 1 ? "candle" : "candles"}. The same trades as measured there. Review before trusting; not advice.`;
  d[way === "up" ? "long_entry" : "short_entry"] = structuredClone(section);
  d.exits.opposite_signal = false;
  holdFor(d, catalogue, way === "up" ? ["long_exit"] : ["short_exit"], hold);
  return d;
}
/** A condition from the library in the shape the editor works with. */
export function editable(section: Section): Section {
  const side_ = (o: Operand | undefined): Operand | undefined => (o?.kind === "indicator" ? { offset: 0, mult: 1, ...o } : o);
  return { mode: section.mode, rules: section.rules.map((r) => ({ ...r, left: side_(r.left)!, ...(r.right ? { right: side_(r.right) } : {}), ...(r.right2 ? { right2: side_(r.right2) } : {}) })) };
}

// ---- Tables as files -------------------------------------------------------------------------------------------------------------
export function casesTable(out: EventsResponse): { head: string[]; rows: string[][] } {
  return { head: ["market", "entry_time_utc", "entry_price", "move_percent", "net_percent", "best_percent", "worst_percent", "part"],
    rows: out.cases.map((c) => [c.market, c.time, String(c.price), ...[c.move_bps, c.net_bps, c.best_bps, c.worst_bps].map((v) => (v / 100).toFixed(4)), c.unseen ? "unseen" : "first"]) };
}
export function scanTable(out: ScanResponse): { head: string[]; rows: string[][] } {
  const n = (v: number | null, d = 4) => (v === null ? "" : v.toFixed(d));
  return { head: ["idea", "group", "holding_time", "direction", "cases", "difference_percent", "z", "p", "q", "net_percent", "unseen_cases", "unseen_difference_percent", "unseen_net_percent", "kept_direction", "true_now_in"],
    rows: out.rows.map((r) => [r.name, r.group, String(r.hold), r.direction, String(r.count), n(r.diff_bps / 100), n(r.z, 2), n(r.p), n(r.q), n(r.net_bps / 100), String(r.unseen_count),
      n(r.unseen_diff_bps === null ? null : r.unseen_diff_bps / 100), n(r.unseen_net_bps === null ? null : r.unseen_net_bps / 100), r.kept === null ? "" : r.kept ? "yes" : "no", r.now.join(" ")]) };
}
