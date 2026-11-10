import { useState } from "react";

import {
  ApiError,
  api,
  type DataSelection,
  type Meta,
  type Metrics,
  type OptimizeRequest,
  type OptimizeResponse,
  type RankBy,
  type StrategiesResponse,
} from "../api";
import { formatIso, money, parseNumberList, percent, ratio, type Zone } from "../format";
import { DataSelector } from "./DataSelector";
import { StrategyPicker } from "./StrategyForm";

// Shown before any run; the server sends the same text with every result.
export const OVERFIT_WARNING =
  "Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly " +
  "luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.";

interface Props {
  meta: Meta;
  strategies: StrategiesResponse;
  zone: Zone;
}

function defaultGrid(name: string): Record<string, string> {
  if (name === "sma_crossover") return { fast: "5, 10, 20", slow: "30, 50", quantity: "1" };
  if (name === "breakout_atr") return { lookback: "10, 20, 40", atr_period: "14", atr_multiple: "1.5, 2.5", quantity: "1" };
  return {};
}

function MetricCells({ m }: { m: Metrics }) {
  return (
    <>
      <td className={m.net_pnl >= 0 ? "up" : "down"}>{money(m.net_pnl)}</td>
      <td>{m.trades}</td>
      <td>{m.win_rate === null ? "n/a" : percent(m.win_rate * 100)}</td>
      <td>{ratio(m.profit_factor)}</td>
      <td>{ratio(m.sharpe)}</td>
      <td>{money(m.max_drawdown)}</td>
    </>
  );
}

const METRIC_HEADERS = ["Net P&L", "Trades", "Win %", "PF", "Sharpe", "Max DD"];

export function OptimizeTab({ meta, strategies, zone }: Props) {
  const first = strategies.strategies[0]!;
  const [strategyName, setStrategyName] = useState(first.name);
  const strategy = strategies.strategies.find((s) => s.name === strategyName) ?? first;
  const [grid, setGrid] = useState<Record<string, string>>(defaultGrid(first.name));
  const [selection, setSelection] = useState<DataSelection>({
    symbol: "ES", interval: "5m", source: meta.default_source, days: meta.default_lookback_days["5m"] ?? 20,
  });
  const [mode, setMode] = useState<"split" | "walk_forward">("split");
  const [trainFraction, setTrainFraction] = useState("0.7");
  const [folds, setFolds] = useState("4");
  const [rankBy, setRankBy] = useState<RankBy>("net_pnl");
  const [result, setResult] = useState<OptimizeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setError(null);
    let body: OptimizeRequest;
    try {
      const parsed: Record<string, number[]> = {};
      for (const p of strategy.parameters) parsed[p.name] = parseNumberList(grid[p.name] ?? String(p.default));
      body = {
        ...selection, strategy: strategy.name, params: {}, mode, grid: parsed,
        train_fraction: Number(trainFraction), folds: Number(folds), rank_by: rankBy,
      };
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    setBusy(true);
    try {
      setResult(await api.optimize(body));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel">
      <h2>Optimize</h2>
      <div id="opt-warning" className="overfit" role="note">
        <strong>Warning:</strong> {result?.warning ?? OVERFIT_WARNING}
      </div>

      <div className="form-grid">
        <StrategyPicker
          strategies={strategies.strategies}
          selected={strategy}
          idPrefix="opt"
          onSelect={(name) => {
            setStrategyName(name);
            setGrid(defaultGrid(name));
            setResult(null);
          }}
        >
          <p className="small muted">Values to try, separated by commas (at most 60 combinations).</p>
          <div className="param-row">
            {strategy.parameters.map((p) => (
              <label key={p.name} title={p.description}>
                {p.name}
                <input
                  id={`opt-grid-${p.name}`}
                  value={grid[p.name] ?? String(p.default)}
                  onChange={(e) => setGrid({ ...grid, [p.name]: e.target.value })}
                  size={12}
                />
              </label>
            ))}
          </div>
        </StrategyPicker>

        <div className="form-block">
          <div className="param-row">
            <DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix="opt" />
          </div>
          <div className="param-row">
            <label>
              Method
              <select id="opt-mode" value={mode} onChange={(e) => setMode(e.target.value as "split" | "walk_forward")}>
                <option value="split">Train/test split</option>
                <option value="walk_forward">Walk-forward</option>
              </select>
            </label>
            {mode === "split" ? (
              <label title="Share of bars used to choose settings; the rest is the unseen test">
                Train share
                <input id="opt-train" value={trainFraction} onChange={(e) => setTrainFraction(e.target.value)} size={4} />
              </label>
            ) : (
              <label title="Each fold chooses on 3 parts and tests on the next part">
                Folds
                <input id="opt-folds" value={folds} onChange={(e) => setFolds(e.target.value)} size={3} />
              </label>
            )}
            <label>
              Rank by
              <select id="opt-rank" value={rankBy} onChange={(e) => setRankBy(e.target.value as RankBy)}>
                <option value="net_pnl">Net P&L</option>
                <option value="sharpe">Sharpe</option>
                <option value="profit_factor">Profit factor</option>
              </select>
            </label>
            <button id="opt-run" type="button" className="primary" disabled={busy} onClick={() => void run()}>
              {busy ? "Running…" : "Run"}
            </button>
          </div>
        </div>
      </div>

      {error && <div className="banner" role="alert" id="opt-error">{error}</div>}
      {result && result.warnings.length > 0 && (
        <ul className="warnings">{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
      )}

      {result?.mode === "split" && (
        <>
          <p className="small muted">
            In-sample: {formatIso(result.train_window.start, zone)} to {formatIso(result.train_window.end, zone)} (
            {result.train_window.bars} bars). Out-of-sample: {formatIso(result.test_window.start, zone)} to{" "}
            {formatIso(result.test_window.end, zone)} ({result.test_window.bars} bars). Sorted by in-sample {result.rank_by}.
          </p>
          <div className="table-wrap">
            <table id="opt-table">
              <thead>
                <tr>
                  <th rowSpan={2}>Settings</th>
                  <th colSpan={6} className="is">In-sample (used to choose)</th>
                  <th colSpan={6} className="oos">Out-of-sample (unseen)</th>
                </tr>
                <tr>
                  {METRIC_HEADERS.map((h) => <th key={`is-${h}`} className="is">{h}</th>)}
                  {METRIC_HEADERS.map((h) => <th key={`oos-${h}`} className="oos">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr key={JSON.stringify(row.params)}>
                    <td>{Object.entries(row.params).map(([k, v]) => `${k}=${v}`).join(", ")}</td>
                    <MetricCells m={row.in_sample} />
                    <MetricCells m={row.out_of_sample} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {result?.mode === "walk_forward" && (
        <>
          <p id="opt-combined" className="combined">
            Combined out-of-sample: {money(result.combined_out_of_sample.net_pnl)} over{" "}
            {result.combined_out_of_sample.trades} trades. The same folds in-sample:{" "}
            {money(result.combined_out_of_sample.in_sample_net_pnl)}.
          </p>
          <div className="table-wrap">
            <table id="opt-table">
              <thead>
                <tr>
                  <th rowSpan={2}>Fold</th>
                  <th rowSpan={2}>Test period</th>
                  <th rowSpan={2}>Chosen settings</th>
                  <th colSpan={6} className="is">In-sample</th>
                  <th colSpan={6} className="oos">Out-of-sample</th>
                </tr>
                <tr>
                  {METRIC_HEADERS.map((h) => <th key={`is-${h}`} className="is">{h}</th>)}
                  {METRIC_HEADERS.map((h) => <th key={`oos-${h}`} className="oos">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {result.folds.map((f) => (
                  <tr key={f.number}>
                    <td>{f.number}</td>
                    <td>{formatIso(f.test.start, zone)} to {formatIso(f.test.end, zone)}</td>
                    <td>{Object.entries(f.chosen).map(([k, v]) => `${k}=${v}`).join(", ")}</td>
                    <MetricCells m={f.in_sample} />
                    <MetricCells m={f.out_of_sample} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
