import { useEffect, useMemo, useState } from "react";

import { LearnLink } from "../academy/LearnLink";
import { HypotheticalNotice } from "../legal/Notices";
import { ApiError, api, type DataSelection, type Meta, type SignalResponse } from "../api";
import { comboOptions, indicatorOperand, signalToDefinition, type Catalogue, type Definition, type Operand } from "../builder";
import { formatIso, percent, ratio, type Zone } from "../format";
import { orderflowSelection, positioningSelection } from "../setup";
import { addRow, fingerprint, question, startQuestion, triedWith } from "../trials";
import { TriedInput } from "./ResearchLog";
import { OperandEditor } from "./BuilderTab";
import { DataSelector, defaultSymbol } from "./DataSelector";
import { Step } from "./Forms";
import { GroupedBars, Legend, Line } from "./MiniCharts";

interface Props {
  meta: Meta;
  zone: Zone;
  onUseInBuilder: (definition: Definition) => void;
}

const LEVELS: Record<string, { label: string; className: string }> = {
  promising: { label: "Promising", className: "verdict good" },
  too_small: { label: "Real but smaller than costs", className: "verdict warn" },
  unstable: { label: "Unstable out-of-sample", className: "verdict warn" },
  noise: { label: "Not distinguishable from noise", className: "verdict bad" },
};

/** Parse "1, 3, 6" into whole positive numbers. */
export function parseHorizons(text: string): number[] {
  const out = text.split(/[,\s]+/).filter(Boolean).map(Number);
  if (!out.length || out.some((h) => !Number.isInteger(h) || h < 1 || h > 1000)) {
    throw new Error("Horizons: whole numbers of bars from 1 to 1000, separated by commas.");
  }
  return [...new Set(out)].sort((a, b) => a - b);
}

export function ResearchTab({ meta, zone, onUseInBuilder }: Props) {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [feature, setFeature] = useState<Operand | null>(null);
  const [selection, setSelection] = useState<DataSelection>({ symbol: defaultSymbol(meta), interval: "1h", source: meta.default_source,
    days: meta.default_lookback_days["1h"] ?? 180 });
  const [horizons, setHorizons] = useState("1, 3, 6, 12, 24");
  const [buckets, setBuckets] = useState(5);
  const [oos, setOos] = useState(0.3);
  const [result, setResult] = useState<SignalResponse | null>(null);
  const [shown, setShown] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const options = useMemo(() => (catalogue ? comboOptions(catalogue.indicators) : []), [catalogue]);

  useEffect(() => {
    api.builderCatalogue().then((c) => {
      setCatalogue(c);
      setFeature(indicatorOperand(c.indicators.find((i) => i.id === "rsi")!));
    }).catch((e: unknown) => setError(e instanceof ApiError ? e.message : String(e)));
  }, []);

  const info = feature?.kind === "indicator" ? catalogue?.indicators.find((i) => i.id === feature.id) : undefined;
  useEffect(() => {
    if (info?.orderflow) setSelection((s) => orderflowSelection(meta, s));
    else if (info?.alt) setSelection((s) => positioningSelection(meta, s));
  }, [info?.id, info?.orderflow, info?.alt, meta]);

  if (!catalogue || !feature) {
    return <div className="panel"><h2>Signal research</h2>{error ? <div className="banner">{error}</div> : <p className="muted">Loading…</p>}</div>;
  }

  const run = async () => {
    setError(null);
    let hs: number[];
    try { hs = parseHorizons(horizons); } catch (e) { setError((e as Error).message); return; }
    setBusy(true);
    try {
      // Every different signal counts towards the bar, this one too; a repeated run does not (D-134).
      const at = Date.now(), rule = fingerprint({ signal: feature, symbol: selection.symbol, interval: selection.interval, horizons: hs, buckets });
      const trials = triedWith(question(), [rule]);
      const out = await api.signal({ ...selection, strategy: "sma_crossover", feature, horizons: hs, buckets, oos_fraction: oos, trials });
      setResult(out);
      setShown(out.best_horizon);
      const best = out.horizons.find((x) => x.horizon === out.best_horizon)?.in_sample.t_stat ?? null;
      addRow("signal", `${out.feature_label} on ${out.symbol} ${out.interval}${best === null ? "" : `: t = ${best.toFixed(2)}`}`, [rule], at);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const r = result;
  const h = r?.horizons.find((x) => x.horizon === shown) ?? r?.horizons[0];
  const level = r ? LEVELS[r.summary.level]! : null;
  return (
    <div className="panel">
      <h2 className="with-learn">Signal research <LearnLink lesson="signal-lab" label="Learn" /></h2>
      <p className="muted small">
        Does a number predict anything? Test one feature at a time before building a strategy around it: returns after
        each level of the feature, in-sample beside unseen data, against trading costs, corrected for how many ideas you
        have tried. Research only; a signal that passes is a hypothesis, not an edge.
      </p>

      <Step n={1} title="Market and data" hint="Longer windows give more reliable answers. 1h bars over 180+ days is a good start." id="rs-step-market">
        <div className="param-row">
          <DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix="rs" orderflow={!!info?.orderflow} positioning={!!info?.alt} />
        </div>
        {info?.alt && <p className="muted small">Positioning data (BTC, ETH): funding, open interest and long/short from Binance, DVOL from Deribit. The first run downloads it (about a minute per year of 5-minute data); later runs use the cache.</p>}
      </Step>

      <Step n={2} title="Signal to test" hint="Any indicator from the builder catalogue, including order flow and positioning data." id="rs-step-signal">
        <div className="rule"><OperandEditor id="rs-feature" value={feature} onChange={setFeature} catalogue={catalogue} options={options} /></div>
        {info?.description && <p className="muted small">{info.description}</p>}
      </Step>

      <Step n={3} title="Test settings" hint="Keep the defaults unless you have a reason." id="rs-step-settings">
        <div className="param-row">
          <label title="Bars after the signal at which the return is measured">Horizons (bars)
            <input id="rs-horizons" value={horizons} size={16} onChange={(e) => setHorizons(e.target.value)} /></label>
          <label>Buckets
            <select id="rs-buckets" value={buckets} onChange={(e) => setBuckets(Number(e.target.value))}>
              {[3, 5, 10].map((b) => <option key={b} value={b}>{b} ({b === 5 ? "quintiles" : b === 10 ? "deciles" : "terciles"})</option>)}
            </select></label>
          <label>Unseen (out-of-sample) part
            <select id="rs-oos" value={oos} onChange={(e) => setOos(Number(e.target.value))}>
              {[0.2, 0.3, 0.4, 0.5].map((v) => <option key={v} value={v}>last {v * 100}%</option>)}
            </select></label>
          <label title="Every different rule raises the bar for the next one. Counted by the research log (Robustness window), together with Backtest, Optimize and Portfolio; raise it if you tried others elsewhere.">
            Rules tried so far
            <TriedInput id="rs-trials" /></label>
          <button type="button" id="rs-reset-trials" onClick={() => startQuestion("")} title="One question is one idea. The old one stays in the research log (Robustness window).">New question</button>
        </div>
      </Step>

      <Step n={4} title="Run" id="rs-step-run">
        <div className="param-row">
          <button id="rs-run" type="button" className="primary" disabled={busy} onClick={() => void run()}>{busy ? "Testing…" : "Test this signal"}</button>
        </div>
        {error && <div id="rs-error" className="banner" role="alert">{error}</div>}
      </Step>

      {r && h && level && (
        <section id="rs-results" className="results">
          <h3 className="results-title">Results: {r.feature_label} on {r.symbol} {r.interval}</h3>
          <HypotheticalNotice />
          <div id="rs-verdict" className={level.className}>
            <b>{level.label}</b> (best horizon {r.best_horizon} bars). {r.summary.text} {r.summary.direction && <>In-sample, {r.summary.direction}.</>}
          </div>
          {r.warnings.length > 0 && <ul className="warnings">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
          <p className="small muted">
            {r.bars} bars: in-sample to {r.window.split ? formatIso(r.window.split, zone) : "-"} ({r.in_sample_bars}), then unseen ({r.out_of_sample_bars}).
            Feature available on {percent(r.feature_coverage_pct)} of bars. One round trip costs about {r.round_trip_cost_bps.toFixed(2)} bp.
            After {r.trials} different rule(s) tried, a result needs |t| ≥ {r.required_t.toFixed(2)}.
          </p>

          <div className="table-wrap">
            <table id="rs-table">
              <thead><tr><th>Horizon</th><th>IC in-sample</th><th>t (independent)</th><th>IC unseen</th><th>Top − bottom unseen (bp)</th><th>Verdict</th></tr></thead>
              <tbody>
                {r.horizons.map((x) => (
                  <tr key={x.horizon} className={x.horizon === h.horizon ? "selected" : ""} onClick={() => setShown(x.horizon)} style={{ cursor: "pointer" }}>
                    <td>{x.horizon} bars</td><td>{ratio(x.in_sample.ic, 3)}</td><td>{ratio(x.in_sample.t_stat)}</td>
                    <td>{ratio(x.out_of_sample.ic, 3)}</td>
                    <td className={(x.out_of_sample.spread_bps ?? 0) >= 0 ? "up" : "down"}>{x.out_of_sample.spread_bps === null ? "-" : x.out_of_sample.spread_bps.toFixed(2)}</td>
                    <td>{LEVELS[x.verdict.level]!.label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">IC: rank correlation between the feature and the next return (0 = none; 0.05 is already notable in markets). Click a row to see its details.</p>

          <h4>Average return after each bucket, {h.horizon}-bar horizon</h4>
          <GroupedBars id="rs-buckets-chart" unit=" bp" reference={r.round_trip_cost_bps} referenceLabel="± one round trip"
            groups={h.in_sample.buckets.map((b, i) => ({ label: i === 0 ? "1 (lowest)" : i === h.in_sample.buckets.length - 1 ? `${b.bucket} (highest)` : String(b.bucket),
                                                       values: [b.mean_bps, h.out_of_sample.buckets[i]?.mean_bps ?? null] }))}
            series={["in-sample", "unseen"]} />
          <Legend series={["in-sample", "unseen"]} />
          <p className="muted small">Bucket edges (from in-sample only): {r.edges.map((e) => Number(e.toPrecision(5))).join(" | ")}.</p>

          <h4>How fast the effect fades (IC by horizon)</h4>
          <GroupedBars id="rs-decay" groups={r.horizons.map((x) => ({ label: `${x.horizon}`, values: [x.in_sample.ic, x.out_of_sample.ic] }))}
            series={["in-sample", "unseen"]} />

          <h4>Is it stable over time? (cumulative IC per {h.stability.period})</h4>
          <Line id="rs-stability" label="Cumulative IC" points={h.stability.cumulative.map((p) => ({ x: p.period, y: p.ic }))} />
          <p className="muted small">
            {h.stability.periods} {h.stability.period}s; the IC had the overall sign in {percent(h.stability.same_sign_pct)} of them.
            A steady slope is good; a line driven by one jump is fragile.
          </p>

          {h.by_hour.length > 1 && (<>
            <h4>By hour of day (exchange time)</h4>
            <GroupedBars id="rs-hours" groups={h.by_hour.map((x) => ({ label: String(x.hour), values: [x.ic] }))} series={["IC"]} />
          </>)}

          <div className="param-row">
            <button id="rs-use" type="button" disabled={!r.edges.length || h.in_sample.ic === null}
              onClick={() => onUseInBuilder(signalToDefinition(catalogue, feature, r.feature_label, r.edges, h.in_sample.ic ?? 0, h.horizon))}>
              Use in a strategy →
            </button>
            <span className="muted small">Opens a draft in the Builder: enter in the signal's direction in the most extreme bucket, hold {h.horizon} bars.</span>
          </div>
        </section>
      )}
    </div>
  );
}
