import { useCallback, useEffect, useMemo, useState } from "react";

import { LearnLink } from "../academy/LearnLink";
import { ApiError, api, type DataSelection, type Meta, type RiskSettings, type StrategiesResponse } from "../api";
import {
  comboOptions, indicatorOperand, newRule, ruleCount, suggestRight, usesAlt, usesOrderflow, withOperator,
  type Catalogue, type Definition, type Operand, type Rule, type Section, type SectionKey,
} from "../builder";
import { orderflowSelection, positioningSelection, standardCosts, type Setup } from "../setup";
import { ComboBox } from "./ComboBox";
import { DataSelector, defaultSymbol } from "./DataSelector";
import { Step } from "./Forms";

interface Props {
  meta: Meta;
  strategies: StrategiesResponse;
  onSaved: () => Promise<void>;
  onBacktest: (setup: Setup) => void;
  onOptimize: (setup: Setup) => void;
  seed?: { definition: Definition; version: number } | null;
}

/** A number box that keeps what you type ("-", "1.") and reports only valid numbers. */
export function NumField({ id, value, onChange, size = 6, title }: { id: string; value: number; onChange: (v: number) => void; size?: number; title?: string }) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    if (Number(text) !== value) setText(String(value));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input id={id} value={text} size={size} inputMode="decimal" title={title}
      onChange={(e) => {
        setText(e.target.value);
        const v = Number(e.target.value);
        if (e.target.value.trim() !== "" && Number.isFinite(v)) onChange(v);
      }} />
  );
}

export function OperandEditor({ id, value, onChange, catalogue, options }: {
  id: string; value: Operand; onChange: (o: Operand) => void; catalogue: Catalogue; options: ReturnType<typeof comboOptions>;
}) {
  const ind = value.kind === "indicator" ? catalogue.indicators.find((i) => i.id === value.id) : undefined;
  return (
    <span className="operand">
      <select id={`${id}-kind`} value={value.kind} title="Indicator or a plain number"
        onChange={(e) => onChange(e.target.value === "value" ? { kind: "value", value: 0 }
          : indicatorOperand(catalogue.indicators.find((i) => i.id === "sma")!))}>
        <option value="indicator">Indicator</option>
        <option value="value">Number</option>
      </select>
      {value.kind === "value" && (
        <NumField id={`${id}-value`} value={value.value} onChange={(v) => onChange({ kind: "value", value: v })} size={8} />
      )}
      {value.kind === "indicator" && ind && (
        <>
          <ComboBox id={`${id}-ind`} options={options} value={`${value.id}|${value.output ?? ind.outputs[0]}`}
            onChange={(v) => {
              const [iid, output] = v.split("|") as [string, string];
              const next = catalogue.indicators.find((i) => i.id === iid)!;
              const base = indicatorOperand(next, output) as Extract<Operand, { kind: "indicator" }>;
              onChange(iid === value.id ? { ...value, output } : { ...base, offset: value.offset ?? 0, mult: value.mult ?? 1 });
            }} />
          {ind.params.map((p) => (
            <label key={p.name} className="mini" title={p.kind === "market" ? "The other market, for example BTC" : `${p.label}${p.kind !== "source" ? ` (${p.minimum}–${p.maximum})` : ""}`}>
              {p.label}
              {p.kind === "source" ? (
                <select id={`${id}-p-${p.name}`} value={String(value.params?.[p.name] ?? p.default)}
                  onChange={(e) => onChange({ ...value, params: { ...value.params, [p.name]: e.target.value } })}>
                  {catalogue.sources.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              ) : p.kind === "market" ? (
                <input id={`${id}-p-${p.name}`} list="market-names" size={7} autoComplete="off" spellCheck={false} value={String(value.params?.[p.name] ?? p.default)}
                  onChange={(e) => onChange({ ...value, params: { ...value.params, [p.name]: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") } })} />
              ) : (
                <NumField id={`${id}-p-${p.name}`} value={Number(value.params?.[p.name] ?? p.default)} size={4}
                  onChange={(v) => onChange({ ...value, params: { ...value.params, [p.name]: v } })} />
              )}
            </label>
          ))}
          <label className="mini" title="Use the value from this many bars ago (0 = the current bar)">
            bars ago
            <NumField id={`${id}-offset`} value={value.offset ?? 0} size={3} onChange={(v) => onChange({ ...value, offset: Math.max(0, Math.round(v)) })} />
          </label>
          <label className="mini" title="Multiply the value, e.g. 1.01 for 1% above">
            ×
            <NumField id={`${id}-mult`} value={value.mult ?? 1} size={4} onChange={(v) => onChange({ ...value, mult: v })} />
          </label>
        </>
      )}
    </span>
  );
}

function RuleRow({ id, rule, onChange, onRemove, catalogue, options }: {
  id: string; rule: Rule; onChange: (r: Rule) => void; onRemove: () => void; catalogue: Catalogue; options: ReturnType<typeof comboOptions>;
}) {
  const op = catalogue.operators.find((o) => o.id === rule.op)!;
  return (
    <div className="rule" id={id}>
      <OperandEditor id={`${id}-left`} value={rule.left} catalogue={catalogue} options={options}
        onChange={(left) => onChange({ ...rule, left, right: rule.right && left.kind === "indicator" && rule.left.kind === "indicator"
          && rule.left.id !== left.id && rule.right.kind === "value" ? suggestRight(left, catalogue) : rule.right })} />
      <select id={`${id}-op`} value={rule.op} className="op"
        onChange={(e) => onChange(withOperator(rule, catalogue.operators.find((o) => o.id === e.target.value)!, catalogue))}>
        {catalogue.operators.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
      {op.needs_right && rule.right && (
        <OperandEditor id={`${id}-right`} value={rule.right} catalogue={catalogue} options={options} onChange={(right) => onChange({ ...rule, right })} />
      )}
      {op.needs_right2 && rule.right2 && (<>
        <span className="muted">and</span>
        <OperandEditor id={`${id}-right2`} value={rule.right2} catalogue={catalogue} options={options} onChange={(right2) => onChange({ ...rule, right2 })} />
      </>)}
      {op.needs_bars && (
        <label className="mini">N bars<NumField id={`${id}-bars`} value={rule.bars ?? 3} size={3} onChange={(v) => onChange({ ...rule, bars: Math.max(1, Math.round(v)) })} /></label>
      )}
      <button type="button" className="remove" id={`${id}-remove`} title="Remove this rule" onClick={onRemove}>✕</button>
    </div>
  );
}

/** The rules of one section. `id`: "bd-long_entry" in the Builder, "ev-when" in the condition lab. */
export function SectionEditor({ id, value, onChange, catalogue, options, emptyText }: {
  id: string; value: Section; onChange: (s: Section) => void; catalogue: Catalogue; options: ReturnType<typeof comboOptions>; emptyText: string;
}) {
  return (
    <div className="section-rules" id={id}>
      <label className="mini">
        Combine rules
        <select id={`${id}-mode`} value={value.mode} onChange={(e) => onChange({ ...value, mode: e.target.value as "all" | "any" })}>
          <option value="all">ALL must be true</option>
          <option value="any">ANY one is enough</option>
        </select>
      </label>
      {value.rules.length === 0 && <p className="muted small">{emptyText}</p>}
      {value.rules.map((rule, i) => (
        <RuleRow key={i} id={`${id}-${i}`} rule={rule} catalogue={catalogue} options={options}
          onChange={(r) => onChange({ ...value, rules: value.rules.map((x, j) => (j === i ? r : x)) })}
          onRemove={() => onChange({ ...value, rules: value.rules.filter((_, j) => j !== i) })} />
      ))}
      <button type="button" id={`${id}-add`} onClick={() => onChange({ ...value, rules: [...value.rules, newRule(catalogue)] })}>
        + Add rule
      </button>
    </div>
  );
}

const MODE_LABELS: Record<string, string> = {
  strategy: "none from the rules", none: "no stop", points: "points", atr: "ATR multiple", percent: "% of price",
  r_multiple: "R multiple of the stop", fixed: "fixed quantity", risk_percent: "risk % of equity",
};

export function BuilderTab({ meta, strategies, onSaved, onBacktest, onOptimize, seed }: Props) {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [saved, setSaved] = useState<{ slug: string; name: string }[]>([]);
  const [slug, setSlug] = useState<string | null>(null);
  const [defn, setDefn] = useState<Definition | null>(null);
  const [selection, setSelection] = useState<DataSelection>({
    symbol: defaultSymbol(meta), interval: "5m", source: meta.default_source, days: meta.default_lookback_days["5m"] ?? 20,
  });
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<Record<string, string[]> | null>(null);
  const [tunableCount, setTunableCount] = useState<number | null>(null);
  const options = useMemo(() => (catalogue ? comboOptions(catalogue.indicators) : []), [catalogue]);

  const refreshList = useCallback(async () => {
    const list = await api.builderList();
    setSaved(list.strategies);
  }, []);

  useEffect(() => {
    Promise.all([api.builderCatalogue(), api.builderList()])
      .then(([c, list]) => {
        setCatalogue(c);
        setSaved(list.strategies);
        const start = structuredClone(c.empty);
        start.long_entry.rules = [newRule(c)];
        setDefn(start);
      })
      .catch((e: unknown) => setError(e instanceof ApiError ? e.message : String(e)));
  }, []);

  // A draft sent from the signal or condition lab (not saved until you press Save); its description names which.
  useEffect(() => {
    if (!seed) return;
    setDefn(structuredClone(seed.definition));
    setSlug(null); setSummary(null); setTunableCount(null);
    setStatus(`${/^Draft from the (signal|condition) lab/.exec(seed.definition.description ?? "")?.[0] ?? "Draft"}: review the rules, then save.`);
  }, [seed]);

  const orderflow = catalogue && defn ? usesOrderflow(defn, catalogue) : false;
  const positioning = catalogue && defn ? usesAlt(defn, catalogue) : false;
  useEffect(() => {
    if (orderflow) setSelection((s) => orderflowSelection(meta, s));
    else if (positioning) setSelection((s) => positioningSelection(meta, s));
  }, [orderflow, positioning, meta]);

  if (!catalogue || !defn) {
    return <div className="panel"><h2>Strategy builder</h2>{error ? <div className="banner">{error}</div> : <p className="muted">Loading the catalogue…</p>}</div>;
  }

  const set = <K extends keyof Definition>(key: K, value: Definition[K]) => { setDefn({ ...defn, [key]: value }); setStatus(""); };
  const risk = defn.risk;
  const setRisk = (key: string, value: string | number) => set("risk", { ...risk, [key]: value });
  const trailing = defn.exits.trailing;

  const save = async (): Promise<string | null> => {
    setError(null);
    try {
      const out = await api.builderSave(defn, slug);
      setSlug(out.slug);
      setDefn(out.definition as Definition);
      setSummary(out.summary);
      setTunableCount(out.tunables.length);
      await refreshList();
      await onSaved();
      setStatus(`Saved as strategies/${out.slug}.json`);
      return out.slug;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
      return null;
    }
  };

  const handOver = async (target: "backtest" | "optimize") => {
    const id = await save();
    if (!id) return;
    const isDefaultRisk = JSON.stringify(defn.risk) === JSON.stringify(catalogue.empty.risk);
    const setup: Setup = {
      strategy: `builder:${id}`, params: {}, selection,
      risk: isDefaultRisk ? null : (defn.risk as unknown as RiskSettings),
      costs: standardCosts(meta, strategies),
    };
    (target === "backtest" ? onBacktest : onOptimize)(setup);
  };

  const load = async (id: string) => {
    setError(null);
    try {
      const out = await api.builderLoad(id);
      setSlug(id);
      setDefn(out.definition as Definition);
      setSummary(out.summary);
      setTunableCount(out.tunables.length);
      setStatus(`Loaded ${id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    }
  };

  const fresh = () => {
    const start = structuredClone(catalogue.empty);
    start.long_entry.rules = [newRule(catalogue)];
    setDefn(start); setSlug(null); setSummary(null); setTunableCount(null); setStatus("New strategy (not saved yet)");
  };

  const section = (k: SectionKey, emptyText: string) => (
    <SectionEditor id={`bd-${k}`} value={defn[k]} onChange={(s) => set(k, s)} catalogue={catalogue} options={options} emptyText={emptyText} />
  );

  return (
    <div className="panel builder">
      <h2 className="with-learn">Strategy builder <LearnLink lesson="builder-basics" label="Learn" /></h2>
      <p className="muted small">
        Build a strategy from {catalogue.choices} indicator choices in {new Set(catalogue.indicators.map((i) => i.category)).size} groups.
        Work down the stages; every number can later be optimized. Saved strategies appear in Backtest and Optimize.
        Not advice: a strategy you build here is a hypothesis to test.
      </p>

      <div className="library param-row">
        <label>
          Saved strategies
          <select id="bd-saved" value={slug ?? ""} onChange={(e) => e.target.value && void load(e.target.value)}>
            <option value="">{saved.length ? "Choose…" : "None saved yet"}</option>
            {saved.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select>
        </label>
        <button type="button" id="bd-new" onClick={fresh}>New</button>
        <button type="button" id="bd-duplicate" disabled={!slug}
          onClick={() => { setSlug(null); set("name", `${defn.name} (copy)`); setStatus("Copy: save to keep it"); }}>Duplicate</button>
        <button type="button" id="bd-delete" disabled={!slug}
          onClick={async () => {
            if (!slug || !window.confirm(`Delete the saved strategy "${defn.name}"? This removes strategies/${slug}.json.`)) return;
            await api.builderDelete(slug); await refreshList(); await onSaved(); fresh(); setStatus("Deleted");
          }}>Delete</button>
      </div>
      <div className="param-row">
        <label>Name<input id="bd-name" value={defn.name} size={32} onChange={(e) => set("name", e.target.value)} /></label>
        <label className="grow">Notes<input id="bd-description" value={defn.description} size={60}
          placeholder="What is the idea? Why should it work?" onChange={(e) => set("description", e.target.value)} /></label>
      </div>

      <Step n={1} title="When to trade (filters)" hint="Conditions that must hold before any entry, e.g. trading hours, trend or volatility. Leave empty to always allow." id="bd-step-filters">
        {section("filters", "No filters: entries are allowed on every bar.")}
      </Step>
      <Step n={2} title="Long entry" hint="When to buy. Leave empty to never go long." id="bd-step-long">
        {section("long_entry", "No long entries.")}
      </Step>
      <Step n={3} title="Short entry" hint="When to sell short. Leave empty to never go short." id="bd-step-short">
        {section("short_entry", "No short entries.")}
      </Step>
      <Step n={4} title="Exit rules" hint="Close a position when these hold, in addition to stops, targets and time exits." id="bd-step-exits">
        <h4>Close a long when</h4>
        {section("long_exit", "No exit rule for longs (stops, targets, trailing or the opposite signal still apply).")}
        <h4>Close a short when</h4>
        {section("short_exit", "No exit rule for shorts.")}
        <label className="check">
          <input id="bd-opposite" type="checkbox" checked={defn.exits.opposite_signal}
            onChange={(e) => set("exits", { ...defn.exits, opposite_signal: e.target.checked })} />
          An opposite entry signal reverses the position (otherwise it is ignored until flat)
        </label>
      </Step>
      <Step n={5} title="Stops, targets and trailing stop" hint="Protective orders placed for every entry. Stops are assumed hit before targets inside a bar." id="bd-step-stops">
        <div className="param-row">
          <label>Stop
            <select id="bd-stop-mode" value={String(risk.stop_mode)} onChange={(e) => setRisk("stop_mode", e.target.value)}>
              {catalogue.risk_modes.stop.map((m) => <option key={m} value={m}>{MODE_LABELS[m] ?? m}</option>)}
            </select>
          </label>
          {!["strategy", "none"].includes(String(risk.stop_mode)) && (
            <label>distance<NumField id="bd-stop-value" value={Number(risk.stop_value)} onChange={(v) => setRisk("stop_value", v)} /></label>
          )}
          {risk.stop_mode === "atr" && (
            <label>ATR period<NumField id="bd-stop-atr" value={Number(risk.atr_period)} onChange={(v) => setRisk("atr_period", Math.round(v))} /></label>
          )}
          <label>Target
            <select id="bd-target-mode" value={String(risk.target_mode)} onChange={(e) => setRisk("target_mode", e.target.value)}>
              {catalogue.risk_modes.target.map((m) => <option key={m} value={m}>{m === "none" ? "no target" : MODE_LABELS[m] ?? m}</option>)}
            </select>
          </label>
          {risk.target_mode !== "none" && (
            <label>{risk.target_mode === "r_multiple" ? "reward = R × risk, R =" : "points"}
              <NumField id="bd-target-value" value={Number(risk.target_value)} onChange={(v) => setRisk("target_value", v)} /></label>
          )}
        </div>
        <div className="param-row">
          <label>Trailing stop
            <select id="bd-trail-mode" value={trailing.mode}
              onChange={(e) => set("exits", { ...defn.exits, trailing: { ...trailing, mode: e.target.value } })}>
              {catalogue.trail_modes.map((m) => <option key={m} value={m}>{m === "none" ? "none" : MODE_LABELS[m] ?? m}</option>)}
            </select>
          </label>
          {trailing.mode !== "none" && (
            <label>distance<NumField id="bd-trail-value" value={trailing.value}
              onChange={(v) => set("exits", { ...defn.exits, trailing: { ...trailing, value: v } })} /></label>
          )}
          {trailing.mode === "atr" && (
            <label>ATR period<NumField id="bd-trail-atr" value={trailing.atr_period}
              onChange={(v) => set("exits", { ...defn.exits, trailing: { ...trailing, atr_period: Math.round(v) } })} /></label>
          )}
        </div>
      </Step>
      <Step n={6} title="Position sizing" hint="How much to trade per entry." id="bd-step-sizing">
        <div className="param-row">
          <label>Sizing
            <select id="bd-sizing-mode" value={String(risk.sizing_mode)} onChange={(e) => setRisk("sizing_mode", e.target.value)}>
              {catalogue.risk_modes.sizing.map((m) => <option key={m} value={m}>{MODE_LABELS[m] ?? m}</option>)}
            </select>
          </label>
          {risk.sizing_mode === "fixed" ? (
            <label>Quantity<NumField id="bd-quantity" value={defn.limits.quantity}
              onChange={(v) => set("limits", { ...defn.limits, quantity: Math.max(1, Math.round(v)) })} /></label>
          ) : (
            <label>Risk per trade (% of equity)<NumField id="bd-risk-percent" value={Number(risk.risk_percent)} onChange={(v) => setRisk("risk_percent", v)} /></label>
          )}
        </div>
        {risk.sizing_mode === "risk_percent" && ["strategy", "none"].includes(String(risk.stop_mode)) && (
          <p className="banner subtle">Sizing by risk needs a stop: choose a stop in step 5.</p>
        )}
      </Step>
      <Step n={7} title="Risk limits" hint="Safety limits across trades. 0 = off." id="bd-step-limits">
        <div className="param-row">
          <label>Close after N bars<NumField id="bd-max-bars" value={Number(risk.max_bars_in_trade)} onChange={(v) => setRisk("max_bars_in_trade", Math.max(0, Math.round(v)))} /></label>
          <label>Daily loss limit ($)<NumField id="bd-daily-loss" value={Number(risk.daily_loss_limit)} onChange={(v) => setRisk("daily_loss_limit", Math.max(0, v))} /></label>
          <label>Max entries per day<NumField id="bd-max-entries" value={defn.limits.max_entries_per_day}
            onChange={(v) => set("limits", { ...defn.limits, max_entries_per_day: Math.max(0, Math.round(v)) })} /></label>
        </div>
      </Step>
      <Step n={8} title="Save, backtest and optimize" hint="Saving writes the strategy to the project's strategies folder." id="bd-step-save">
        <div className="param-row">
          <DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix="bd" orderflow={orderflow} positioning={positioning} />
        </div>
        <div className="param-row">
          <button id="bd-save" type="button" className="primary" onClick={() => void save()}>Save</button>
          <button id="bd-backtest" type="button" onClick={() => void handOver("backtest")}>Save and backtest →</button>
          <button id="bd-optimize" type="button" onClick={() => void handOver("optimize")}>Save and optimize →</button>
          <span id="bd-status" className="muted">{status}</span>
        </div>
        <p className="muted small">{ruleCount(defn)} rule(s){orderflow ? " · uses order flow (BTC, ETH)" : ""}{positioning ? " · uses positioning data (BTC, ETH)" : ""}
          {tunableCount !== null ? ` · ${tunableCount} settings can be optimized` : ""}</p>
        {error && <div id="bd-error" className="banner" role="alert">{error}</div>}
        {summary && (
          <div id="bd-summary" className="small">
            {Object.entries(summary).filter(([, rules]) => rules.length).map(([k, rules]) => (
              <div key={k}><b>{catalogue.sections.find((s) => s.id === k)?.label}:</b> {rules.join(defn[k as SectionKey].mode === "all" ? " AND " : " OR ")}</div>
            ))}
          </div>
        )}
      </Step>
    </div>
  );
}
