import { useMemo, useState } from "react";

import {
  ApiError,
  api,
  type BacktestRequest,
  type BacktestResponse,
  type DataSelection,
  type Meta,
  type StrategiesResponse,
} from "../api";
import { formatIso, money, type Zone } from "../format";
import { DataSelector } from "./DataSelector";
import { FreshnessBadge } from "./FreshnessBadge";
import { MetricsGrid } from "./MetricsGrid";
import { SeriesChart } from "./SeriesChart";
import { defaultParamText, parseParams, StrategyPicker, type ParamText } from "./StrategyForm";

const MAX_TRADE_ROWS = 500;

interface Props {
  meta: Meta;
  strategies: StrategiesResponse;
  zone: Zone;
}

export function BacktestTab({ meta, strategies, zone }: Props) {
  const first = strategies.strategies[0]!;
  const defaults = strategies.execution_defaults;
  const [strategyName, setStrategyName] = useState(first.name);
  const strategy = strategies.strategies.find((s) => s.name === strategyName) ?? first;
  const [paramText, setParamText] = useState<ParamText>(defaultParamText(first));
  const [selection, setSelection] = useState<DataSelection>({
    symbol: "ES", interval: "5m", source: meta.default_source, days: meta.default_lookback_days["5m"] ?? 20,
  });
  const [commission, setCommission] = useState(String(defaults.commission_per_contract_per_side));
  const symbolInfo = meta.symbols.find((s) => s.symbol === selection.symbol);
  const percentModel = symbolInfo?.commission_model === "percent";
  // Crypto fees are a percentage of each fill's value (0.05% = Binance's standard taker rate).
  const [ratePercent, setRatePercent] = useState(
    String(((meta.symbols.find((s) => s.commission_model === "percent")?.commission_rate_per_side ?? 0.0005) * 100)),
  );
  const [slippage, setSlippage] = useState(String(defaults.slippage_ticks));
  const [capital, setCapital] = useState(String(defaults.initial_capital));
  const [result, setResult] = useState<BacktestResponse | null>(null);
  const [previousFingerprint, setPreviousFingerprint] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectStrategy = (name: string) => {
    const next = strategies.strategies.find((s) => s.name === name);
    if (!next) return;
    setStrategyName(name);
    setParamText(defaultParamText(next));
  };

  const run = async (sameData: boolean) => {
    setError(null);
    let body: BacktestRequest;
    try {
      body = {
        ...selection,
        strategy: strategy.name,
        params: parseParams(strategy, paramText),
        ...(percentModel ? { commission_rate: Number(ratePercent) / 100 } : { commission: Number(commission) }),
        slippage_ticks: Number(slippage),
        initial_capital: Number(capital),
      };
      if (sameData && result) {
        body = { ...body, ...pinnedTo(result), params: result.params, strategy: result.strategy };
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
      setStatus(`Done: ${response.metrics.trades} trades over ${response.data_window.bars} bars.`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
      setStatus("");
    } finally {
      setBusy(false);
    }
  };

  const trades = useMemo(() => result?.trades.slice(0, MAX_TRADE_ROWS) ?? [], [result]);
  const repro =
    previousFingerprint === null || !result
      ? null
      : previousFingerprint === result.fingerprint
        ? "Identical to the previous run (same data, settings and result fingerprint)."
        : "DIFFERENT from the previous run: the data or settings changed.";

  return (
    <div className="panel">
      <h2>Backtest</h2>
      <p className="muted small">
        The two strategies are examples for testing the engine. They are not recommendations, and no result here means
        a strategy makes money.
      </p>

      <div className="form-grid">
        <StrategyPicker strategies={strategies.strategies} selected={strategy} onSelect={selectStrategy} idPrefix="bt">
          <div className="param-row">
            {strategy.parameters.map((p) => (
              <label key={p.name} title={p.description}>
                {p.name}
                <input
                  id={`bt-param-${p.name}`}
                  value={paramText[p.name] ?? ""}
                  onChange={(e) => setParamText({ ...paramText, [p.name]: e.target.value })}
                  inputMode="decimal"
                  size={6}
                />
              </label>
            ))}
          </div>
        </StrategyPicker>

        <div className="form-block">
          <div className="param-row">
            <DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix="bt" />
          </div>
          <div className="param-row">
            {percentModel ? (
              <label title="Percentage of each fill's dollar value, charged on entry and on exit. Verify your tier.">
                Commission %/side
                <input id="bt-commission-rate" value={ratePercent} onChange={(e) => setRatePercent(e.target.value)} size={6} />
              </label>
            ) : (
              <label title="Per contract, per side. Placeholder until you set your broker's real figure.">
                Commission $/side
                <input id="bt-commission" value={commission} onChange={(e) => setCommission(e.target.value)} size={6} />
              </label>
            )}
            <label title="Ticks against you on market orders and triggered stops">
              Slippage ticks
              <input id="bt-slippage" value={slippage} onChange={(e) => setSlippage(e.target.value)} size={4} />
            </label>
            <label title="Used for percentage drawdown and the Sharpe ratio">
              Starting capital $
              <input id="bt-capital" value={capital} onChange={(e) => setCapital(e.target.value)} size={9} />
            </label>
          </div>
          {strategies.commission_is_placeholder && (
            <p className="note small">Commission default is a placeholder. Verify it with your broker.</p>
          )}
          <div className="param-row">
            <button id="bt-run" type="button" className="primary" disabled={busy} onClick={() => void run(false)}>
              Run backtest
            </button>
            <button
              id="bt-rerun"
              type="button"
              disabled={busy || !result}
              onClick={() => void run(true)}
              title="Runs again on exactly the same bars, to check the result is reproducible"
            >
              Re-run on the same data
            </button>
            <span id="bt-status" className="muted">{status}</span>
          </div>
        </div>
      </div>

      {error && <div className="banner" role="alert" id="bt-error">{error}</div>}

      {result && (
        <>
          {result.warnings.length > 0 && (
            <ul className="warnings" id="bt-warnings">
              {result.warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          )}
          <div className="result-head">
            <FreshnessBadge freshness={result.freshness} zone={zone} id="bt-freshness" />
            <span className="muted small">
              {result.data_window.bars} bars, {formatIso(result.data_window.start, zone)} to{" "}
              {formatIso(result.data_window.end, zone)}
            </span>
            <span className="muted small" id="bt-fingerprint" title="Changes if the data, settings or engine change">
              Fingerprint {result.fingerprint.slice(0, 16)}
            </span>
          </div>
          {repro && <div id="bt-repro" className={repro.startsWith("Identical") ? "ok" : "banner"}>{repro}</div>}

          <MetricsGrid metrics={result.metrics} id="bt-metrics" />

          <div className="chart-pair">
            <SeriesChart id="bt-equity" title="Equity curve" points={result.equity} color="#4f8cff" zone={zone} />
            <SeriesChart id="bt-drawdown" title="Drawdown ($)" points={result.drawdown} color="#ef5350" zone={zone} invert />
          </div>

          <div className="trades-head">
            <h3>Trades ({result.trades.length})</h3>
            <a id="bt-csv" href={`/api/backtest/${result.fingerprint}/trades.csv`} download>
              Download trade list (CSV)
            </a>
            {result.trades.length > MAX_TRADE_ROWS && (
              <span className="muted small">Showing the first {MAX_TRADE_ROWS}; the CSV has all of them.</span>
            )}
          </div>
          <div className="table-wrap">
            <table id="bt-trades">
              <thead>
                <tr>
                  <th>#</th><th>Side</th><th>Qty</th><th>Entry</th><th>Entry price</th><th>Exit</th>
                  <th>Exit price</th><th>Bars</th><th>Net P&L</th><th>Exit reason</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((t, i) => (
                  <tr key={`${t.entry_time}-${i}`}>
                    <td>{i + 1}</td>
                    <td>{t.direction}</td>
                    <td>{t.quantity}</td>
                    <td>{formatIso(t.entry_time, zone)}</td>
                    <td>{t.entry_price.toFixed(2)}</td>
                    <td>{formatIso(t.exit_time, zone)}</td>
                    <td>{t.exit_price.toFixed(2)}</td>
                    <td>{t.bars_held}</td>
                    <td className={t.net_pnl > 0 ? "up" : "down"}>{money(t.net_pnl)}</td>
                    <td>{t.exit_reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <details className="assumptions">
            <summary>Assumptions behind these numbers</summary>
            <ul>{result.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
          </details>
        </>
      )}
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
