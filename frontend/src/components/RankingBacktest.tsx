/** Backtest of a ranking over many coins (D-135): rank, hold the top and the bottom, rebalance. Part of the Backtest tab. */
import { useEffect, useRef, useState } from "react";

import { api, type LoadStep, type RankingRequest, type RankingResponse } from "../api";
import { utcDay, money, percent, ratio, type Zone } from "../format";
import { HypotheticalNotice } from "../legal/Notices";
import { palette } from "../theme";
import { addRow, fingerprint } from "../trials";
import { Step } from "./Forms";
import { ResultBar, TrialLine } from "./ResearchLog";
import { SeriesChart } from "./SeriesChart";

const SCORES = { return: "past return", funding: "funding paid", volatility: "volatility" } as const;
const SIDES = { long_short: "buy the top, short the bottom", long: "only buy the top", short: "only short the bottom" } as const;
const WINDOWS = [[180, "6 months"], [365, "1 year"], [730, "2 years"], [1095, "3 years"], [2500, "all, since 2021"]] as const;

export interface RankingForm { score: keyof typeof SCORES; lookback: string; skip: string; hold: string; universe: string; picks: string; reverse: boolean;
  side: keyof typeof SIDES; weighting: "equal" | "inverse_vol"; days: number; fee: string; slippage: string; capital: string }
export const RANKING_START: RankingForm = { score: "return", lookback: "21", skip: "0", hold: "7", universe: "30", picks: "6", reverse: false, side: "long_short",
  weighting: "equal", days: 365, fee: "0.05", slippage: "0.03", capital: "100000" };

/** The form as a request; says in plain words what is wrong. */
export function rankingRequest(f: RankingForm): RankingRequest {
  const number = (text: string, label: string, low: number, high: number, whole = true) => {
    const v = Number(text);
    if (text.trim() === "" || !Number.isFinite(v) || v < low || v > high || (whole && !Number.isInteger(v))) throw new Error(`${label}: enter a ${whole ? "whole " : ""}number from ${low} to ${high}.`);
    return v;
  };
  const universe = number(f.universe, "Coins to choose from", 5, 50), lookback = number(f.lookback, "Lookback", 2, 365);
  return { score: f.score, lookback, skip: f.score === "return" ? number(f.skip, "Skip the newest days", 0, lookback - 1) : 0, hold: number(f.hold, "Rebalance every", 1, 90), universe,
    picks: number(f.picks, "Coins per side", 1, Math.floor(universe / 2)), reverse: f.reverse, side: f.side, weighting: f.weighting, days: f.days,
    capital: number(f.capital, "Starting capital", 1, 1e9, false), cost: (number(f.fee, "Fee", 0, 2, false) + number(f.slippage, "Slippage", 0, 2, false)) / 100 };
}
/** What makes it another rule: not the length of the history, the costs or the capital. */
export function rankingRule(r: RankingRequest): unknown {
  const { days: _d, capital: _c, cost: _k, ...rules } = r;
  return { ranking: rules };
}
export function rankingWords(r: RankingRequest): string {
  const first = r.reverse ? "lowest" : "highest", last = r.reverse ? "highest" : "lowest";
  const what = r.side === "long" ? `buy the ${r.picks} ${first}` : r.side === "short" ? `short the ${r.picks} ${last}` : `buy the ${r.picks} ${first}, short the ${r.picks} ${last}`;
  return `${r.universe} largest coins by ${SCORES[r.score]} over ${r.lookback} days${r.skip ? ` without the newest ${r.skip}` : ""}: ${what}, every ${r.hold} day${r.hold === 1 ? "" : "s"}${r.weighting === "inverse_vol" ? ", calmer coins larger" : ""}`;
}
const coin = (s: string) => s.replace(/USDT$/, "");

/** Calls a loading step until everything is there. Shows how far it is; `cancelled` ends it between two steps. */
export async function loadInSteps(step: () => Promise<LoadStep>, show: (text: string, share: number) => void, cancelled: () => boolean, rest = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<boolean> {
  for (;;) {
    const s = await step();
    if (cancelled()) return false;
    if (s.ready) return true;
    const what = s.stage === "candles" ? "Daily candles" : s.stage === "spot" ? "Spot candles" : s.stage === "hours" ? "Hourly candles" : "Funding payments";
    show(`${what}: ${s.done} of ${s.total}${s.wait > 2 ? `. Binance allows no more requests for now; going on in ${Math.ceil(s.wait)} s` : ""}`, s.total ? s.done / s.total : 0);
    await rest(Math.max(150, s.wait * 1000));         // lets the charts use the engine in between
    if (cancelled()) return false;
  }
}

export function LoadBar({ id, text, share, onCancel }: { id: string; text: string; share: number; onCancel: () => void }) {
  return (
    <div id={id} className="param-row" role="status">
      <progress value={share} max={1} style={{ width: 180, accentColor: palette.accent }} />
      <span className="muted small">{text}</span>
      <button type="button" onClick={onCancel}>Stop</button>
    </div>
  );
}

export function RankingBacktest({ zone }: { zone: Zone }) {
  const [f, setF] = useState<RankingForm>(RANKING_START), [result, setResult] = useState<{ r: RankingResponse; rule: string } | null>(null);
  const [error, setError] = useState<string | null>(null), [loading, setLoading] = useState<{ text: string; share: number } | null>(null), [busy, setBusy] = useState(false), [status, setStatus] = useState("");
  const cancel = useRef(false);
  useEffect(() => () => { cancel.current = true; }, []);
  const set = (p: Partial<RankingForm>) => setF((x) => ({ ...x, ...p }));
  const input = (key: "lookback" | "skip" | "hold" | "universe" | "picks" | "fee" | "slippage" | "capital", label: string, unit: string, title: string, size = 5) => (
    <label title={title}>{label}<input id={`rk-${key}`} value={f[key]} size={size} inputMode="decimal" onChange={(e) => set({ [key]: e.target.value })} />{unit && <span className="muted small">{unit}</span>}</label>);

  const asked = (): RankingRequest | null => { try { setError(null); return rankingRequest(f); } catch (e) { setError((e as Error).message); return null; } };
  const lock = () => { const body = asked(); if (body) { addRow("lock", rankingWords(body), [fingerprint(rankingRule(body))]); setStatus("Locked. From now on this rule is the one you said you would test."); } };
  const run = async () => {
    const body = asked();
    if (!body) return;
    const at = Date.now(), rule = fingerprint(rankingRule(body));
    cancel.current = false; setBusy(true); setStatus("");
    try {
      const ready = await loadInSteps(() => api.rankingStep(body), (text, share) => setLoading({ text, share }), () => cancel.current);
      setLoading(null);
      if (!ready) { setStatus("Stopped. What was loaded is kept."); return; }
      setStatus("Calculating…");
      const r = await api.ranking(body);
      setResult({ r, rule });
      addRow("ranking", `${rankingWords(body)}${r.metrics.t === null ? "" : `: t = ${r.metrics.t.toFixed(2)}`}`, [rule], at);
      setStatus(`Done: ${r.metrics.rebalancings} rebalancings over ${r.metrics.days} days, ${r.coins_loaded} coins looked at.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e)); setStatus("");
    } finally { setLoading(null); setBusy(false); }
  };

  const r = result?.r, m = r?.metrics;
  const tiles: [string, string, string, string?][] = r && m ? [
    ["Net P&L", money(m.net_pnl), "After funding, fees and slippage", m.net_pnl >= 0 ? "up" : "down"],
    ["Return", percent(m.return_pct), "Of the starting capital"],
    ["Max drawdown", percent(m.max_drawdown_pct), "Largest fall from a previous peak, measured once a day"],
    ["Sharpe ratio", m.sharpe === null ? "n/a" : ratio(m.sharpe), "Daily returns, times √365"],
    ["First / second half", r.halves.map((x) => (x === null ? "n/a" : ratio(x))).join(" / "), "Sharpe ratio of each half: an edge that only lived in one half is suspicious"],
    ["Bought coins", money(r.parts.long), "Price gains and losses of the bought coins"],
    ["Shorted coins", money(r.parts.short), "Price gains and losses of the shorted coins"],
    ["Funding", money(r.parts.funding), "Received minus paid"],
    ["Fees and slippage", money(r.parts.costs), "On everything traded"],
    ["Traded per rebalancing", percent(m.turnover_pct), "Share of the capital"],
    ["Market exposure (beta)", m.beta === null ? "n/a" : ratio(m.beta), "1 = moves like the whole market, 0 = independent of it"],
    ["Same coins, just held", m.market_return_pct === null ? "n/a" : percent(m.market_return_pct), "All coins to choose from in equal parts, rebalanced daily, without costs and funding"],
  ] : [];
  return (
    <div id="rk-panel">
      <Step n={1} title="Ranking" hint="What the coins are sorted by, using finished days only." id="rk-step-score">
        <div className="param-row">
          <label>Sort by<select id="rk-score" value={f.score} onChange={(e) => set({ score: e.target.value as RankingForm["score"], ...(e.target.value === "funding" ? { lookback: "7", reverse: true } : {}) })}>
            {Object.entries(SCORES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          {input("lookback", "over", "days", "The score uses this many finished days")}
          {f.score === "return" && input("skip", "without the newest", "days", "0 = use every day. Some studies leave out the newest days")}
          <label title="On: the LOWEST scores are bought and the highest shorted"><input id="rk-reverse" type="checkbox" checked={f.reverse} onChange={(e) => set({ reverse: e.target.checked })} /> buy the lowest</label>
        </div>
      </Step>
      <Step n={2} title="Coins and positions" hint="Chosen again at every rebalancing from what was known then, delisted coins included." id="rk-step-coins">
        <div className="param-row">
          {input("universe", "Coins to choose from", "largest", "By dollar volume of the last 30 days; at least 90 days old")}
          {input("picks", "Coins per side", "", "At most half of the coins to choose from")}
          <label>Positions<select id="rk-side" value={f.side} onChange={(e) => set({ side: e.target.value as RankingForm["side"] })}>{Object.entries(SIDES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Sizes<select id="rk-weighting" value={f.weighting} onChange={(e) => set({ weighting: e.target.value as RankingForm["weighting"] })}>
            <option value="equal">equal</option><option value="inverse_vol">calmer coins larger</option></select></label>
          {input("hold", "Rebalance every", "days", "At 00:00 UTC")}
        </div>
      </Step>
      <Step n={3} title="History, fees and slippage" hint="Small coins cost more to trade than Bitcoin. Funding is always included." id="rk-step-costs">
        <div className="param-row">
          <label>History<select id="rk-days" value={f.days} onChange={(e) => set({ days: Number(e.target.value) })}>{WINDOWS.map(([d, l]) => <option key={d} value={d}>{l}</option>)}</select></label>
          {input("fee", "Fee", "% per trade", "Binance's standard taker rate is 0.05 %")}
          {input("slippage", "Slippage", "% per trade", "How much worse than the opening price you trade. A guess; try 0.1 for small coins")}
          {input("capital", "Starting capital", "$", "Split between the two sides, without leverage", 9)}
        </div>
      </Step>
      <Step n={4} title="Run" id="rk-step-run">
        <div className="param-row">
          <button id="rk-run" type="button" className="primary" disabled={busy} onClick={() => void run()}>Run ranking backtest</button>
          <button id="rk-lock" type="button" disabled={busy} onClick={lock} title="Writes this exact rule and the time into the research log, before you see a result.">Lock this rule</button>
          <span id="rk-status" className="muted">{status}</span>
        </div>
        {loading && <LoadBar id="rk-loading" {...loading} onCancel={() => { cancel.current = true; }} />}
        <p className="muted small">The first run of a period loads up to a few hundred coins: about a minute for one year, up to ten for the whole history. Later runs use the local copy.</p>
        <TrialLine id="rk-trials" />
        {error && <div className="banner" role="alert" id="rk-error">{error}</div>}
      </Step>

      {r && m && (
        <section className="results" id="rk-results">
          <h3>Results</h3>
          <HypotheticalNotice />
          {r.warnings.length > 0 && <ul className="warnings" id="rk-warnings">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
          <p className="muted small">{utcDay(r.window.start)} to {utcDay(r.window.end)} (UTC) · fingerprint {r.fingerprint.slice(0, 16)}
            {r.delisted.length > 0 && <> · stopped trading while held: {r.delisted.map(coin).join(", ")}</>}</p>
          <ResultBar id="rk-bar" t={m.t} rule={result!.rule} dataEnd={r.window.end} zone={zone} />
          <dl id="rk-metrics" className="metrics">
            {tiles.map(([label, value, help, tone]) => <div key={label} className="metric" title={help}><dt>{label}</dt><dd className={tone ?? ""}>{value}</dd></div>)}
          </dl>
          <div className="chart-pair">
            <SeriesChart id="rk-equity" title="Equity curve" points={r.equity} color={palette.accent} zone={zone} />
            <SeriesChart id="rk-drawdown" title="Drawdown ($)" points={r.drawdown} color={palette.down} zone={zone} invert />
          </div>
          <h4>Year by year (% of capital)</h4>
          <div className="table-wrap">
            <table id="rk-years">
              <thead><tr><th>Year</th><th>Bought coins</th><th>Shorted coins</th><th>Funding</th><th>Costs</th><th>Net</th><th>Sharpe</th></tr></thead>
              <tbody>{r.years.map((y) => <tr key={y.year}><td>{y.year}{y.days < 360 ? ` (${y.days} days)` : ""}</td>{[y.long, y.short, y.funding, y.costs].map((v, i) => <td key={i}>{percent(v)}</td>)}
                <td className={y.net >= 0 ? "up" : "down"}>{percent(y.net)}</td><td>{y.sharpe === null ? "-" : ratio(y.sharpe)}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="muted small">The parts are added up day by day; Net is compounded, so it is not exactly their sum.</p>
          <h4>Which coins decided it</h4>
          <p id="rk-coins" className="small">Most earned: {r.best_coins.map((c) => `${coin(c.coin)} ${money(c.pnl)}`).join(", ")}. Most lost: {r.worst_coins.map((c) => `${coin(c.coin)} ${money(c.pnl)}`).join(", ")}.
            {m.net_pnl > 0 && r.best_coins[0] && r.best_coins[0].pnl > m.net_pnl / 2 && <b> One coin made more than half of the profit.</b>}</p>
          <h4>Rebalancings</h4>
          <div className="table-wrap" style={{ maxHeight: 320 }}>
            <table id="rk-rebalancings">
              <thead><tr><th>Day</th><th>Bought</th><th>Shorted</th><th>Traded</th></tr></thead>
              <tbody>{[...r.rebalancings].reverse().map((x) => <tr key={x.day}><td>{utcDay(x.day)}</td><td>{x.long.map(coin).join(", ") || "-"}</td><td>{x.short.map(coin).join(", ") || "-"}</td><td>{percent(x.traded * 100)}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="muted small">A record of what the rule would have done. Not a recommendation.</p>
        </section>
      )}
    </div>
  );
}
