import { useEffect, useMemo, useState } from "react";

import { LearnLink } from "../academy/LearnLink";
import { HypotheticalNotice } from "../legal/Notices";
import {
  ApiError,
  api,
  type DataSelection,
  type Meta,
  type Metrics,
  type OptimizeRequest,
  type OptimizeResponse,
  type RankBy,
  type RiskSettings,
  type StrategiesResponse,
} from "../api";
import { formatIso, money, parseNumberList, percent, ratio, type Zone } from "../format";
import { costFields, gridAround, orderflowSelection, ownRisk, positioningSelection, standardCosts, type Costs, type RobustnessSeed, type Setup } from "../setup";
import { addRow, combinations, fingerprint, setupRule } from "../trials";
import { TrialLine } from "./ResearchLog";
import { DataSelector, defaultSymbol } from "./DataSelector";
import { StabilityHeatmap } from "./StabilityHeatmap";
import { CostsForm, describeRisk, RiskForm, Step } from "./Forms";
import { StrategyPicker } from "./StrategyForm";

// Shown before any run; the server sends the same text with every result.
export const OVERFIT_WARNING =
  "Choosing settings by testing many combinations on the same data overfits: the best in-sample result is partly " +
  "luck and usually looks worse on new data. Judge settings by their out-of-sample column, and treat even that with caution.";

interface Props {
  meta: Meta;
  strategies: StrategiesResponse;
  zone: Zone;
  seed: { setup: Setup; version: number } | null;
  onRobustness: (seed: RobustnessSeed) => void;
}

function defaultGrid(name: string): Record<string, string> {
  if (name === "sma_crossover") return { fast: "5, 10, 20", slow: "30, 50", quantity: "1" };
  if (name === "breakout_atr") return { lookback: "10, 20, 40", atr_period: "14", atr_multiple: "1.5, 2.5", quantity: "1" };
  if (name === "stacked_imbalance") return { stack: "2, 3, 4", hold_bars: "4, 8", quantity: "1" };
  if (name === "delta_divergence") return { lookback: "10, 20, 40", hold_bars: "4, 8", quantity: "1" };
  if (name === "delta_momentum") return { lookback: "6, 12", threshold: "0.05, 0.1, 0.2", hold_bars: "4, 8", quantity: "1" };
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

export function OptimizeTab({ meta, strategies, zone, seed, onRobustness }: Props) {
  const first = strategies.strategies[0]!;
  const [strategyName, setStrategyName] = useState(first.name);
  const strategy = strategies.strategies.find((s) => s.name === strategyName) ?? first;
  const [grid, setGrid] = useState<Record<string, string>>(defaultGrid(first.name));
  const [selection, setSelection] = useState<DataSelection>({
    symbol: defaultSymbol(meta), interval: "5m", source: meta.default_source, days: meta.default_lookback_days["5m"] ?? 20,
  });
  const [mode, setMode] = useState<"split" | "walk_forward">("split");
  const [trainFraction, setTrainFraction] = useState("0.7");
  const [folds, setFolds] = useState("4");
  const [rankBy, setRankBy] = useState<RankBy>("net_pnl");
  const [result, setResult] = useState<OptimizeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const standard = useMemo(() => standardCosts(meta, strategies), [meta, strategies]);
  const [risk, setRisk] = useState<RiskSettings | null>(null);
  const [costs, setCosts] = useState<Costs>(standard);
  const [riskGrid, setRiskGrid] = useState<Record<string, string>>({});
  const [seededFrom, setSeededFrom] = useState<string | null>(null);

  // "Optimize this setup" in the Backtest window hands over the exact setup.
  useEffect(() => {
    if (!seed) return;
    const s = seed.setup;
    const info = strategies.strategies.find((x) => x.name === s.strategy);
    if (!info) return;
    setStrategyName(s.strategy);
    // Builder strategies have many settings: vary the first two, keep the rest (D-069).
    setGrid(gridAround(info, s.params, s.strategy.startsWith("builder:") ? 2 : Infinity));
    setSelection(s.selection);
    setRisk(s.risk);
    setCosts(s.costs);
    setRiskGrid(s.risk && s.risk.target_mode !== "none" ? { target_value: String(s.risk.target_value) } : {});
    setResult(null);
    setSeededFrom(`${info.label} on ${s.selection.symbol} ${s.selection.interval}, ${s.selection.days} days` +
      (s.risk ? ", with risk management" : ""));
  }, [seed, strategies.strategies]);

  const run = async () => {
    setError(null);
    let body: OptimizeRequest;
    try {
      const parsed: Record<string, number[]> = {};
      for (const p of strategy.parameters) parsed[p.name] = parseNumberList(grid[p.name] ?? String(p.default));
      if (risk) {
        for (const [key, text] of Object.entries(riskGrid)) if (text.trim()) parsed[`risk.${key}`] = parseNumberList(text);
      }
      body = {
        ...selection, strategy: strategy.name, params: {}, mode, grid: parsed, risk,
        ...costFields(meta, selection.symbol, costs),
        train_fraction: Number(trainFraction), folds: Number(folds), rank_by: rankBy,
      };
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    setBusy(true);
    try {
      const at = Date.now(), out = await api.optimize(body);
      setResult(out);
      const tried = out.mode === "split" ? out.rows.map((r) => r.params) : combinations(body.grid);
      addRow("optimize", `${strategy.label} on ${selection.symbol} ${selection.interval}: ${tried.length} settings, ${out.mode === "split" ? "train/test split" : "walk-forward"}`,
        tried.map((params) => fingerprint(setupRule({ strategy: strategy.name, params, selection, risk }, strategy.version))), at);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel">
      <h2 className="with-learn">Optimize <LearnLink lesson="overfitting" label="Learn" /></h2>
      <div id="opt-warning" className="overfit" role="note">
        <strong>Warning:</strong> {result?.warning ?? OVERFIT_WARNING}
      </div>

      {seededFrom && (
        <div id="opt-seed-note" className="ok">Loaded from the Backtest window: {seededFrom}. Adjust anything below.</div>
      )}

      <Step n={1} title="Strategy and market" hint="What to optimize. Filled in automatically by Optimize this setup in the Backtest window." id="opt-step-setup">
        <StrategyPicker
          strategies={strategies.strategies}
          selected={strategy}
          idPrefix="opt"
          onSelect={(name) => {
            setStrategyName(name);
            setGrid(defaultGrid(name));
            const picked = strategies.strategies.find((s) => s.name === name);
            if (picked?.builder) setRisk(ownRisk(picked, strategies.risk_defaults));
            if (strategies.strategies.find((s) => s.name === name)?.needs_orderflow) {
              setSelection((s) => orderflowSelection(meta, s));
            } else if (picked?.needs_alt) {
              setSelection((s) => positioningSelection(meta, s));
            }
            setResult(null);
            setSeededFrom(null);
          }}
        />
        <div className="param-row">
          <DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix="opt" orderflow={!!strategy.needs_orderflow} positioning={!!strategy.needs_alt} />
        </div>
      </Step>

      <Step n={2} title="Risk management, fees and slippage" hint="Kept fixed while settings are varied, except any risk values you choose to vary in step 3." id="opt-step-risk">
        <RiskForm value={risk} defaults={strategies.risk_defaults} onChange={setRisk} idPrefix="opt" />
        <CostsForm meta={meta} symbol={selection.symbol} value={costs} standard={standard} onChange={setCosts} idPrefix="opt" />
      </Step>

      <Step n={3} title="Settings to vary" hint="Values to try, separated by commas. At most 60 combinations in total." id="opt-step-grid">
        <div className="param-row">
          {strategy.parameters.map((p) => (
            <label key={p.name} title={p.description}>
              {p.name}
              <input id={`opt-grid-${p.name}`} value={grid[p.name] ?? String(p.default)} size={12}
                onChange={(e) => setGrid({ ...grid, [p.name]: e.target.value })} />
            </label>
          ))}
        </div>
        {risk && (
          <div className="param-row">
            {risk.stop_mode !== "strategy" && risk.stop_mode !== "none" && (
              <label title="Leave empty to keep the value from step 2">
                stop value
                <input id="opt-grid-risk.stop_value" value={riskGrid.stop_value ?? ""} size={12} placeholder={String(risk.stop_value)}
                  onChange={(e) => setRiskGrid({ ...riskGrid, stop_value: e.target.value })} />
              </label>
            )}
            {risk.target_mode !== "none" && (
              <label title="Leave empty to keep the value from step 2">
                {risk.target_mode === "r_multiple" ? "reward (R)" : "target points"}
                <input id="opt-grid-risk.target_value" value={riskGrid.target_value ?? ""} size={12} placeholder={String(risk.target_value)}
                  onChange={(e) => setRiskGrid({ ...riskGrid, target_value: e.target.value })} />
              </label>
            )}
            <span className="muted small">{describeRisk(risk)}</span>
          </div>
        )}
      </Step>

      <Step n={4} title="Method and run" hint="Results always show in-sample beside out-of-sample." id="opt-step-run">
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
              <option value="net_pnl">Net P&amp;L</option>
              <option value="sharpe">Sharpe</option>
              <option value="profit_factor">Profit factor</option>
            </select>
          </label>
          <button id="opt-run" type="button" className="primary" disabled={busy} onClick={() => void run()}>
            {busy ? "Running…" : "Run"}
          </button>
        </div>
        <TrialLine id="opt-trials" />
      </Step>

      {error && <div className="banner" role="alert" id="opt-error">{error}</div>}
      {result && result.warnings.length > 0 && (
        <ul className="warnings">{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
      )}

      {result && <h3 className="results-title">Results</h3>}
      {result && <HypotheticalNotice />}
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
          <StabilityHeatmap rows={result.rows} money={money} />
          {result.rows.length > 0 && (
            <div className="param-row">
              <button id="opt-robustness" type="button" onClick={() => {
                const top = result.rows[0]!;
                onRobustness({
                  setup: { strategy: strategy.name, params: top.params, selection, risk, costs },
                  trials: result.rows.length,
                  trialSharpes: result.rows.map((r) => r.in_sample.sharpe).filter((s): s is number => s !== null),
                  origin: `the optimizer (top in-sample of ${result.rows.length} settings)`,
                });
              }}>
                Test the top setting's robustness →
              </button>
              <span className="muted small">Passes on how many settings were tried, so luck from searching is accounted for.</span>
            </div>
          )}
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
