/** A backtest's trades on the price chart (brief item 14). */
import type { RiskSettings } from "../api";

export interface ChartTrade { direction: string; quantity: number; entry_price: number; exit_price: number; entry_time: string; exit_time: string; risk?: number; net_pnl: number }

const seconds = (iso: string) => Math.floor(Date.parse(iso) / 1000);

/** The entry, and the stop and target where the trade had them: the stop from the money risked, the target from the settings. */
export function tradeLevels(t: ChartTrade, risk: RiskSettings | null, pointValue: number): { entry: number; stop: number | null; target: number | null } {
  const sign = t.direction === "long" ? 1 : -1, distance = t.risk && t.quantity && pointValue ? t.risk / (t.quantity * pointValue) : 0;
  const reach = risk?.target_mode === "points" ? risk.target_value : risk?.target_mode === "r_multiple" && distance ? risk.target_value * distance : 0;
  return { entry: t.entry_price, stop: distance ? t.entry_price - sign * distance : null, target: reach ? t.entry_price + sign * reach : null };
}

/** An arrow where each trade was entered and a dot where it was left, green for a winner's exit and red for a loser's. */
export function tradeMarkers(trades: readonly ChartTrade[], up: string, down: string) {
  return trades.flatMap((t) => {
    const long = t.direction === "long";
    return [
      { time: seconds(t.entry_time), position: long ? "belowBar" as const : "aboveBar" as const, shape: long ? "arrowUp" as const : "arrowDown" as const, color: long ? up : down },
      { time: seconds(t.exit_time), position: long ? "aboveBar" as const : "belowBar" as const, shape: "circle" as const, color: t.net_pnl > 0 ? up : down },
    ];
  }).sort((a, b) => a.time - b.time);
}
