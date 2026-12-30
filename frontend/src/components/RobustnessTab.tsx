import { useEffect, useState } from "react";

import { LearnLink } from "../academy/LearnLink";
import { HypotheticalNotice } from "../legal/Notices";
import { ApiError, api, type Meta, type RobustnessResponse, type StrategiesResponse } from "../api";
import { formatIso, money, percent, ratio, type Zone } from "../format";
import { costFields, type RobustnessSeed } from "../setup";
import { describeRisk, Step } from "./Forms";
import { fonts, palette } from "../theme";
import { addRow, fingerprint, question, setupRule, triedWith } from "../trials";
import { ResearchLog } from "./ResearchLog";

interface Props {
  meta: Meta;
  strategies: StrategiesResponse;
  zone: Zone;
  seed: { value: RobustnessSeed; version: number } | null;
}

/** Plain-language verdict for the deflated Sharpe ratio. Not advice: a reading of one statistic. */
export function dsrVerdict(dsr: number): string {
  if (dsr >= 0.95) return "Strong: hard to explain by luck alone, given how many settings were tried.";
  if (dsr >= 0.8) return "Some evidence: luck is a real possibility.";
  return "Weak: luck from trying settings explains this result as well as skill does.";
}

function Histogram({ bins, actual }: { bins: { from: number; to: number; count: number }[]; actual: number }) {
  const w = 600, h = 140, peak = Math.max(1, ...bins.map((b) => b.count));
  const lo = bins[0]?.from ?? 0, hi = bins[bins.length - 1]?.to ?? 1, span = hi - lo || 1;
  const x = (v: number) => ((v - lo) / span) * w;
  return (
    <svg id="rb-histogram" viewBox={`0 0 ${w} ${h + 16}`} width="100%" style={{ maxWidth: 640 }} role="img"
      aria-label="Distribution of bootstrapped net P&L">
      {bins.map((b) => (
        <rect key={b.from} x={x(b.from)} width={Math.max(1, x(b.to) - x(b.from) - 1)} y={h - (b.count / peak) * h}
          height={(b.count / peak) * h} fill={b.to <= 0 ? palette.down : b.from >= 0 ? palette.up : palette.neutral} opacity={0.75} />
      ))}
      {lo < 0 && hi > 0 && <line x1={x(0)} x2={x(0)} y1={0} y2={h} stroke={palette.muted} strokeDasharray="3 3" />}
      {actual >= lo && actual <= hi && <line x1={x(actual)} x2={x(actual)} y1={0} y2={h} stroke={palette.accent} strokeWidth={2} />}
      <text x={0} y={h + 13} fontSize={12} fill={palette.muted} fontFamily={fonts.mono}>{money(lo)}</text>
      <text x={w} y={h + 13} fontSize={12} fill={palette.muted} fontFamily={fonts.mono} textAnchor="end">{money(hi)}</text>
    </svg>
  );
}

export function RobustnessTab({ meta, strategies, zone, seed }: Props) {
  const [runs, setRuns] = useState("2000");
  const [rngSeed, setRngSeed] = useState("7");
  const [trials, setTrials] = useState("1");
  const [result, setResult] = useState<RobustnessResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!seed) return;
    // The research log knows how many different rules this question has seen (D-134); this one counts as well.
    const version = strategies.strategies.find((s) => s.name === seed.value.setup.strategy)?.version;
    setTrials(String(Math.max(seed.value.trials, triedWith(question(), [fingerprint(setupRule(seed.value.setup, version))]))));
    setResult(null);
    setError(null);
  }, [seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const setup = seed?.value.setup;
  const info = setup ? strategies.strategies.find((s) => s.name === setup.strategy) : undefined;

  const run = async () => {
    if (!setup || !seed) return;
    setError(null);
    setBusy(true);
    try {
      const at = Date.now(), out = await api.robustness({
        ...setup.selection, strategy: setup.strategy, params: setup.params, risk: setup.risk,
        ...costFields(meta, setup.selection.symbol, setup.costs),
        runs: Number(runs), seed: Number(rngSeed), trials: Number(trials),
        trial_sharpes: seed.value.trialSharpes,
      });
      setResult(out);
      const rule = fingerprint(setupRule(setup, info?.version));
      if (!question().rules.has(rule)) addRow("backtest", `${info?.label ?? setup.strategy} on ${setup.selection.symbol} ${setup.selection.interval} (Robustness)`, [rule], at);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const r = result;
  return (
    <div className="panel">
      <h2 className="with-learn">Robustness <LearnLink lesson="robustness" label="Learn" /></h2>
      <p className="muted small">
        Is a backtest result skill, luck, or fragile? These tests can't prove a strategy works; they can show
        when a result is likely luck or breaks under slightly worse conditions. Research only, not advice.
      </p>

      <Step n={1} title="Setup to test" hint="Sent here by 'Test robustness' in Backtest, or by the optimizer." id="rb-step-setup">
        {setup && info ? (
          <div id="rb-setup">
            <b>{info.label}</b> on {setup.selection.symbol} {setup.selection.interval}, {setup.selection.days} days ·{" "}
            {Object.entries(setup.params).map(([k, v]) => `${k}=${v}`).join(", ")} ·{" "}
            {setup.risk ? describeRisk(setup.risk) : "no risk layer"} · from {seed?.value.origin}
          </div>
        ) : (
          <p id="rb-empty" className="muted">Nothing loaded yet. Run a backtest, then press "Test robustness →".</p>
        )}
      </Step>

      <Step n={2} title="Test settings" hint="More runs = smoother numbers. The seed makes results repeatable." id="rb-step-settings">
        <div className="param-row">
          <label title="How many random reshuffles and resamples">
            Monte Carlo runs
            <input id="rb-runs" value={runs} onChange={(e) => setRuns(e.target.value)} size={7} inputMode="numeric" />
          </label>
          <label title="Same seed, same numbers">
            Random seed
            <input id="rb-seed" value={rngSeed} onChange={(e) => setRngSeed(e.target.value)} size={5} inputMode="numeric" />
          </label>
          <label title="Filled in from the research log below: every different rule tried for this question. Raise it if you tried more elsewhere.">
            Settings tried
            <input id="rb-trials" value={trials} onChange={(e) => setTrials(e.target.value)} size={6} inputMode="numeric" />
          </label>
        </div>
      </Step>

      <Step n={3} title="Run" id="rb-step-run">
        <div className="param-row">
          <button id="rb-run" type="button" className="primary" disabled={busy || !setup} onClick={() => void run()}>
            {busy ? "Testing…" : "Run robustness tests"}
          </button>
        </div>
        {error && <div id="rb-error" className="banner" role="alert">{error}</div>}
      </Step>

      {r && (
        <section id="rb-results" className="results">
          <h3 className="results-title">Results</h3>
          <HypotheticalNotice />
          <p className="small muted">
            {r.trades} trades over {r.days} days, {formatIso(r.data_window.start, zone)} to {formatIso(r.data_window.end, zone)} ·
            actual net {money(r.actual.net_pnl)}, max drawdown {money(r.actual.max_drawdown)} (candle by candle, as in the Backtest) · fingerprint {r.fingerprint.slice(0, 12)}
          </p>
          {(r.warnings.length > 0 || r.data_warnings.length > 0) && (
            <ul id="rb-warnings" className="warnings">{[...r.warnings, ...r.data_warnings].map((w) => <li key={w}>{w}</li>)}</ul>
          )}

          <h4>A. Luck from trying settings (deflated Sharpe)</h4>
          {r.sharpe_tests ? (
            <div id="rb-sharpe">
              <p>
                Sharpe {ratio(r.sharpe_tests.sharpe_annual)} · chance the true Sharpe is above zero (PSR){" "}
                <b>{percent(r.sharpe_tests.psr * 100)}</b> · after {r.sharpe_tests.trials} setting(s) tried, luck alone would
                give a best Sharpe of about {ratio(r.sharpe_tests.luck_benchmark_annual)}; chance this result beats that (DSR){" "}
                <b>{percent(r.sharpe_tests.dsr * 100)}</b>.
              </p>
              <p id="rb-verdict" className="small">{dsrVerdict(r.sharpe_tests.dsr)}</p>
              <p className="muted small">
                Skew {ratio(r.sharpe_tests.skew)}, kurtosis {ratio(r.sharpe_tests.kurtosis)} (normal = 3); variance from the{" "}
                {r.sharpe_tests.variance_source}.
              </p>
            </div>
          ) : (
            <p id="rb-sharpe" className="muted">Not enough trading days (at least 5, ideally months) or no variation in returns.</p>
          )}
          {r.sharpe_interval && (
            <p id="rb-sharpe-interval">
              90% range of the Sharpe ratio (resampled days): {ratio(r.sharpe_interval.low_90)} to {ratio(r.sharpe_interval.high_90)}{" "}
              ({percent(r.sharpe_interval.below_zero_pct)} of resamples below zero).
            </p>
          )}

          <h4>B. Same trades, different luck (bootstrap)</h4>
          {r.bootstrap ? (
            <div id="rb-bootstrap">
              <p>
                Drawing the trades again at random: net P&amp;L 5th percentile {money(r.bootstrap.net_pnl.p5)}, median{" "}
                {money(r.bootstrap.net_pnl.p50)}, 95th {money(r.bootstrap.net_pnl.p95)}. Losing money in{" "}
                <b>{percent(r.bootstrap.loss_probability_pct)}</b> of {r.bootstrap.runs} runs.
              </p>
              <Histogram bins={r.bootstrap.histogram} actual={r.actual.net_pnl} />
              <p className="muted small">Solid line: the actual result. Dashed line: zero.</p>
            </div>
          ) : <p className="muted">Needs at least 2 trades.</p>}

          <h4>C. How bad could the drawdown have been? (reshuffled order)</h4>
          {r.reshuffle ? (
            <p id="rb-reshuffle">
              Same trades in random order, counted only from one closed trade to the next: max drawdown median {money(Math.abs(r.reshuffle.max_drawdown.p50))}, worst 5%{" "}
              {money(Math.abs(r.reshuffle.max_drawdown.p5))} (in the order they happened, counted the same way: {money(Math.abs(r.reshuffle.actual_max_drawdown))};{" "}
              {percent(r.reshuffle.worse_than_actual_pct)} of orders were worse). Plan for the worse number, not the actual one. These leave out how far trades fell while still open, so they are smaller than the {money(Math.abs(r.actual.max_drawdown))} above.
            </p>
          ) : <p className="muted">Needs at least 2 trades.</p>}

          <h4>D. Higher costs (stress test)</h4>
          <div className="table-wrap">
            <table id="rb-stress">
              <thead><tr><th>Scenario</th><th>Net P&amp;L</th><th>Sharpe</th><th>Max drawdown</th><th>Trades</th><th>Total costs</th></tr></thead>
              <tbody>
                {r.stress.map((s) => (
                  <tr key={s.label}>
                    <td>{s.label}</td>
                    <td className={s.net_pnl >= 0 ? "up" : "down"}>{money(s.net_pnl)}</td>
                    <td>{ratio(s.sharpe)}</td><td>{money(s.max_drawdown)}</td><td>{s.trades}</td><td>{money(s.total_costs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">If profit disappears at double costs, the edge is thinner than the costs are uncertain.</p>
        </section>
      )}
      <ResearchLog zone={zone} />
    </div>
  );
}
