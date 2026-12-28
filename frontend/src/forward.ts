/**
 * Locked tests (D-156): a condition, its direction and the moment they were fixed. Later only the cases decided after that
 * moment are counted, so nothing about them could have been used to choose the rule. Kept in this browser only.
 */
import type { DataSelection } from "./api";
import type { Section } from "./builder";
import type { EventsResponse, ForwardBlock, Way } from "./lab";
import { INTERVAL_S } from "./live/candleFeed";

export const FORWARD_KEY = "forward.v1";
export const MOST_LOCKED = 20, ENOUGH = 8;

export interface LockedTest {
  id: string;
  /** When it was locked (ms), and the candle after which cases count. */
  at: number;
  since: string;
  selection: DataSelection;
  symbols: string[];
  section: Section;
  hold: number;
  direction: Way;
  compare: "any" | "hour";
  count: "every" | "first";
  oos: number;
  trials: number;
  condition: string;
  /** What the test said when it was locked, over the whole history then. */
  found: { cases: number; diff_bps: number | null; net_bps: number | null };
  checked: { at: number; forward: Omit<ForwardBlock, "cases"> } | null;
}

/** Only candles that close after the lock count: not the newest one the result already used, and none closed before. */
export function sinceWhen(out: EventsResponse, now: number): string {
  const seen = Math.max(...out.now.map((n) => Date.parse(n.at)));
  return new Date(Math.max(seen, now - (INTERVAL_S[out.interval] ?? 3600) * 1000)).toISOString();
}

export function lockOf(out: EventsResponse, asked: { selection: DataSelection; symbols: string[]; oos: number }, now: number): LockedTest {
  return { id: `${now.toString(36)}-${out.hold}`, at: now, since: sinceWhen(out, now), selection: asked.selection, symbols: asked.symbols, section: out.section, hold: out.hold,
    direction: out.direction, compare: out.compare, count: out.count, oos: asked.oos, trials: out.trials, condition: out.condition,
    found: { cases: out.main.all.count, diff_bps: out.main.all.diff_bps, net_bps: out.main.all.net_bps }, checked: null };
}

/** The same rule locked twice would only look like two proofs. */
export function sameRule(a: LockedTest, b: LockedTest): boolean {
  const key = (x: LockedTest) => JSON.stringify([x.selection.symbol, x.selection.interval, x.selection.source, x.symbols, x.section, x.hold, x.direction, x.compare, x.count]);
  return key(a) === key(b);
}

/** Enough history for the same indicators, and all candles since the lock. `short`: even the longest choice does not reach back. */
export function daysFor(options: number[], asked: number, since: string, now: number): { days: number; short: boolean } {
  const passed = Math.max(0, Math.ceil((now - Date.parse(since)) / 86_400_000)), need = asked + passed;
  const sorted = [...options].sort((a, b) => a - b), days = sorted.find((d) => d >= need) ?? sorted[sorted.length - 1] ?? asked;
  return { days, short: days < passed };
}

export interface Words { level: "few" | "promising" | "open" | "against"; title: string; text: string }
export function forwardWords(f: Omit<ForwardBlock, "cases">, direction: Way): Words {
  if (f.count === 0) return { level: "few", title: "No new case yet", text: f.running ? "One is running and has not ended." : "The condition has not been true on a new candle, or the first case has not ended." };
  if (f.count < ENOUGH) return { level: "few", title: "Too few new cases", text: `${f.count} so far. At least ${ENOUGH} are needed before an average means anything: check again later.` };
  const sign = direction === "up" ? 1 : -1, toward = sign * (f.diff_bps ?? 0), worst = direction === "up" ? f.low_bps : f.high_bps;
  const costs = f.net_bps === null ? "" : f.net_bps > 0 ? " The average case paid for its costs." : " The average case did not pay for its costs.";
  if (toward > 0 && worst !== null && sign * worst > 0) return { level: "promising", title: "Holding up so far", text: `The new cases went your way by more than their own scatter explains.${costs} Markets change: keep checking.` };
  if (toward > 0) return { level: "open", title: "Your way, not yet certain", text: `The new cases went your way, but their range still includes no difference at all.${costs}` };
  return { level: "against", title: "Against it so far", text: `The new cases did no better than any moment in your direction.${costs}` };
}

export function cleanLocked(raw: unknown): LockedTest[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw as Partial<LockedTest>[] : []).flatMap((t): LockedTest[] => {
    const s = t?.selection;
    if (!t || typeof t.id !== "string" || seen.has(t.id) || !Number.isFinite(t.at) || typeof t.since !== "string" || Number.isNaN(Date.parse(t.since))) return [];
    if (!s || typeof s.symbol !== "string" || typeof s.interval !== "string" || typeof s.source !== "string" || !Number.isFinite(s.days)) return [];
    if (!t.section || !Array.isArray(t.section.rules) || !t.section.rules.length || !Number.isInteger(t.hold) || (t.direction !== "up" && t.direction !== "down")) return [];
    seen.add(t.id);
    return [{ id: t.id, at: t.at!, since: t.since, selection: s, symbols: Array.isArray(t.symbols) ? t.symbols.filter((x) => typeof x === "string") : [], section: t.section, hold: t.hold!,
      direction: t.direction, compare: t.compare === "hour" ? "hour" : "any", count: t.count === "first" ? "first" : "every", oos: Number.isFinite(t.oos) ? t.oos! : 0.3,
      trials: Number.isInteger(t.trials) && t.trials! > 0 ? t.trials! : 1, condition: typeof t.condition === "string" ? t.condition.slice(0, 500) : "",
      found: { cases: t.found?.cases ?? 0, diff_bps: t.found?.diff_bps ?? null, net_bps: t.found?.net_bps ?? null }, checked: t.checked?.forward ? t.checked : null }];
  }).sort((a, b) => b.at - a.at).slice(0, MOST_LOCKED);
}

let list: LockedTest[] | null = null;
const listeners = new Set<() => void>();
/** Newest first. */
export function locked(): LockedTest[] {
  if (!list) { try { list = cleanLocked(JSON.parse(localStorage.getItem(FORWARD_KEY) ?? "[]")); } catch { list = []; } }
  return list;
}
export function subscribeLocked(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
/** Returns false if the browser has no room: then nothing is changed. */
export function saveLocked(next: LockedTest[]): boolean {
  try { localStorage.setItem(FORWARD_KEY, JSON.stringify(next)); } catch { return false; }
  list = next;
  for (const fn of listeners) fn();
  return true;
}
/** Only for tests. */
export function forgetLocked(): void { list = null; }
