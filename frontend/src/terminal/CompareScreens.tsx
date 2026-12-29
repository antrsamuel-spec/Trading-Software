/** Markets next to each other (D-125): COMP, several coins on one scale, and CORR, how closely a list moves together. */
import { useMemo, useState } from "react";

import type { SymbolInfo } from "../api";
import { LinesChart } from "../components/LinesChart";
import { formatFull } from "../format";
import { candles } from "../live/oneMarket";
import { priceBoard } from "../live/prices";
import { coinName, exactTicker } from "../tickers";
import { COMPARE_COLORS, palette, rgba } from "../theme";
import { WindowTools } from "../components/WindowTools";
import { compareAll, compareArgs, correlations, SPANS } from "./compare";
import { FN } from "./functions";
import { listFor, readyLists } from "./lists";
import { allLive } from "./MonitorScreens";
import { LiveState, pct, side, useFeed, useLoad, usePrices, useTerminal, type ScreenProps } from "./parts";
import { runIn, setPage } from "./store";

const REFRESH = 120_000;
/** Loads candles of several markets; one that fails is left out and named. */
async function loadAll(coins: readonly SymbolInfo[], interval: string, limit: number) {
  const got = await Promise.allSettled(coins.map((c) => candles(c.binance_symbol!, interval, limit)));
  const ok = got.flatMap((g, i) => (g.status === "fulfilled" && g.value.length > 1 ? [{ coin: coins[i]!, candles: g.value }] : []));
  const bad = got.find((g) => g.status === "rejected");
  if (!ok.length && bad) throw bad.reason instanceof Error ? bad.reason : new Error(String(bad.reason));
  return { ok, missing: coins.filter((c) => !ok.some((o) => o.coin === c)).map((c) => c.symbol) };
}

function Spans({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  return <div className="timeframes" role="group" aria-label="Period">{SPANS.map((s) => <button key={s.id} type="button" aria-pressed={s.id === value} onClick={() => onPick(s.id)}>{s.label}</button>)}</div>;
}

/** COMP: all coins start at zero, so that only their moves are compared. */
export function Compare({ i, page, meta, zone, symbol, visible }: ScreenProps) {
  const { span, others } = compareArgs(page.arg, meta.symbols, page.symbol);
  const coins = symbol?.binance_symbol ? [symbol, ...others] : others, names = coins.map((c) => c.symbol).join();
  const [add, setAdd] = useState("");
  const { data, error } = useLoad(visible && coins.length ? () => loadAll(coins, span.interval, span.limit) : null, `comp:${names}:${span.id}`, REFRESH);
  usePrices(`terminal-comp${i}`, coins.map((c) => c.binance_symbol!), visible);
  const board = priceBoard(), live = (data?.ok ?? []).map((o) => board.quotes.get(o.coin.binance_symbol!)?.price ?? null), key = live.join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const all = useMemo(() => (data ? compareAll(data.ok.map((o) => o.candles), span.step, live) : null), [data, span, key]);
  // A coin keeps its colour when another one is missing.
  const color = (c: SymbolInfo) => COMPARE_COLORS[Math.max(0, coins.findIndex((x) => x.symbol === c.symbol))]!;
  const lines = useMemo(() => (all && data ? all.rows.map((r, k) => ({ name: data.ok[k]!.coin.symbol, color: color(data.ok[k]!.coin), points: r.line })) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, data]);
  const go = (list: readonly SymbolInfo[], id = span.id) => setPage(i, { arg: [...list.map((c) => c.symbol), id].join(" ") });
  const submit = () => {
    const found = exactTicker(meta.symbols, add) ?? meta.symbols.find((s) => coinName(s).toLowerCase() === add.trim().toLowerCase());
    if (found?.binance_symbol && !coins.some((c) => c.symbol === found.symbol) && coins.length < COMPARE_COLORS.length) { go([...others, found]); setAdd(""); }
  };
  const main = data?.ok[0]?.coin.symbol, short = all && data && all.start > data.ok[0]!.candles[0]!.time, full = coins.length >= COMPARE_COLORS.length;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={!board.silent()} what="prices from Binance" />
      </>}>
        <Spans value={span.id} onPick={(id) => go(others, id)} />
        <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <input id={`comp-add-${i}`} value={add} disabled={full} placeholder={full ? "Six at most" : "Add a market"} size={12} aria-label="Add a market to compare" onChange={(e) => setAdd(e.target.value)} />
          <button type="submit" className="btn ghost" disabled={full}>Add</button>
        </form>
      </WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        {all && all.rows.length > 0 && <LinesChart id={`comp-chart-${i}`} title="Change since the start, percent" lines={lines} zone={zone} level={0} />}
        {all && data && (
          <table id={`comp-table-${i}`} className="term-table">
            <thead><tr><th>Market</th><th title="From the first price on the chart to the price now">Change</th><th title="Typical size of the moves, scaled to a year">Volatility, yearly</th>
              <th title="Deepest fall from an earlier high in this period">Deepest fall</th><th title={`1: moves exactly like ${main}. 0: no connection. -1: moves the opposite way.`}>Moves like {main}</th>
              <th title={`How much it usually moved when ${main} moved 1 %`}>Per 1 % of {main}</th><th /></tr></thead>
            <tbody>{all.rows.map((r, k) => {
              const c = data.ok[k]!.coin;
              return (
                <tr key={c.symbol} data-coin={c.symbol}>
                  <th scope="row" title={coinName(c)}><i className="line-key" style={{ background: color(c) }} />{c.symbol}</th>
                  <td className={side(r.change)}>{pct(r.change)}</td><td>{r.volatility === null ? "too short" : `${(r.volatility * 100).toFixed(0)}%`}</td><td>{pct(r.drawdown)}</td>
                  <td>{k ? (r.correlation === null ? "too short" : r.correlation.toFixed(2)) : ""}</td><td>{k ? (r.beta === null ? "too short" : `${r.beta.toFixed(2)}%`) : ""}</td>
                  <td>{others.length > 1 && others.some((o) => o.symbol === c.symbol) && <button type="button" className="term-x" aria-label={`Take ${c.symbol} out`} onClick={() => go(others.filter((o) => o.symbol !== c.symbol))}>×</button>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
        {all && data && <p className="muted term-note">
          All start at zero on {formatFull(all.start, zone)}.{short ? " One of them was listed later, so the period is shorter." : ""}
          {data.missing.length ? ` No prices for ${data.missing.join(", ")}.` : ""} Past moves; they do not say what comes next.</p>}
        {data && !all && <p className="muted term-note">These markets have no common period yet.</p>}
        {!data && !error && <p className="muted term-note">Loading…</p>}
      </div>
    </div>
  );
}

const MOST_COINS = 12;

/** CORR: the correlation of every pair of a watchlist, or of the busiest markets of a sector. */
export function Correlations({ i, page, meta, visible }: ScreenProps) {
  const { lists } = useTerminal(), words = page.arg.trim().split(/\s+/);
  const span = SPANS.find((s) => words.some((w) => w.toUpperCase() === s.id)) ?? SPANS[2]!;
  const list = listFor(words.filter((w) => w.toUpperCase() !== span.id).join(" "), lists, meta, MOST_COINS);
  useFeed(visible && list.group && !list.coins.length ? allLive : null, `corr${visible}${list.group}${list.coins.length > 0}`, 1000);
  const coins = list.coins.map((c) => meta.symbols.find((s) => s.symbol === c)).filter((s): s is SymbolInfo => !!s?.binance_symbol).slice(0, MOST_COINS);
  const { data, error } = useLoad(visible && coins.length > 1 ? () => loadAll(coins, span.interval, span.limit) : null, `corr:${coins.map((c) => c.symbol).join()}:${span.id}`, REFRESH);
  const grid = useMemo(() => (data ? correlations(data.ok.map((o) => o.candles)) : null), [data]);
  const go = (name: string, id: string) => setPage(i, { arg: `${name} ${id}`.trim() });
  const average = (row: (number | null)[], k: number) => { const v = row.filter((x, n): x is number => n !== k && x !== null); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null; };
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <span className="muted">1: move together · 0: no connection · −1: opposite</span>
      </>}>
        <Spans value={span.id} onPick={(id) => go(list.group ?? list.name, id)} />
        <label>List <select value={list.group ? `#${list.group}` : list.name} aria-label="Your lists" onChange={(e) => go(e.target.value.replace(/^#/, ""), span.id)}>
          <optgroup label="Yours">{lists.map((l) => <option key={l.name} value={l.name}>{l.name}</option>)}</optgroup>
          {readyLists(meta).map((g) => <optgroup key={g.title} label={g.title}>{g.items.map((x) => <option key={x.id} value={`#${x.id}`}>{x.name}</option>)}</optgroup>)}
        </select></label>
      </WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        {grid && data && (
          <table id={`corr-table-${i}`} className="term-table corr">
            <thead><tr><th />{data.ok.map((o) => <th key={o.coin.symbol}>{o.coin.symbol}</th>)}<th title="Average with all the others: the lowest one moves most on its own">Average</th></tr></thead>
            <tbody>{grid.map((row, a) => {
              const x = data.ok[a]!.coin.symbol, mean = average(row, a);
              return (
                <tr key={x}><th scope="row">{x}</th>
                  {row.map((v, b) => {
                    const y = data.ok[b]!.coin.symbol;
                    if (a === b) return <td key={y} className="same" />;
                    return <td key={y} style={v === null ? undefined : { background: rgba(v >= 0 ? palette.accent : palette.down, Math.abs(v) * 0.5) }}>
                      <button type="button" data-pair={`${x}-${y}`} title={`Compare ${x} with ${y}`} onClick={() => runIn(i, { symbol: x, fn: FN("COMP"), arg: `${y} ${span.id}` })}>{v === null ? "–" : v.toFixed(2)}</button></td>;
                  })}
                  <td><b>{mean === null ? "–" : mean.toFixed(2)}</b></td></tr>
              );
            })}</tbody>
          </table>
        )}
        {coins.length < 2 && <p className="muted term-note">{list.group ? "Loading the markets…" : "This list needs at least two markets. Add some in the watchlist (W)."}</p>}
        {data && <p className="muted term-note">Measured on the changes of {span.candle} candles over {span.label}. Click a number to compare the two.
          {list.coins.length > MOST_COINS ? ` The first ${MOST_COINS} markets of the list are shown.` : ""}{data.missing.length ? ` No prices for ${data.missing.join(", ")}.` : ""}</p>}
        {!data && !error && coins.length > 1 && <p className="muted term-note">Loading…</p>}
      </div>
    </div>
  );
}
