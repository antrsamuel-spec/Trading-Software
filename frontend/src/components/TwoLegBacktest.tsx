/** Backtest of a hedged trade (D-136): buy the coin, short its perpetual, collect the funding. Part of the Backtest tab. */
import { useEffect, useRef, useState } from "react";

import { api, type Meta, type TwoLegRequest, type TwoLegResponse } from "../api";
import { formatIso, money, percent, ratio, utcDay, type Zone } from "../format";
import { HypotheticalNotice } from "../legal/Notices";
import { palette } from "../theme";
import { addRow, fingerprint } from "../trials";
import { defaultSymbol } from "./DataSelector";
import { Step } from "./Forms";
import { loadInSteps, LoadBar } from "./RankingBacktest";
import { ResultBar, TrialLine } from "./ResearchLog";
import { SeriesChart } from "./SeriesChart";
import { TickerSearch } from "./TickerSearch";

const WINDOWS = [[90, "3 months"], [180, "6 months"], [365, "1 year"], [730, "2 years"], [1095, "3 years"], [2500, "all, since 2020"]] as const;

export interface TwoLegForm { symbol: string; mode: "always" | "signal"; lookback: string; enter: string; leave: string; leverage: string; refill: string; maintenance: string;
  days: number; spotFee: string; perpFee: string; slippage: string; capital: string }
export const TWO_LEG_START: Omit<TwoLegForm, "symbol"> = { mode: "always", lookback: "7", enter: "10", leave: "0", leverage: "2", refill: "50", maintenance: "1",
  days: 365, spotFee: "0.1", perpFee: "0.05", slippage: "0.02", capital: "10000" };

export function twoLegRequest(f: TwoLegForm): TwoLegRequest {
  const number = (text: string, label: string, low: number, high: number) => {
    const v = Number(text);
    if (text.trim() === "" || !Number.isFinite(v) || v < low || v > high) throw new Error(`${label}: enter a number from ${low} to ${high}.`);
    return v;
  };
  const slip = number(f.slippage, "Slippage", 0, 2), signal = f.mode === "signal";
  const body: TwoLegRequest = { symbol: f.symbol, mode: f.mode, lookback: signal ? number(f.lookback, "Average of", 1, 90) : 7, enter: signal ? number(f.enter, "Open above", -500, 500) / 100 : 0.1,
    leave: signal ? number(f.leave, "Close below", -500, 500) / 100 : 0, leverage: number(f.leverage, "Leverage", 1, 20), refill: number(f.refill, "Refill", 0, 95) / 100,
    maintenance: number(f.maintenance, "Maintenance margin", 0.1, 20) / 100, days: f.days, capital: number(f.capital, "Starting capital", 1, 1e9),
    spot_cost: (number(f.spotFee, "Spot fee", 0, 2) + slip) / 100, perp_cost: (number(f.perpFee, "Perpetual fee", 0, 2) + slip) / 100 };
  if (signal && body.leave > body.enter) throw new Error("Close below: must not be higher than the rate for opening.");
  return body;
}
export function twoLegRule(r: TwoLegRequest): unknown {
  const { days: _d, capital: _c, spot_cost: _s, perp_cost: _p, lookback, enter, leave, ...rules } = r;
  return { two_legs: r.mode === "signal" ? { ...rules, lookback, enter, leave } : rules };
}
export function twoLegWords(r: TwoLegRequest): string {
  const p = (v: number) => `${Number((v * 100).toFixed(2))} %`;
  return `${r.symbol}: spot against the perpetual, ${r.leverage}x, ${r.mode === "always" ? "always held" : `open when ${r.lookback} days of funding average above ${p(r.enter)} a year, close below ${p(r.leave)}`}, ${r.refill ? `margin refilled at ${p(r.refill)} of its start` : "never refilled"}`;
}

export function TwoLegBacktest({ meta, zone }: { meta: Meta; zone: Zone }) {
  const [f, setF] = useState<TwoLegForm>({ ...TWO_LEG_START, symbol: defaultSymbol(meta) }), [result, setResult] = useState<{ r: TwoLegResponse; rule: string } | null>(null);
  const [error, setError] = useState<string | null>(null), [loading, setLoading] = useState<{ text: string; share: number } | null>(null), [busy, setBusy] = useState(false), [status, setStatus] = useState("");
  const cancel = useRef(false);
  useEffect(() => () => { cancel.current = true; }, []);
  const set = (p: Partial<TwoLegForm>) => setF((x) => ({ ...x, ...p }));
  const input = (key: "lookback" | "enter" | "leave" | "leverage" | "refill" | "maintenance" | "spotFee" | "perpFee" | "slippage" | "capital", label: string, unit: string, title: string, size = 5) => (
    <label title={title}>{label}<input id={`tl-${key}`} value={f[key]} size={size} inputMode="decimal" onChange={(e) => set({ [key]: e.target.value })} />{unit && <span className="muted small">{unit}</span>}</label>);

  const asked = (): TwoLegRequest | null => { try { setError(null); return twoLegRequest(f); } catch (e) { setError((e as Error).message); return null; } };
  const lock = () => { const body = asked(); if (body) { addRow("lock", twoLegWords(body), [fingerprint(twoLegRule(body))]); setStatus("Locked. From now on this rule is the one you said you would test."); } };
  const run = async () => {
    const body = asked();
    if (!body) return;
    const at = Date.now(), rule = fingerprint(twoLegRule(body));
    cancel.current = false; setBusy(true); setStatus("");
    try {
      const ready = await loadInSteps(() => api.twoLegStep(body), (text, share) => setLoading({ text, share }), () => cancel.current);
      setLoading(null);
      if (!ready) { setStatus("Stopped. What was loaded is kept."); return; }
      setStatus("Calculating…");
      const r = await api.twoLegs(body);
      setResult({ r, rule });
      addRow("carry", `${twoLegWords(body)}${r.metrics.t === null ? "" : `: t = ${r.metrics.t.toFixed(2)}`}`, [rule], at);
      setStatus(`Done: ${r.metrics.days} days, position open ${percent(r.metrics.held_pct, 0)} of the time.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e)); setStatus("");
    } finally { setLoading(null); setBusy(false); }
  };

  const r = result?.r, m = r?.metrics;
  const tiles: [string, string, string, string?][] = r && m ? [
    ["Net P&L", money(m.net_pnl), "Everything together", m.net_pnl >= 0 ? "up" : "down"],
    ["Per year", percent(m.yearly_pct), "Return on the whole capital, as a yearly rate"],
    ["Funding received", money(r.parts.funding), "Received minus paid, on the size of the short"],
    ["Price of both legs", money(r.parts.price), "Nearly zero while the hedge holds; not zero when spot and perpetual drift apart or a leg is lost"],
    ["Fees and slippage", money(r.parts.costs), "Opening, refilling and closing"],
    ["Lost to liquidations", money(r.parts.liquidation), "What was left in the margin account when the exchange closed the short"],
    ["Liquidations", String(m.liquidations), "How often the short was closed by force", m.liquidations ? "down" : ""],
    ["Closest to liquidation", m.nearest_liquidation_pct === null ? "n/a" : percent(Math.max(0, m.nearest_liquidation_pct)), "How much further the mark price could have risen at the worst moment"],
    ["Refills", String(m.refills), "How often coins were sold to refill the margin"],
    ["Max drawdown", percent(m.max_drawdown_pct, 2), "Measured every hour"],
    ["Sharpe ratio", m.sharpe === null ? "n/a" : ratio(m.sharpe), "Looks high for carry until something breaks: the losses are rare and large"],
    ["Funding rate, yearly", percent(m.funding_yearly_pct), "Average over the whole window, also while no position was open"],
  ] : [];
  const symbol = meta.symbols.find((s) => s.symbol === f.symbol);
  return (
    <div id="tl-panel">
      <Step n={1} title="Coin and rule" hint="Buy the coin on the spot market and short the same amount of its perpetual." id="tl-step-rule">
        <div className="param-row">
          <span>Symbol</span><TickerSearch id="tl-symbol" symbols={meta.symbols} value={f.symbol} onChange={(s) => set({ symbol: s })} /><span className="muted small">{symbol?.name.split(" perpetual")[0]}</span>
          <label>Hold<select id="tl-mode" value={f.mode} onChange={(e) => set({ mode: e.target.value as TwoLegForm["mode"] })}><option value="always">all the time</option><option value="signal">only while funding is high</option></select></label>
          {f.mode === "signal" && <>{input("lookback", "Average of", "days", "Days of funding averaged, decided once a day at 00:00 UTC")}
            {input("enter", "Open above", "% a year", "Open when the average is at or above this")}{input("leave", "Close below", "% a year", "Close when the average falls below this")}</>}
        </div>
      </Step>
      <Step n={2} title="Margin of the short" hint="The gain of the coins does not help the short: its margin account has to survive on its own." id="tl-step-margin">
        <div className="param-row">
          {input("leverage", "Leverage", "x", "2 means: two thirds of the capital buy coins, one third is the margin of the short")}
          {input("refill", "Refill at", "% of the starting margin", "When less is left, coins are sold and both legs made smaller, at the next hour. 0 = never")}
          {input("maintenance", "Maintenance margin", "%", "The exchange closes the short when the margin falls to this share of the position. It depends on coin and size; Binance shows it in its contract rules")}
        </div>
      </Step>
      <Step n={3} title="History, fees and slippage" hint="Opening and closing means four trades." id="tl-step-costs">
        <div className="param-row">
          <label>History<select id="tl-days" value={f.days} onChange={(e) => set({ days: Number(e.target.value) })}>{WINDOWS.map(([d, l]) => <option key={d} value={d}>{l}</option>)}</select></label>
          {input("spotFee", "Spot fee", "%", "Binance's standard spot rate is 0.1 %")}
          {input("perpFee", "Perpetual fee", "%", "Binance's standard taker rate is 0.05 %")}
          {input("slippage", "Slippage", "% per trade", "How much worse than the opening price you trade")}
          {input("capital", "Starting capital", "$", "For both legs together", 8)}
        </div>
      </Step>
      <Step n={4} title="Run" id="tl-step-run">
        <div className="param-row">
          <button id="tl-run" type="button" className="primary" disabled={busy} onClick={() => void run()}>Run two-leg backtest</button>
          <button id="tl-lock" type="button" disabled={busy} onClick={lock} title="Writes this exact rule and the time into the research log, before you see a result.">Lock this rule</button>
          <span id="tl-status" className="muted">{status}</span>
        </div>
        {loading && <LoadBar id="tl-loading" {...loading} onCancel={() => { cancel.current = true; }} />}
        <TrialLine id="tl-trials" />
        {error && <div className="banner" role="alert" id="tl-error">{error}</div>}
      </Step>

      {r && m && (
        <section className="results" id="tl-results">
          <h3>Results: {r.symbol}</h3>
          <HypotheticalNotice />
          {r.warnings.length > 0 && <ul className="warnings" id="tl-warnings">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
          <p className="muted small">{utcDay(r.window.start)} to {utcDay(r.window.end)} (UTC) · fingerprint {r.fingerprint.slice(0, 16)}</p>
          <ResultBar id="tl-bar" t={m.t} rule={result!.rule} dataEnd={r.window.end} zone={zone} />
          <dl id="tl-metrics" className="metrics">
            {tiles.map(([label, value, help, tone]) => <div key={label} className="metric" title={help}><dt>{label}</dt><dd className={tone ?? ""}>{value}</dd></div>)}
          </dl>
          <div className="chart-pair">
            <SeriesChart id="tl-equity" title="Equity curve" points={r.equity} color={palette.accent} zone={zone} />
            <SeriesChart id="tl-margin" title={`Margin of the short, lowest of each day (% of the position; closed by force at ${percent(r.rules.maintenance * 100)})`} points={r.margin} color={palette.neutral} zone={zone} />
          </div>
          <h4>Year by year (% of capital)</h4>
          <div className="table-wrap">
            <table id="tl-years">
              <thead><tr><th>Year</th><th>Funding</th><th>Price of both legs</th><th>Costs</th><th>Liquidations</th><th>Net</th></tr></thead>
              <tbody>{r.years.map((y) => <tr key={y.year}><td>{y.year}{y.days < 360 ? ` (${y.days} days)` : ""}</td>{[y.funding, y.price, y.costs, y.liquidation].map((v, i) => <td key={i}>{percent(v, 2)}</td>)}
                <td className={y.net >= 0 ? "up" : "down"}>{percent(y.net, 2)}</td></tr>)}</tbody>
            </table>
          </div>
          <h4>What happened</h4>
          <div className="table-wrap" style={{ maxHeight: 280 }}>
            <table id="tl-events">
              <thead><tr><th>Time</th><th>Event</th><th>Size</th></tr></thead>
              <tbody>{[...r.events].reverse().map((e) => <tr key={e.time + e.what}><td>{formatIso(e.time, zone)}</td><td className={e.what === "LIQUIDATED" ? "down" : ""}>{e.what}{e.price ? ` at ${money(e.price)}` : ""}</td><td>{money(e.amount)}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
