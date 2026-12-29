import { useEffect, useMemo, useRef, useState } from "react";

import { LearnLink } from "../academy/LearnLink";
import { HypotheticalNotice } from "../legal/Notices";
import {
  ApiError,
  api,
  type BacktestRequest,
  type BacktestResponse,
  type DataSelection,
  type Meta,
  type RiskSettings,
  type StrategiesResponse,
} from "../api";
import { formatIso, money, type Zone } from "../format";
import { costFields, orderflowSelection, ownRisk, positioningSelection, standardCosts, type Costs, type RobustnessSeed, type Setup } from "../setup";
import { DataSelector, defaultSymbol } from "./DataSelector";
import { CostsForm, describeRisk, RiskForm, Step } from "./Forms";
import { FreshnessBadge } from "./FreshnessBadge";
import { BenchmarkLine, CostLine, SplitTable } from "./BesideResults";
import { MetricsGrid } from "./MetricsGrid";
import { TradeChart } from "./TradeChart";
import { ForwardTest } from "./ForwardTest";
import { SeriesChart } from "./SeriesChart";
import { defaultParamText, parseParams, StrategyPicker, type ParamText } from "./StrategyForm";
import { palette } from "../theme";
import { addRow, fingerprint, setupRule, sharpeT } from "../trials";
import { ResultBar, TrialLine } from "./ResearchLog";

const MAX_TRADE_ROWS = 500;

interface Props {
  meta: Meta;
  strategies: StrategiesResponse;
  zone: Zone;
  onOptimize: (setup: Setup) => void;
  onRobustness: (seed: RobustnessSeed) => void;
  seed?: { setup: Setup; version: number } | null;
  onPortfolio?: (setup: Setup) => void;
}

/** The trade list as a file: the engine runs in this browser, so the CSV is fetched from it and saved (D-092). */
async function downloadCsv(fingerprint: string) {
  const text = await api.tradesCsv(fingerprint);
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `OBRIUM_trades-${fingerprint.slice(0, 12)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BacktestTab({ meta, strategies, zone, onOptimize, onRobustness, seed, onPortfolio }: Props) {
  const first = strategies.strategies[0]!;
  const standard = useMemo(() => standardCosts(meta, strategies), [meta, strategies]);
  const [strategyName, setStrategyName] = useState(first.name);
  const strategy = strategies.strategies.find((s) => s.name === strategyName) ?? first;
  const [paramText, setParamText] = useState<ParamText>(defaultParamText(first));
  const [selection, setSelection] = useState<DataSelection>({
    symbol: defaultSymbol(meta), interval: "5m", source: meta.default_source, days: meta.default_lookback_days["5m"] ?? 20,
  });
  const [risk, setRisk] = useState<RiskSettings | null>(null);
  const [costs, setCosts] = useState<Costs>(standard);
  const [result, setResult] = useState<BacktestResponse | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [ran, setRan] = useState<{ body: BacktestRequest; words: string } | null>(null);
  useEffect(() => setPicked(null), [result?.fingerprint]);
  const [previousFingerprint, setPreviousFingerprint] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // A setup sent from the strategy builder.
  const appliedSeed = useRef(0);
  useEffect(() => {
    if (!seed || seed.version === appliedSeed.current) return;
    const info = strategies.strategies.find((s) => s.name === seed.setup.strategy);
    if (!info) return; // the strategy list is still reloading; this runs again when it arrives
    appliedSeed.current = seed.version;
    setStrategyName(info.name);
    setParamText({ ...defaultParamText(info), ...Object.fromEntries(Object.entries(seed.setup.params).map(([k, v]) => [k, String(v)])) });
    setSelection(seed.setup.selection);
    setRisk(seed.setup.risk);
    setCosts(seed.setup.costs);
    setResult(null);
    setStatus(`Loaded ${info.label} from the strategy builder.`);
  }, [seed, strategies.strategies]);

  const selectStrategy = (name: string) => {
    const next = strategies.strategies.find((s) => s.name === name);
    if (!next) return;
    setStrategyName(name);
    setParamText(defaultParamText(next));
    setRisk(ownRisk(next, strategies.risk_defaults));
    if (next.needs_orderflow) setSelection((s) => orderflowSelection(meta, s));
    else if (next.needs_alt) setSelection((s) => positioningSelection(meta, s));
  };

  const currentSetup = (): Setup => ({
    strategy: strategy.name, params: parseParams(strategy, paramText), selection, risk, costs,
  });

  const ruleOf = (s: Setup) => fingerprint(setupRule(s, strategies.strategies.find((x) => x.name === s.strategy)?.version));
  const inWords = (s: Setup) => `${strategy.label} on ${s.selection.symbol} ${s.selection.interval}, ${Object.entries(s.params).map(([k, v]) => `${k}=${v}`).join(", ")}`;
  const [tested, setTested] = useState<string | null>(null);
  const lock = () => {
    try { const s = currentSetup(); addRow("lock", inWords(s), [ruleOf(s)]); setStatus("Locked. From now on this rule is the one you said you would test."); setError(null); }
    catch (e) { setError((e as Error).message); }
  };

  const run = async (sameData: boolean) => {
    setError(null);
    let body: BacktestRequest, rule = tested, words = "";
    const at = Date.now();
    try {
      const setup = currentSetup();
      if (!sameData) { rule = ruleOf(setup); words = inWords(setup); }
      body = { ...setup.selection, strategy: setup.strategy, params: setup.params, risk: setup.risk,
               ...costFields(meta, setup.selection.symbol, setup.costs) };
      if (sameData && result) {
        body = { ...body, ...pinnedTo(result), params: result.params, strategy: result.strategy, risk: result.risk };
      }
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    setBusy(true);
    setStatus("Running…");
    try {
      const response = await api.backtest(body);
      setPreviousFingerprint(sameData && result ? result.fingerprint : null);
      setResult(response);
      setRan({ body, words: words || inWords(currentSetup()) });
      setTested(rule);
      if (!sameData && rule) {
        const t = sharpeT(response.metrics.sharpe, response.data_window.start, response.data_window.end);
        addRow("backtest", `${words}${t === null ? "" : `: t = ${t.toFixed(2)}`}`, [rule], at);
      }
      setStatus(`Done: ${response.metrics.trades} trades over ${response.data_window.bars} bars.`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
      setStatus("");
    } finally {
      setBusy(false);
    }
  };

  const optimize = () => {
    try {
      onOptimize(currentSetup());
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const trades = useMemo(() => result?.trades.slice(0, MAX_TRADE_ROWS) ?? [], [result]);
  const funded = !!result?.metrics.total_funding;
  const repro =
    previousFingerprint === null || !result
      ? null
      : previousFingerprint === result.fingerprint
        ? "Identical to the previous run (same data, settings and result fingerprint)."
        : "DIFFERENT from the previous run: the data or settings changed.";

  return (
    <div className="panel">
      <h2 className="with-learn">Backtest <LearnLink lesson="backtest-basics" label="Learn" /></h2>
      <p className="muted small">
        Work through the steps in order. The strategies are examples for testing the engine: not recommendations,
        and no result here means a strategy makes money.
      </p>

      <Step n={1} title="Strategy" hint="What decides when to enter and exit." id="bt-step-strategy">
        <StrategyPicker strategies={strategies.strategies} selected={strategy} onSelect={selectStrategy} idPrefix="bt">
          <div className="param-row">
            {strategy.parameters.map((p) => (
              <label key={p.name} title={p.description}>
                {p.name}
                <input id={`bt-param-${p.name}`} value={paramText[p.name] ?? ""} inputMode="decimal" size={6}
                  onChange={(e) => setParamText({ ...paramText, [p.name]: e.target.value })} />
              </label>
            ))}
          </div>
        </StrategyPicker>
      </Step>

      <Step n={2} title="Market and data" hint="Which instrument, bar size and how much history." id="bt-step-market">
        <div className="param-row">
          <DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix="bt" orderflow={!!strategy.needs_orderflow} positioning={!!strategy.needs_alt} />
        </div>
        {strategy.needs_orderflow && (
          <p id="bt-orderflow-note" className="muted small">
            Order-flow strategy: uses every trade from Binance's exact daily files (BTC, ETH), so it covers whole past
            UTC days, not today. The first run of a day downloads it (about a minute per day); later runs use the cache.
          </p>
        )}
      </Step>

      <Step n={3} title="Risk management" hint="Stop, take-profit, position size and limits, applied to every entry." id="bt-step-risk">
        <RiskForm value={risk} defaults={strategies.risk_defaults} onChange={setRisk} idPrefix="bt" />
      </Step>

      <Step n={4} title="Fees and slippage" hint="Standard values are filled in; change them to match your account." id="bt-step-costs">
        <CostsForm meta={meta} symbol={selection.symbol} value={costs} standard={standard} onChange={setCosts} idPrefix="bt" />
      </Step>

      <Step n={5} title="Run" id="bt-step-run">
        <div className="param-row">
          <button id="bt-run" type="button" className="primary" disabled={busy} onClick={() => void run(false)}>
            Run backtest
          </button>
          <button id="bt-rerun" type="button" disabled={busy || !result} onClick={() => void run(true)}
            title="Runs again on exactly the same bars, to check the result is reproducible">
            Re-run on the same data
          </button>
          <button id="bt-lock" type="button" disabled={busy} onClick={lock}
            title="Writes this exact rule and the time into the research log, before you see a result. Data newer than the lock are a fair test.">
            Lock this rule
          </button>
          <button id="bt-optimize" type="button" disabled={busy} onClick={optimize}
            title="Open this exact setup in the Optimize window">
            Optimize this setup →
          </button>
          <button id="bt-robustness" type="button" disabled={busy} title="Monte Carlo, deflated Sharpe and cost stress tests for this setup"
            onClick={() => {
              try {
                onRobustness({ setup: currentSetup(), trials: 1, trialSharpes: null, origin: "the Backtest window" });
              } catch (e) {
                setError((e as Error).message);
              }
            }}>
            Test robustness →
          </button>
          {onPortfolio && (
            <button id="bt-portfolio" type="button" disabled={busy} title="Add this exact setup as a leg of the portfolio"
              onClick={() => {
                try { onPortfolio(currentSetup()); } catch (e) { setError((e as Error).message); }
              }}>
              Add to portfolio →
            </button>
          )}
          <span id="bt-status" className="muted">{status}</span>
        </div>
        <TrialLine id="bt-trials" />
        {error && <div className="banner" role="alert" id="bt-error">{error}</div>}
      </Step>

      {result && (
        <section className="results" id="bt-results">
          <h3>Results</h3>
          <HypotheticalNotice />
          {result.warnings.length > 0 && (
            <ul className="warnings" id="bt-warnings">{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          )}
          <div className="result-head">
            <FreshnessBadge freshness={result.freshness} zone={zone} id="bt-freshness" />
            <span className="muted small">
              {result.symbol} {result.interval} · {result.data_window.bars} bars, {formatIso(result.data_window.start, zone)} to{" "}
              {formatIso(result.data_window.end, zone)}
            </span>
            <span className="muted small" id="bt-fingerprint" title="Changes if the data, settings or engine change">
              Fingerprint {result.fingerprint.slice(0, 16)}
            </span>
            {result.lookahead_check && (
              <span id="bt-lookahead" className={result.lookahead_check.passed ? "up small" : "down small"}
                title="Builder strategies are re-run with future bars removed and mirrored; every earlier decision must stay the same">
                {result.lookahead_check.passed
                  ? `Look-ahead check passed (${result.lookahead_check.cuts.length} cut points)`
                  : `LOOK-AHEAD CHECK FAILED: ${result.lookahead_check.problems[0] ?? ""}`}
              </span>
            )}
          </div>
          <p className="muted small" id="bt-risk-summary">
            {result.risk ? `Risk management: ${describeRisk(result.risk)}` : "No risk management layer: the strategy's own exits and size."}
          </p>
          {tested && <ResultBar id="bt-bar" rule={tested} zone={zone} dataEnd={result.data_window.end}
            t={sharpeT(result.metrics.sharpe, result.data_window.start, result.data_window.end)} />}
          {repro && <div id="bt-repro" className={repro.startsWith("Identical") ? "ok" : "banner"}>{repro}</div>}

          <MetricsGrid metrics={result.metrics} id="bt-metrics" />
          <CostLine result={result} />
          <BenchmarkLine result={result} />

          <div className="chart-pair">
            <SeriesChart id="bt-equity" title="Equity curve" points={result.equity} compare={result.benchmark} color={palette.accent} zone={zone} />
            <SeriesChart id="bt-drawdown" title="Drawdown ($)" points={result.drawdown} color={palette.down} zone={zone} invert />
          </div>

          <div className="trades-head">
            <h3>Trades ({result.trades.length})</h3>
            <a id="bt-csv" href="#" onClick={(e) => { e.preventDefault(); void downloadCsv(result.fingerprint); }}>Download trade list (CSV)</a>
            {result.trades.length > MAX_TRADE_ROWS && (
              <span className="muted small">Showing the first {MAX_TRADE_ROWS}; the CSV has all of them.</span>
            )}
          </div>
          {picked !== null && result.trades[picked] && <TradeChart result={result} meta={meta} zone={zone} chosen={picked} />}
          {result.trades.length > 0 && picked === null && <p className="muted small">Click a trade to see it on the price chart.</p>}
          <div className="table-wrap">
            <table id="bt-trades">
              <thead>
                <tr>
                  <th>#</th><th>Side</th><th>Qty</th><th>Entry</th><th>Entry price</th><th>Exit</th>
                  <th>Exit price</th><th>Bars</th>{funded && <th title="Payments while the position was open: received (+) or paid (−)">Funding</th>}<th>Net P&L</th><th>Exit reason</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((t, i) => (
                  <tr key={`${t.entry_time}-${i}`} className="clickable" title="Show this trade on the chart" aria-selected={picked === i} onClick={() => setPicked(i)}>
                    <td>{i + 1}</td><td>{t.direction}</td><td>{t.quantity}</td>
                    <td>{formatIso(t.entry_time, zone)}</td><td>{t.entry_price.toFixed(2)}</td>
                    <td>{formatIso(t.exit_time, zone)}</td><td>{t.exit_price.toFixed(2)}</td>
                    <td>{t.bars_held}</td>
                    {funded && <td>{money(t.funding ?? 0)}</td>}
                    <td className={t.net_pnl > 0 ? "up" : "down"}>{money(t.net_pnl)}</td>
                    <td>{t.exit_reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <SplitTable result={result} />

          <details className="assumptions">
            <summary>Assumptions behind these numbers</summary>
            <ul>{result.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
          </details>
        </section>
      )}
      <ForwardTest meta={meta} zone={zone} result={result} body={ran?.body ?? null} words={ran?.words ?? ""} />
    </div>
  );
}

function pinnedTo(result: BacktestResponse): Partial<BacktestRequest> {
  return {
    symbol: result.symbol,
    interval: result.interval,
    source: result.source,
    start: result.data_window.start,
    end: result.data_window.end,
    commission: result.config.commission_per_contract_per_side,
    ...(result.config.commission_rate_per_side !== null ? { commission_rate: result.config.commission_rate_per_side } : {}),
    slippage_ticks: result.config.slippage_ticks,
    initial_capital: result.config.initial_capital,
  };
}
