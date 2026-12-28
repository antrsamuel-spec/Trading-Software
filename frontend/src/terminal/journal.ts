/**
 * The trade journal (D-157): your own trades, typed in by you, counted in R (multiples of what was risked), with a plain
 * statement of whether there are enough of them to mean anything. Kept in this browser only.
 */
import type { Zone } from "../format";
import { zoneClock } from "../format";

export const JOURNAL_KEY = "journal.v1";
export const MOST_TRADES = 2000, ENOUGH_TRADES = 20;

export interface Trade {
  id: string;
  symbol: string;
  side: "long" | "short";
  entry: number;
  stop: number;
  /** null: still open. */
  exit: number | null;
  opened: number;
  closed: number | null;
  setup: string;
  /** Fee and slippage of both orders together, percent of the position. */
  cost: number;
  /** Money lost if the stop is hit, before costs; null: not said. */
  risked: number | null;
  followed: boolean;
  note: string;
}
export type Draft = Omit<Trade, "id">;

/** What is wrong with a trade, or null. */
export function problem(t: Draft): string | null {
  if (!t.symbol) return "Which market?";
  if (!(t.entry > 0)) return "The entry price must be a number above 0.";
  if (!(t.stop > 0)) return "The stop price must be a number above 0: without it there is no R.";
  if (t.side === "long" ? t.stop >= t.entry : t.stop <= t.entry) return `The stop of a ${t.side} trade is ${t.side === "long" ? "below" : "above"} the entry.`;
  if (t.exit !== null && !(t.exit > 0)) return "The exit price must be a number above 0, or empty while the trade is open.";
  if (!(t.cost >= 0 && t.cost <= 10)) return "Costs: from 0 to 10 percent.";
  if (t.risked !== null && !(t.risked > 0)) return "Money risked must be above 0, or empty.";
  if (!Number.isFinite(t.opened)) return "When was it opened?";
  if (t.closed !== null && t.closed < t.opened) return "It cannot be closed before it was opened.";
  return null;
}

/** The result in R after costs: how many times the planned risk was won or lost. null while open. */
export function resultR(t: Trade | Draft): number | null {
  if (t.exit === null) return null;
  const risk = Math.abs(t.entry - t.stop), way = t.side === "long" ? 1 : -1;
  return (way * (t.exit - t.entry) - (t.cost / 100) * t.entry) / risk;
}

export interface Numbers {
  count: number; wins: number; winShare: number; avgWin: number | null; avgLoss: number | null; mean: number; sum: number; profitFactor: number | null;
  /** The range in which the true average may lie (two uncertainties either side); null for one trade. */
  low: number | null; high: number | null;
  /** Largest fall of the running total from its highest point, in R. */
  fall: number;
  money: number | null;
}
/** Results of closed trades, oldest first. */
export function numbers(trades: Trade[]): Numbers | null {
  const closed = trades.filter((t) => t.exit !== null).sort((a, b) => (a.closed ?? a.opened) - (b.closed ?? b.opened));
  if (!closed.length) return null;
  const r = closed.map((t) => resultR(t)!), n = r.length, sum = r.reduce((a, b) => a + b, 0), mean = sum / n;
  const won = r.filter((x) => x > 0), lost = r.filter((x) => x <= 0), gained = won.reduce((a, b) => a + b, 0), given = -lost.reduce((a, b) => a + b, 0);
  const sd = n > 1 ? Math.sqrt(r.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1)) : 0;
  let total = 0, top = 0, fall = 0;
  for (const x of r) { total += x; top = Math.max(top, total); fall = Math.max(fall, top - total); }
  const paid = closed.filter((t) => t.risked !== null);
  return { count: n, wins: won.length, winShare: won.length / n, avgWin: won.length ? gained / won.length : null, avgLoss: lost.length ? given / lost.length : null, mean, sum,
    profitFactor: given > 0 ? gained / given : null, low: n > 1 ? mean - 2 * sd / Math.sqrt(n) : null, high: n > 1 ? mean + 2 * sd / Math.sqrt(n) : null, fall,
    money: paid.length ? paid.reduce((a, t) => a + resultR(t)! * t.risked!, 0) : null };
}

/** What the numbers can and cannot say yet. */
export function judgement(s: Numbers): { level: "few" | "good" | "open" | "bad"; text: string } {
  if (s.count < ENOUGH_TRADES || s.low === null || s.high === null)
    return { level: "few", text: `${s.count} closed ${s.count === 1 ? "trade" : "trades"}: too few to say whether the method makes money. What you can already judge is whether you followed your rules.` };
  if (s.low > 0) return { level: "good", text: "The average is above zero by more than its own scatter. That is evidence, not proof: markets change." };
  if (s.high < 0) return { level: "bad", text: "The average is below zero by more than its own scatter: as traded so far, this loses." };
  const sd = (s.high - s.low) / 4 * Math.sqrt(s.count), needed = s.mean === 0 ? null : Math.ceil((2 * sd / s.mean) ** 2);
  return { level: "open", text: `The average cannot be told apart from zero yet.${needed !== null && needed > s.count && needed < 100_000 ? ` If it stays as it is, about ${needed.toLocaleString("en-US")} trades would be needed to tell.` : ""}` };
}

export interface Group { name: string; rows: { label: string; count: number; mean: number; winShare: number; sum: number }[] }
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** The closed trades split in the ways worth a look. Many splits: one of them looks special by luck. */
export function groups(trades: Trade[], zone: Zone): Group[] {
  const closed = trades.filter((t) => t.exit !== null), clock = zoneClock(zone);
  const at = (t: Trade) => new Date(t.opened + clock(Math.floor(t.opened / 1000 / 3600) * 3600) * 1000);
  const split = (name: string, key: (t: Trade) => string, order?: string[]): Group => {
    const by = new Map<string, number[]>();
    for (const t of closed) { const k = key(t); by.set(k, [...(by.get(k) ?? []), resultR(t)!]); }
    const labels = order ? order.filter((l) => by.has(l)) : [...by.keys()].sort((a, b) => by.get(b)!.length - by.get(a)!.length);
    return { name, rows: labels.map((label) => { const r = by.get(label)!, sum = r.reduce((a, b) => a + b, 0); return { label, count: r.length, mean: sum / r.length, winShare: r.filter((x) => x > 0).length / r.length, sum }; }) };
  };
  return [split("Setup", (t) => t.setup || "none named"), split("Rules", (t) => (t.followed ? "followed" : "broken"), ["followed", "broken"]),
    split("Side", (t) => t.side, ["long", "short"]), split("Weekday", (t) => DAYS[at(t).getUTCDay()]!, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
    split("Time of day", (t) => { const h = Math.floor(at(t).getUTCHours() / 4) * 4; return `${String(h).padStart(2, "0")}-${String(h + 4).padStart(2, "0")}`; }, ["00-04", "04-08", "08-12", "12-16", "16-20", "20-24"])];
}

/** The same columns as the lesson, one row per trade. */
export function journalTable(trades: Trade[]): { head: string[]; rows: string[][] } {
  const iso = (ms: number | null) => (ms === null ? "" : new Date(ms).toISOString());
  return { head: ["market", "side", "opened_utc", "closed_utc", "entry", "stop", "exit", "costs_percent", "result_r", "risked", "result_money", "setup", "rules_followed", "note"],
    rows: [...trades].sort((a, b) => a.opened - b.opened).map((t) => { const r = resultR(t); return [t.symbol, t.side, iso(t.opened), iso(t.closed), String(t.entry), String(t.stop), t.exit === null ? "" : String(t.exit), String(t.cost),
      r === null ? "" : r.toFixed(3), t.risked === null ? "" : String(t.risked), r === null || t.risked === null ? "" : (r * t.risked).toFixed(2), t.setup, t.followed ? "yes" : "no", t.note]; }) };
}

export function cleanTrades(raw: unknown): Trade[] {
  const seen = new Set<string>(), num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : NaN);
  return (Array.isArray(raw) ? raw as Partial<Trade>[] : []).flatMap((t): Trade[] => {
    if (!t || typeof t.id !== "string" || seen.has(t.id) || typeof t.symbol !== "string" || !/^[\p{L}\p{N}_]{1,24}$/u.test(t.symbol) || (t.side !== "long" && t.side !== "short")) return [];
    const trade: Trade = { id: t.id, symbol: t.symbol, side: t.side, entry: num(t.entry), stop: num(t.stop), exit: t.exit === null || t.exit === undefined ? null : num(t.exit), opened: num(t.opened),
      closed: t.closed === null || t.closed === undefined ? null : num(t.closed), setup: typeof t.setup === "string" ? t.setup.slice(0, 40) : "", cost: num(t.cost), risked: t.risked === null || t.risked === undefined ? null : num(t.risked),
      followed: t.followed !== false, note: typeof t.note === "string" ? t.note.slice(0, 500) : "" };
    if (problem(trade) !== null) return [];
    seen.add(t.id);
    return [trade];
  }).sort((a, b) => b.opened - a.opened).slice(0, MOST_TRADES);
}

let list: Trade[] | null = null;
const listeners = new Set<() => void>();
/** Newest first. */
export function trades(): Trade[] {
  if (!list) { try { list = cleanTrades(JSON.parse(localStorage.getItem(JOURNAL_KEY) ?? "[]")); } catch { list = []; } }
  return list;
}
export function subscribeTrades(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
function save(next: Trade[]): boolean {
  try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(next)); } catch { return false; }
  list = next;
  for (const fn of listeners) fn();
  return true;
}
/** Adds a trade, or replaces the one with `id`. Returns what is wrong, or null. */
export function keepTrade(draft: Draft, id?: string, now = Date.now()): string | null {
  const wrong = problem(draft);
  if (wrong) return wrong;
  const all = trades();
  if (!id && all.length >= MOST_TRADES) return `The journal holds at most ${MOST_TRADES} trades. Save it as a file and delete old ones.`;
  const trade: Trade = { ...draft, id: id ?? `${now.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`, closed: draft.exit === null ? null : draft.closed ?? Math.max(now, draft.opened) };
  return save([trade, ...all.filter((t) => t.id !== trade.id)].sort((a, b) => b.opened - a.opened)) ? null : "The browser has no room to keep it.";
}
export function deleteTrade(id: string): void { save(trades().filter((t) => t.id !== id)); }
/** Only for tests. */
export function forgetTrades(): void { list = null; }
