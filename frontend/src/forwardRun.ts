/**
 * Forward tests of a strategy (brief item 13): the rule, its settings and costs are frozen; only trades entered afterwards
 * are counted. Each is written to a log once, chained by hashes so that an edit shows. Checks happen when asked for in the
 * app, on the same engine as the backtest, so fills and costs are simulated in the same way.
 */
import type { BacktestRequest, TradeRow } from "./api";
import { fingerprint } from "./trials";

export const FORWARD_RUN_KEY = "forwardrun.v1";
export const MOST_RUNS = 10, ENOUGH_FORWARD = 20, MOST_LOG = 1000;

export interface Stats { trades: number; win_rate: number | null; mean: number | null; sd: number | null }
export interface LogEntry { entry_time: string; exit_time: string; direction: string; entry_price: number; exit_price: number; reason: string; percent: number; seen: number; hash: string }
export interface Run { id: string; at: number; body: BacktestRequest; words: string; found: Stats; log: LogEntry[]; checked: number | null; changed: number }
type Traded = Pick<TradeRow, "direction" | "quantity" | "entry_time" | "entry_price" | "exit_time" | "exit_price" | "net_pnl" | "exit_reason">;

/** Net result as a share of the position: it does not depend on how large the account happened to be. */
const percent = (t: Traded, point: number) => (t.net_pnl / (t.quantity * t.entry_price * point)) * 100;

export function statsOf(values: number[]): Stats {
  const n = values.length, mean = n ? values.reduce((a, b) => a + b, 0) / n : null;
  return { trades: n, win_rate: n ? values.filter((v) => v > 0).length / n : null, mean, sd: n > 1 ? Math.sqrt(values.reduce((a, v) => a + (v - mean!) ** 2, 0) / (n - 1)) : null };
}

export function startRun(body: BacktestRequest, words: string, backtest: { trades: Traded[]; point: number }, at: number): Run {
  const { start: _s, end: _e, ...frozen } = body;
  return { id: `${at.toString(36)}-${fingerprint(frozen)}`, at, body: frozen, words, found: statsOf(backtest.trades.filter((t) => t.exit_reason !== "end of data").map((t) => percent(t, backtest.point))), log: [], checked: null, changed: 0 };
}

const link = (run: Run, previous: string, e: Omit<LogEntry, "hash">) => fingerprint([run.id, previous, e.entry_time, e.exit_time, e.direction, e.entry_price, e.exit_price, e.reason, e.percent, e.seen]);
export const chainOk = (run: Run): boolean => run.log.every((e, i) => e.hash === link(run, run.log[i - 1]?.hash ?? "", e));

/** Adds the trades not logged yet. One logged before that now comes out differently is kept as logged, and counted. */
export function checkRun(run: Run, trades: Traded[], point: number, now: number): Run {
  const log = [...run.log], have = new Map(log.map((e) => [`${e.entry_time}|${e.direction}`, e]));
  let changed = 0;
  for (const t of trades) {
    if (Date.parse(t.entry_time) <= run.at || t.exit_reason === "end of data") continue;
    const old = have.get(`${t.entry_time}|${t.direction}`);
    if (old) { if (old.entry_price !== t.entry_price || old.exit_price !== t.exit_price) changed++; continue; }
    if (log.length >= MOST_LOG) break;
    const e = { entry_time: t.entry_time, exit_time: t.exit_time, direction: t.direction, entry_price: t.entry_price, exit_price: t.exit_price, reason: t.exit_reason, percent: percent(t, point), seen: now };
    log.push({ ...e, hash: link(run, log[log.length - 1]?.hash ?? "", e) });
  }
  return { ...run, log, checked: now, changed };
}

export function compareRun(run: Run): { level: "few" | "drift" | "within" | "better"; text: string; forward: Stats } {
  const forward = statsOf(run.log.map((e) => e.percent)), { found } = run;
  if (forward.trades < ENOUGH_FORWARD || found.mean === null || found.sd === null)
    return { level: "few", forward, text: `${forward.trades} new ${forward.trades === 1 ? "trade" : "trades"}: too few to compare. At least ${ENOUGH_FORWARD} are needed.` };
  const range = (2 * found.sd) / Math.sqrt(forward.trades);
  if (forward.mean! < found.mean - range) return { level: "drift", forward, text: "Warning: the average new trade is below what the backtest's scatter explains. The rule is not behaving as tested." };
  if (forward.mean! > found.mean + range) return { level: "better", forward, text: "The average new trade is above the backtest's range. That can be luck as much as a change." };
  return { level: "within", forward, text: "The new trades are within the range the backtest's scatter allows." };
}

export function cleanRuns(raw: unknown): Run[] {
  return (Array.isArray(raw) ? raw as Partial<Run>[] : []).flatMap((r): Run[] =>
    r && typeof r.id === "string" && Number.isFinite(r.at) && r.body && typeof r.body.strategy === "string" && typeof r.body.symbol === "string" && Array.isArray(r.log) && r.found
      ? [{ id: r.id, at: r.at!, body: r.body, words: String(r.words ?? ""), found: r.found, log: r.log.slice(0, MOST_LOG), checked: r.checked ?? null, changed: r.changed ?? 0 }] : []).slice(0, MOST_RUNS);
}
export function storedRuns(): Run[] { try { return cleanRuns(JSON.parse(localStorage.getItem(FORWARD_RUN_KEY) ?? "[]")); } catch { return []; } }
export function keepRuns(runs: Run[]): boolean { try { localStorage.setItem(FORWARD_RUN_KEY, JSON.stringify(runs)); return true; } catch { return false; } }
