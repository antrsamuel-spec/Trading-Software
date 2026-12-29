import { useEffect, useMemo, useRef, useState } from "react";

import { LearnLink } from "../academy/LearnLink";
import { HypotheticalNotice } from "../legal/Notices";
import { ApiError, api, type DataSelection, type Meta, type PortfolioResponse, type RiskSettings, type StrategiesResponse } from "../api";
import { money, percent, ratio, type Zone } from "../format";
import { costFields, orderflowSelection, positioningSelection, standardCosts, type Costs, type Setup } from "../setup";
import { addRow, fingerprint, question, setupRule, triedWith } from "../trials";
import { DataSelector, defaultSymbol } from "./DataSelector";
import { Step } from "./Forms";
import { SeriesChart } from "./SeriesChart";
import { heatColor } from "./StabilityHeatmap";
import { defaultParamText, parseParams, type ParamText } from "./StrategyForm";
import { palette, rgba } from "../theme";

export interface LegDraft {
  key: number;
  label: string;
  strategy: string;
  paramText: ParamText;
  selection: DataSelection;
  risk: RiskSettings | null;
  costs: Costs;
}

interface Props {
  meta: Meta;
  strategies: StrategiesResponse;
  zone: Zone;
  legSeed: { setup: Setup; version: number } | null;
}

/** Correlation as a colour: red for moving together (little diversification), green for opposite. */
export function correlationColor(c: number | null): string {
  if (c === null) return rgba(palette.neutral, 0.18);
  return heatColor(-c, 1);
}

let nextKey = 1;

export function PortfolioTab({ meta, strategies, zone, legSeed }: Props) {
  const standard = useMemo(() => standardCosts(meta, strategies), [meta, strategies]);
  const newLeg = (setup?: Setup): LegDraft => {
    const info = strategies.strategies.find((s) => s.name === (setup?.strategy ?? "sma_crossover")) ?? strategies.strategies[0]!;
    return {
      key: nextKey++, label: "", strategy: info.name,
      paramText: { ...defaultParamText(info), ...Object.fromEntries(Object.entries(setup?.params ?? {}).map(([k, v]) => [k, String(v)])) },
      selection: setup?.selection ?? { symbol: defaultSymbol(meta), interval: "5m", source: meta.default_source, days: meta.default_lookback_days["5m"] ?? 20 },
      risk: setup?.risk ?? null, costs: setup?.costs ?? standard,
    };
  };
  const [name, setName] = useState("My portfolio");
  const [legs, setLegs] = useState<LegDraft[]>(() => [newLeg()]);
  // True while the only leg is the untouched starting example; the first hand-over replaces it.
  const placeholder = useRef(true);
  const [weighting, setWeighting] = useState<"equal" | "custom" | "inverse_vol">("equal");
  const [weights, setWeights] = useState<Record<number, string>>({});
  const [capital, setCapital] = useState("100000");
  const [result, setResult] = useState<PortfolioResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<{ slug: string; name: string; legs: number }[]>([]);
  const [slug, setSlug] = useState<string | null>(null);

  const refreshSaved = async () => setSaved((await api.portfolioList()).portfolios);
  useEffect(() => { void refreshSaved().catch(() => undefined); }, []);

  // "Add to portfolio" in the Backtest window.
  useEffect(() => {
    if (!legSeed) return;
    const replace = placeholder.current;
    placeholder.current = false;
    setLegs((current) => [...(replace ? [] : current), newLeg(legSeed.setup)]);
    setStatus(`Added ${legSeed.setup.strategy} on ${legSeed.setup.selection.symbol} from the Backtest window.`);
    setResult(null);
  }, [legSeed]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (key: number, patch: Partial<LegDraft>) => { placeholder.current = false; setLegs((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l))); };

  const request = () => {
    const body = {
      name, capital: Number(capital), weighting,
      weights: weighting === "custom" ? legs.map((l) => Number(weights[l.key] ?? "1")) : null,
      legs: legs.map((l, i) => {
        const info = strategies.strategies.find((s) => s.name === l.strategy)!;
        let params: Record<string, number>;
        try {
          params = parseParams(info, l.paramText);
        } catch (e) {
          throw new Error(`Leg ${i + 1}: ${(e as Error).message}`);
        }
        return { ...l.selection, strategy: l.strategy, params, risk: l.risk, label: l.label || null,
                 ...costFields(meta, l.selection.symbol, l.costs) };
      }),
    };
    if (!(body.capital > 0)) throw new Error("Capital must be a positive number.");
    return body;
  };

  const run = async () => {
    setError(null); setBusy(true); setStatus("Running every leg, then the combination and its stress tests…");
    try {
      const body = request(), at = Date.now();
      const version = (name: string) => strategies.strategies.find((s) => s.name === name)?.version;
      const rule = fingerprint({ legs: body.legs.map((l) => setupRule({ strategy: l.strategy, params: l.params, risk: l.risk, selection: { symbol: l.symbol, interval: l.interval } }, version(l.strategy))),
        weighting: body.weighting, weights: body.weights });
      const out = await api.portfolio({ ...body, trials: triedWith(question(), [rule]) });
      setResult(out);
      addRow("portfolio", `${body.name || "Portfolio"}: ${out.legs.length} legs, ${body.weighting} weights`, [rule], at);
      setStatus(`Done: ${out.legs.length} legs over ${out.days} active days.`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : (e as Error).message); setStatus("");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setError(null);
    try {
      const out = await api.portfolioSave(request(), slug);
      setSlug(out.slug); await refreshSaved(); setStatus(`Saved as portfolios/${out.slug}.json`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : (e as Error).message);
    }
  };

  const load = async (id: string) => {
    setError(null);
    try {
      const { portfolio } = await api.portfolioLoad(id);
      setSlug(id); setName(portfolio.name); setWeighting(portfolio.weighting); setCapital(String(portfolio.capital));
      const drafts = portfolio.legs.map((l) => ({
        ...newLeg({ strategy: l.strategy, params: l.params, selection: { symbol: l.symbol, interval: l.interval, source: l.source, days: l.days ?? 20 },
                    risk: l.risk, costs: standard }), label: l.label ?? "" }));
      placeholder.current = false;
      setLegs(drafts);
      setWeights(Object.fromEntries(drafts.map((d, i) => [d.key, String(portfolio.weights?.[i] ?? 1)])));
      setResult(null); setStatus(`Loaded ${portfolio.name}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    }
  };

  const r = result;
  return (
    <div className="panel">
      <h2 className="with-learn">Portfolio <LearnLink lesson="portfolios" label="Learn" /></h2>
      <p className="muted small">
        Combine several strategies and markets with shared capital to see how they behave together: the combined
        equity curve, how correlated the legs are, and how much diversification reduces drawdowns. Research only.
      </p>

      <Step n={1} title="Legs" hint="Each leg is a strategy on a market. 'Add to portfolio' in the Backtest window adds the setup you tested." id="pf-step-legs">
        {legs.map((l, i) => {
          const info = strategies.strategies.find((s) => s.name === l.strategy) ?? strategies.strategies[0]!;
          return (
            <div key={l.key} className="leg" id={`pf-leg-${i}`}>
              <div className="param-row">
                <b>Leg {i + 1}</b>
                <label>Strategy
                  <select id={`pf-leg-${i}-strategy`} value={l.strategy} onChange={(e) => {
                    const next = strategies.strategies.find((s) => s.name === e.target.value)!;
                    update(l.key, { strategy: next.name, paramText: defaultParamText(next), risk: null,
                                    selection: next.needs_orderflow ? orderflowSelection(meta, l.selection)
                                      : next.needs_alt ? positioningSelection(meta, l.selection) : l.selection });
                  }}>
                    {strategies.strategies.map((s) => <option key={s.name} value={s.name}>{s.label}</option>)}
                  </select>
                </label>
                <label>Label<input id={`pf-leg-${i}-label`} value={l.label} placeholder="optional" size={14}
                  onChange={(e) => update(l.key, { label: e.target.value })} /></label>
                <button type="button" id={`pf-leg-${i}-remove`} disabled={legs.length === 1}
                  onClick={() => setLegs((ls) => ls.filter((x) => x.key !== l.key))}>Remove</button>
              </div>
              <div className="param-row">
                <DataSelector meta={meta} value={l.selection} idPrefix={`pf-leg-${i}`} orderflow={!!info.needs_orderflow} positioning={!!info.needs_alt}
                  onChange={(selection) => update(l.key, { selection })} />
              </div>
              <div className="param-row">
                {info.parameters.slice(0, 12).map((p) => (
                  <label key={p.name} className="mini" title={p.description}>{p.name}
                    <input id={`pf-leg-${i}-param-${p.name}`} value={l.paramText[p.name] ?? ""} size={5}
                      onChange={(e) => update(l.key, { paramText: { ...l.paramText, [p.name]: e.target.value } })} />
                  </label>
                ))}
                {info.parameters.length > 12 && <span className="muted small">+{info.parameters.length - 12} more at their saved values</span>}
                {l.risk && <span className="muted small">with risk management from the Backtest window</span>}
                {!l.risk && l.strategy.startsWith("builder:") && <span className="muted small">uses the builder strategy's own stops and sizing</span>}
              </div>
            </div>
          );
        })}
        <button type="button" id="pf-add-leg" disabled={legs.length >= 10} onClick={() => { placeholder.current = false; setLegs((ls) => [...ls, newLeg()]); }}>+ Add leg</button>
      </Step>

      <Step n={2} title="Weighting and capital" hint="How the shared capital is split between legs." id="pf-step-weights">
        <div className="param-row">
          <label>Weighting
            <select id="pf-weighting" value={weighting} onChange={(e) => setWeighting(e.target.value as typeof weighting)}>
              <option value="equal">Equal</option>
              <option value="custom">Custom</option>
              <option value="inverse_vol">Inverse volatility (in-sample)</option>
            </select>
          </label>
          {weighting === "custom" && legs.map((l, i) => (
            <label key={l.key} className="mini">Leg {i + 1}
              <input id={`pf-weight-${i}`} value={weights[l.key] ?? "1"} size={4} onChange={(e) => setWeights({ ...weights, [l.key]: e.target.value })} />
            </label>
          ))}
          <label>Capital ($)<input id="pf-capital" value={capital} size={9} onChange={(e) => setCapital(e.target.value)} /></label>
        </div>
        <p className="muted small">
          {weighting === "equal" && "Each leg gets the same share."}
          {weighting === "custom" && "Relative weights; they are scaled to add up to 100%."}
          {weighting === "inverse_vol" && "Calmer legs get more weight. Estimated from the same period it is tested on, which flatters the result."}
        </p>
      </Step>

      <Step n={3} title="Run and save" id="pf-step-run">
        <div className="param-row">
          <label>Name<input id="pf-name" value={name} size={24} onChange={(e) => setName(e.target.value)} /></label>
          <button id="pf-run" type="button" className="primary" disabled={busy} onClick={() => void run()}>{busy ? "Running…" : "Run portfolio"}</button>
          <button id="pf-save" type="button" disabled={busy} onClick={() => void save()}>Save</button>
          <label>Saved
            <select id="pf-saved" value={slug ?? ""} onChange={(e) => e.target.value && void load(e.target.value)}>
              <option value="">{saved.length ? "Choose…" : "None saved yet"}</option>
              {saved.map((s) => <option key={s.slug} value={s.slug}>{s.name} ({s.legs} legs)</option>)}
            </select>
          </label>
          <button id="pf-delete" type="button" disabled={!slug} onClick={async () => {
            if (!slug || !window.confirm(`Delete the saved portfolio "${name}"?`)) return;
            await api.portfolioDelete(slug); setSlug(null); await refreshSaved(); setStatus("Deleted");
          }}>Delete</button>
          <span id="pf-status" className="muted">{status}</span>
        </div>
        {error && <div id="pf-error" className="banner" role="alert">{error}</div>}
      </Step>

      {r && (
        <section id="pf-results" className="results">
          <h3 className="results-title">Results</h3>
          <HypotheticalNotice />
          <ul id="pf-warnings" className="warnings">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          <div id="pf-metrics" className="metrics">
            <div><span>Net P&amp;L</span><b className={r.metrics.net_pnl >= 0 ? "up" : "down"}>{money(r.metrics.net_pnl)}</b></div>
            <div><span>Return</span><b>{percent(r.metrics.return_pct)}</b></div>
            <div><span>Max drawdown</span><b>{money(r.metrics.max_drawdown)} ({percent(r.metrics.max_drawdown_pct)})</b></div>
            <div><span>Sharpe</span><b>{ratio(r.metrics.sharpe)}</b></div>
            <div><span>Active days</span><b>{r.days}</b></div>
          </div>
          <p id="pf-diversification">
            {r.diversification.drawdown_reduction_pct !== null
              ? <>Diversification: the legs' drawdowns add up to {money(r.diversification.sum_of_leg_drawdowns)} on their own, but the
                  portfolio's worst drawdown was {money(r.diversification.portfolio_drawdown)}: <b>{percent(r.diversification.drawdown_reduction_pct)} smaller</b>,
                  because the legs did not all lose at the same time.</>
              : "Diversification: no leg had a drawdown in this period."}
          </p>
          <SeriesChart id="pf-equity" title="Portfolio equity (daily)" points={r.equity} color={palette.accent} zone={zone} />
          <SeriesChart id="pf-drawdown" title="Portfolio drawdown ($)" points={r.drawdown} color={palette.down} zone={zone} invert />

          <h4>Legs</h4>
          <div className="table-wrap">
            <table id="pf-legs">
              <thead><tr><th>Leg</th><th>Weight</th><th>Contribution</th><th>Leg net P&amp;L (full size)</th><th>Trades</th><th>Sharpe</th><th>Max DD</th></tr></thead>
              <tbody>
                {r.legs.map((l) => (
                  <tr key={l.label}>
                    <td>{l.label}</td><td>{percent(l.weight * 100)}</td>
                    <td className={l.contribution >= 0 ? "up" : "down"}>{money(l.contribution)}</td>
                    <td>{money(l.metrics.net_pnl)}</td><td>{l.metrics.trades}</td><td>{ratio(l.metrics.sharpe)}</td><td>{money(l.metrics.max_drawdown)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {r.correlation && r.legs.length > 1 && (<>
            <h4>Correlation of daily P&amp;L</h4>
            <p className="muted small">+1: the legs move together (little diversification). 0: unrelated. −1: they offset each other.</p>
            <table id="pf-correlation" className="heatmap">
              <thead><tr><th></th>{r.legs.map((_, i) => <th key={i}>Leg {i + 1}</th>)}</tr></thead>
              <tbody>
                {r.correlation.map((row, i) => (
                  <tr key={i}><th>Leg {i + 1}</th>
                    {row.map((c, j) => <td key={j} style={{ background: correlationColor(c) }}>{c === null ? "-" : c.toFixed(2)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </>)}

          {r.robustness && (<>
            <h4>Robustness of the portfolio</h4>
            <p id="pf-sharpe-tests">
              {r.robustness.sharpe_tests
                ? <>Chance the true Sharpe is above zero (PSR): <b>{percent(r.robustness.sharpe_tests.psr * 100)}</b>; that it beats the best of{" "}
                    {r.robustness.sharpe_tests.trials} rules tried by luck (DSR): <b>{percent(r.robustness.sharpe_tests.dsr * 100)}</b>.
                    {r.robustness.sharpe_interval && <> 90% range of the Sharpe ratio: {ratio(r.robustness.sharpe_interval.low_90)} to {ratio(r.robustness.sharpe_interval.high_90)}.</>}</>
                : "Not enough active days for Sharpe tests."}
            </p>
            <div className="table-wrap">
              <table id="pf-stress">
                <thead><tr><th>Scenario</th><th>Net P&amp;L</th><th>Max drawdown</th><th>Sharpe</th></tr></thead>
                <tbody>
                  {r.robustness.stress.map((s) => (
                    <tr key={s.label}><td>{s.label}</td><td className={s.net_pnl >= 0 ? "up" : "down"}>{money(s.net_pnl)}</td>
                      <td>{money(s.max_drawdown)}</td><td>{ratio(s.sharpe)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>)}
        </section>
      )}
    </div>
  );
}
