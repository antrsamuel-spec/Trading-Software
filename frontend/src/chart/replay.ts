/** Replaying past candles one at a time, with practice trades that are kept apart from the journal (brief item 19). */
import type { Bar, BarsResponse } from "../api";

/** Indicators that read something other than the candles shown, which could know more than the replayed moment. */
export const REPLAY_HIDDEN = ["liq", "bubbles", "spotdelta", "divergence", "expected", "delta", "cumdelta", "absorption"];

/** How many candles are visible when a replay starts at `time` (seconds). */
export const startAt = (bars: readonly Bar[], time: number): number => Math.max(1, bars.filter((b) => b.time < time).length);

/** What the chart is given: the first `n` candles and nothing that lies ahead of them. */
export const replayPayload = (base: BarsResponse, bars: readonly Bar[], n: number): BarsResponse =>
  ({ ...base, bars: bars.slice(0, n), rolls: [], observed_rolls: [] });

export type Side = "long" | "short";
export interface Done { side: Side; entry: number; exit: number; opened: number; closed: number; percent: number }
export interface Practice { waiting: Side | "close" | null; position: { side: Side; entry: number; time: number } | null; trades: Done[] }
export const NO_PRACTICE: Practice = { waiting: null, position: null, trades: [] };

export const order = (p: Practice, what: Side | "close"): Practice => ({ ...p, waiting: what });

/** The order waiting is filled at the open of the candle just revealed. */
export function fill(p: Practice, next: Bar): Practice {
  if (!p.waiting) return p;
  let { position } = p;
  const trades = [...p.trades];
  if (position && position.side !== p.waiting) {
    const percent = ((position.side === "long" ? 1 : -1) * (next.open - position.entry) / position.entry) * 100;
    trades.push({ side: position.side, entry: position.entry, exit: next.open, opened: position.time, closed: next.time, percent });
    position = null;
  }
  if (p.waiting !== "close" && !position) position = { side: p.waiting, entry: next.open, time: next.time };
  return { waiting: null, position, trades };
}
