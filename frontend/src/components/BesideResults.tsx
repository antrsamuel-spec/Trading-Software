/** Beside a backtest's figures: buying and holding over the same window (item 15), and the results split up (item 16). */
import { useState } from "react";

import type { BacktestResponse } from "../api";
import { money, percent } from "../format";

/** Slippage is already inside the fill prices, so it is added back with the commission; funding received lowers the costs. */
export function costBreakdown(m: { net_pnl: number; total_commission: number; total_slippage: number; total_funding?: number }) {
  const costs = m.total_commission + m.total_slippage - (m.total_funding ?? 0), gross = m.net_pnl + costs;
  return { gross, costs, warning: gross <= 0 ? "Lost money even before costs." : costs > gross ? "Costs are larger than the profit before costs: the trading itself made money and the fees took it." : "" };
}

export function CostLine({ result }: { result: BacktestResponse }) {
  const m = result.metrics, c = costBreakdown(m);
  if (!m.trades) return null;
  return (
    <p className="small" id="bt-costs-line">
      Before costs {money(c.gross)} · commission {money(-m.total_commission)} · slippage {money(-m.total_slippage)}{m.total_funding ? ` · funding ${money(m.total_funding)}` : ""} · net <b className={m.net_pnl >= 0 ? "up" : "down"}>{money(m.net_pnl)}</b>
      {c.warning && <span className="down"> · {c.warning}</span>}
    </p>
  );
}

export function BenchmarkLine({ result }: { result: BacktestResponse }) {
  const b = result.benchmark_metrics;
  if (!b) return null;
  return (
    <p className="muted small" id="bt-benchmark">
      Buying {result.symbol} with the same money at the start and holding it (no leverage, same costs{b.funding ? `, funding ${money(b.funding)}` : ""}):
      {" "}net {money(b.net_pnl)} ({percent(b.return_pct)}), max drawdown {money(b.max_drawdown)} ({percent(b.max_drawdown_pct)}).
      The strategy: {money(result.metrics.net_pnl)}. The grey line in the equity curve.
    </p>
  );
}

export function SplitTable({ result }: { result: BacktestResponse }) {
  const [by, setBy] = useState("Side");
  const names = Object.keys(result.splits ?? {}), rows = result.splits?.[by] ?? [];
  if (!result.trades.length || !names.length) return null;
  return (
    <section id="bt-splits">
      <div className="trades-head">
        <h3>Results split up</h3>
        <label className="small">By <select id="bt-split-by" value={by} onChange={(e) => setBy(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</select></label>
        <span className="muted small">By the time each trade was entered. A group with few trades says very little.</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{by}</th><th>Trades</th><th>Win rate</th><th>Net P&L</th><th>Per trade</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.group}><td>{r.group}</td><td>{r.trades}</td><td>{percent(r.win_rate * 100)}</td>
              <td className={r.net_pnl > 0 ? "up" : "down"}>{money(r.net_pnl)}</td><td>{money(r.expectancy)}</td></tr>))}</tbody>
        </table>
      </div>
    </section>
  );
}
