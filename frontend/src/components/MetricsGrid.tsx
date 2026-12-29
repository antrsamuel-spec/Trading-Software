import type { Metrics } from "../api";
import { money, percent, ratio } from "../format";

export const METRIC_ROWS: { key: keyof Metrics; label: string; show: (m: Metrics) => string; help: string }[] = [
  { key: "net_pnl", label: "Net P&L", show: (m) => money(m.net_pnl), help: "After commission, slippage and funding payments" },
  { key: "trades", label: "Trades", show: (m) => String(m.trades), help: "Closed round trips" },
  { key: "win_rate", label: "Win rate", show: (m) => (m.win_rate === null ? "n/a" : percent(m.win_rate * 100)), help: "Share of trades with net P&L > 0" },
  { key: "average_win", label: "Average win", show: (m) => money(m.average_win), help: "Mean net P&L of winners" },
  { key: "average_loss", label: "Average loss", show: (m) => money(m.average_loss), help: "Mean net P&L of the rest (≤ 0)" },
  { key: "profit_factor", label: "Profit factor", show: (m) => (m.profit_factor === null ? "n/a (no losers)" : ratio(m.profit_factor)), help: "Sum of wins / sum of losses" },
  { key: "max_drawdown", label: "Max drawdown", show: (m) => `${money(m.max_drawdown)} (${percent(m.max_drawdown_pct)})`, help: "Largest fall from a previous equity peak, checked at every candle, so losses of trades still open count" },
  { key: "sharpe", label: "Sharpe ratio", show: (m) => ratio(m.sharpe), help: "Daily returns, annualized with √252, risk-free 0" },
  { key: "expectancy", label: "Expectancy", show: (m) => (m.expectancy == null ? "n/a" : money(m.expectancy)), help: "Average net result of one trade" },
  { key: "average_r", label: "Average R", show: (m) => (m.average_r == null ? "n/a (no stops)" : `${ratio(m.average_r)} R`), help: "Result ÷ money risked to the stop set on entry, averaged over the trades that had a stop" },
  { key: "sortino", label: "Sortino ratio", show: (m) => (m.sortino == null ? "n/a" : ratio(m.sortino)), help: "Like Sharpe, but only losing days count as risk" },
  { key: "calmar", label: "Calmar ratio", show: (m) => (m.calmar == null ? "n/a" : ratio(m.calmar)), help: "Return per year ÷ max drawdown, both in percent. Shown from 30 trading days; over a short test it swings widely" },
  { key: "longest_losing_streak", label: "Longest losing streak", show: (m) => String(m.longest_losing_streak ?? 0), help: "Most trades in a row that did not win" },
  { key: "longest_underwater_days", label: "Time under water", show: (m) => `${ratio(m.longest_underwater_days ?? 0)} days`, help: "Longest time from an equity peak to the next new one, or to the end" },
  { key: "average_mae", label: "Average worst point (MAE)", show: (m) => (m.average_mae == null ? "n/a" : money(m.average_mae)), help: "How far a trade stood against you at its worst while open, on average" },
  { key: "average_mfe", label: "Average best point (MFE)", show: (m) => (m.average_mfe == null ? "n/a" : money(m.average_mfe)), help: "How far a trade stood in your favour at its best while open, on average" },
  { key: "time_in_market_pct", label: "Time in market (exposure)", show: (m) => percent(m.time_in_market_pct), help: "Share of bars with a position open" },
  { key: "total_commission", label: "Commission paid", show: (m) => money(m.total_commission), help: "All fills" },
  { key: "total_slippage", label: "Slippage cost", show: (m) => money(m.total_slippage), help: "Ticks of slippage × tick value" },
  { key: "total_funding", label: "Funding", show: (m) => (m.total_funding ? `${m.total_funding > 0 ? "+" : ""}${money(m.total_funding)}` : money(0)), help: "What the perpetual contract paid (+) or cost (−) while positions were open. The dividends of shares are part of it. Included in the net P&L" },
];

export function MetricsGrid({ metrics, id }: { metrics: Metrics; id: string }) {
  return (
    <dl id={id} className="metrics">
      {METRIC_ROWS.map((row) => (
        <div key={row.key} className="metric" title={row.help}>
          <dt>{row.label}</dt>
          <dd className={row.key === "net_pnl" ? (metrics.net_pnl >= 0 ? "up" : "down") : ""}>{row.show(metrics)}</dd>
        </div>
      ))}
    </dl>
  );
}
