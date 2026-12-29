import type { ReactNode } from "react";

import type { Meta, RiskSettings } from "../api";
import type { Costs } from "../setup";

/** A numbered step, so the order of the workflow is obvious. Its hint shares the title's line (D-132). */
export function Step({ n, title, hint, children, id }: { n: number; title: string; hint?: string; children: ReactNode; id?: string }) {
  return (
    <section className="step" id={id}>
      <h3><span className="step-no">{n}</span>{title}{hint && <span className="step-hint" title={hint}>{hint}</span>}</h3>
      {children}
    </section>
  );
}

function numberInput(value: number, onChange: (v: number) => void, id: string, size = 6) {
  return <input id={id} value={String(value)} size={size} onChange={(e) => onChange(Number(e.target.value))} inputMode="decimal" />;
}

interface RiskProps {
  value: RiskSettings | null;
  defaults: RiskSettings;
  onChange: (next: RiskSettings | null) => void;
  idPrefix: string;
}

/** Stop, risk-to-reward target, position sizing, time exit and daily loss limit. */
export function RiskForm({ value, defaults, onChange, idPrefix }: RiskProps) {
  const id = (name: string) => `${idPrefix}-risk-${name}`;
  const risk = value ?? defaults;
  const set = (patch: Partial<RiskSettings>) => onChange({ ...risk, ...patch });
  return (
    <div className="risk-form">
      <label className="toggle">
        <input id={id("enabled")} type="checkbox" checked={value !== null}
          onChange={(e) => onChange(e.target.checked ? { ...defaults, stop_mode: "atr", stop_value: 2,
            target_mode: "r_multiple", target_value: 2 } : null)} />
        Use risk management (otherwise the strategy's own exits and size are used)
      </label>
      {value !== null && (
        <div className="risk-grid">
          <div className="param-row">
            <label title="Where the protective stop goes for every entry">
              Stop-loss
              <select id={id("stop-mode")} value={risk.stop_mode} onChange={(e) => set({ stop_mode: e.target.value as RiskSettings["stop_mode"] })}>
                <option value="strategy">Strategy's own</option>
                <option value="atr">ATR multiple</option>
                <option value="points">Fixed points</option>
                <option value="percent">% of price</option>
                <option value="none">No stop</option>
              </select>
            </label>
            {["atr", "points", "percent"].includes(risk.stop_mode) && (
              <label>
                {risk.stop_mode === "atr" ? "× ATR" : risk.stop_mode === "points" ? "points" : "%"}
                {numberInput(risk.stop_value, (v) => set({ stop_value: v }), id("stop-value"))}
              </label>
            )}
            {risk.stop_mode === "atr" && <label>ATR bars {numberInput(risk.atr_period, (v) => set({ atr_period: v }), id("atr-period"), 4)}</label>}
          </div>
          <div className="param-row">
            <label title="Where profit is taken">
              Take-profit
              <select id={id("target-mode")} value={risk.target_mode} onChange={(e) => set({ target_mode: e.target.value as RiskSettings["target_mode"] })}>
                <option value="none">None</option>
                <option value="r_multiple">Risk-to-reward (R)</option>
                <option value="points">Fixed points</option>
              </select>
            </label>
            {risk.target_mode !== "none" && (
              <label>
                {risk.target_mode === "r_multiple" ? "reward = R × risk, R =" : "points"}
                {numberInput(risk.target_value, (v) => set({ target_value: v }), id("target-value"))}
              </label>
            )}
          </div>
          <div className="param-row">
            <label title="How many contracts each entry uses">
              Position size
              <select id={id("sizing-mode")} value={risk.sizing_mode} onChange={(e) => set({ sizing_mode: e.target.value as RiskSettings["sizing_mode"] })}>
                <option value="fixed">Strategy's quantity</option>
                <option value="risk_percent">Risk % of equity per trade</option>
              </select>
            </label>
            {risk.sizing_mode === "risk_percent" && <label>% at risk {numberInput(risk.risk_percent, (v) => set({ risk_percent: v }), id("risk-percent"), 4)}</label>}
          </div>
          <div className="param-row">
            <label title="0 = off">Exit after bars {numberInput(risk.max_bars_in_trade, (v) => set({ max_bars_in_trade: v }), id("max-bars"), 4)}</label>
            <label title="0 = off. Flattens and stops new entries until the next trading day.">
              Daily loss limit $ {numberInput(risk.daily_loss_limit, (v) => set({ daily_loss_limit: v }), id("daily-loss"), 7)}
            </label>
          </div>
          <p className="muted small">{describeRisk(risk)}</p>
        </div>
      )}
    </div>
  );
}

export function describeRisk(r: RiskSettings): string {
  const stop = { strategy: "the strategy's own stop", none: "no stop", points: `a stop ${r.stop_value} points away`,
    atr: `a stop ${r.stop_value} × ATR(${r.atr_period}) away`, percent: `a stop ${r.stop_value}% of price away` }[r.stop_mode];
  const target = r.target_mode === "none" ? "no take-profit"
    : r.target_mode === "r_multiple" ? `take-profit at ${r.target_value}× the stop distance` : `take-profit ${r.target_value} points away`;
  const size = r.sizing_mode === "fixed" ? "the strategy's quantity" : `a size risking ${r.risk_percent}% of equity`;
  const extras = [r.max_bars_in_trade ? `exit after ${r.max_bars_in_trade} bars` : "",
    r.daily_loss_limit ? `stop for the day after losing $${r.daily_loss_limit}` : ""].filter(Boolean).join(", ");
  return `Each entry gets ${stop}, ${target}, and ${size}${extras ? `; ${extras}` : ""}.`;
}

interface CostProps {
  meta: Meta;
  symbol: string;
  value: Costs;
  standard: Costs;
  onChange: (next: Costs) => void;
  idPrefix: string;
}

/** Fees and slippage: standard values pre-filled, editable, with a reset. */
export function CostsForm({ meta, symbol, value, standard, onChange, idPrefix }: CostProps) {
  const market = meta.symbols.find((s) => s.symbol === symbol), percent = market?.commission_model === "percent", follows = !!market?.home_market;
  const field = (key: keyof Costs, label: string, unit: string, title: string, idName: string) => (
    <label title={title}>
      {label}
      <input id={`${idPrefix}-${idName}`} value={value[key]} size={8} onChange={(e) => onChange({ ...value, [key]: e.target.value })} />
      <span className="muted small">{unit}{value[key] === standard[key] ? " (standard)" : ` (standard ${standard[key]})`}</span>
    </label>
  );
  const changed = (Object.keys(standard) as (keyof Costs)[]).some((k) => value[k] !== standard[k]);
  return (
    <div className="param-row">
      {percent
        ? field("ratePercent", "Commission", "% of value per side", "Binance's standard taker rate; change it if your fee tier differs", "commission-rate")
        : field("commission", "Commission", "$ per contract per side", "Placeholder until you set your broker's real figure", "commission")}
      {percent && <span className="cost-presets">{([["0.05", "Market orders (taker) 0.05 %"], ["0.02", "Resting limit orders (maker) 0.02 %"]] as const).map(([rate, label]) => (
        <button key={rate} type="button" className="btn ghost" id={`${idPrefix}-fee-${rate === "0.05" ? "taker" : "maker"}`} aria-pressed={value.ratePercent === rate}
          title="Binance USDⓈ-M futures, regular user: the example on Binance's fee help page (updated 1 May 2026). The live fee table could not be read; check your own tier. The test's market orders pay the taker rate." onClick={() => onChange({ ...value, ratePercent: rate })}>{label}</button>))}</span>}
      {field("slippage", "Slippage", "ticks", "Ticks against you on market orders and triggered stops", "slippage")}
      {field("capital", "Starting capital", "$", "Used for % drawdown, % risk sizing and the Sharpe ratio", "capital")}
      <button id={`${idPrefix}-reset-costs`} type="button" disabled={!changed} onClick={() => onChange(standard)}>
        Reset to standard
      </button>
      {percent && <p className="muted small wide-note">Funding payments are added by themselves: the test pays and receives what was really paid at that time{follows ? ", dividends included. The exchange speaks of lower fees for contracts on stocks and raw materials but does not say here how low, so the standard rate is the careful choice" : ""}.</p>}
    </div>
  );
}
