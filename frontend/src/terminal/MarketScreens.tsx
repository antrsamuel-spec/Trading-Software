/** The terminal's lists and pages about markets (D-123): W, MOST, DES, HP, FUND, OI, QR. */
import { useEffect, useMemo, useRef, useState } from "react";

import { api, type Bar } from "../api";
import { countdown, rateText } from "../calendar/events";
import { compactUsd } from "../chart/liveHeatmap";
import { normalizeDays } from "../components/DataSelector";
import { SeriesChart } from "../components/SeriesChart";
import { formatClock, formatFull, pricePrecision } from "../format";
import { allMarkets, type MarketRow } from "../live/allMarkets";
import { liveFeed, type LiveFeed } from "../live/feed";
import { bookTicker, fundingHistory, longShare, OI_PERIODS, openInterest, openInterestHistory, yearly, type Quote } from "../live/oneMarket";
import { priceBoard } from "../live/prices";
import { flow } from "../live/tape";
import { coinName, exactTicker } from "../tickers";
import { palette } from "../theme";
import { timeframe } from "./command";
import { FN } from "./functions";
import { allLive, marketsOf } from "./MonitorScreens";
import { LiveState, pct, priceText, side, Tick, useFeed, useLoad, usePrices, useTerminal, type ScreenProps } from "./parts";
import { sectorOf, SECTORS, type Market } from "./sectors";
import { addList, deleteList, listNamed, pickSymbol, runIn, setMenu, setPage, toggleWatch } from "./store";

type Sort = { by: string; down: boolean };

/** A column title that sorts. */
function Head({ id, label, sort, onSort, title }: { id: string; label: string; sort: Sort; onSort: (s: Sort) => void; title?: string }) {
  const on = sort.by === id;
  return (
    <th aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined} title={title}>
      <button type="button" className="th-sort" onClick={() => onSort({ by: id, down: on ? !sort.down : true })}>{label}{on ? (sort.down ? " ▾" : " ▴") : ""}</button>
    </th>
  );
}

/** Where the price is between the day's low and high. */
function RangeBar({ r, price }: { r: MarketRow; price: number }) {
  const share = r.high > r.low ? Math.min(1, Math.max(0, (price - r.low) / (r.high - r.low))) : 0.5;
  return <span className="range-bar" title="Where the price is between the lowest and highest price of the last 24 hours"><i style={{ left: `${share * 100}%` }} /></span>;
}

/** W: your own lists, live. */
export function Watchlist({ i, page, meta, visible }: ScreenProps) {
  const { lists } = useTerminal(), list = listNamed(page.arg, lists), watch = list.coins;
  const [sort, setSort] = useState<Sort>({ by: "", down: true });
  const [add, setAdd] = useState("");
  const infos = useMemo(() => watch.map((w) => meta.symbols.find((s) => s.symbol === w)).filter((s) => !!s?.binance_symbol) as ScreenProps["symbol"][] as NonNullable<ScreenProps["symbol"]>[], [watch, meta.symbols]);
  useFeed(visible ? allLive : null, `w${visible}`);
  usePrices(`terminal-w${i}`, infos.map((s) => s.binance_symbol!), visible);
  const board = priceBoard(), all = allMarkets();
  const rows = infos.map((s) => {
    const r = all.rows.get(s.binance_symbol!), q = board.quotes.get(s.binance_symbol!);
    const price = q?.price ?? r?.price ?? null, change = q ? q.price / q.open24h - 1 : r?.change ?? null;
    return { s, r, price, change };
  });
  if (sort.by) {
    const value = (x: (typeof rows)[number]): number | string => sort.by === "symbol" ? x.s.symbol : sort.by === "change" ? x.change ?? 0
      : sort.by === "volume" ? x.r?.volume ?? 0 : sort.by === "funding" ? x.r?.funding ?? 0 : x.price ?? 0;
    rows.sort((a, b) => { const x = value(a), y = value(b); return (x < y ? -1 : x > y ? 1 : 0) * (sort.down ? -1 : 1); });
  }
  const submit = () => {
    const found = exactTicker(meta.symbols, add) ?? meta.symbols.find((s) => coinName(s).toLowerCase() === add.trim().toLowerCase());
    if (found && !watch.includes(found.symbol)) toggleWatch(list.name, found.symbol);
    if (found) setAdd("");
  };
  return (
    <div className="term-screen">
      <div className="term-tools">
        <select id={`watch-list-${i}`} value={list.name} aria-label="Your lists" onChange={(e) => {
          const v = e.target.value;
          if (v === "+new") { const made = addList(window.prompt("Name for the new list:", "") ?? ""); if (made) setPage(i, { arg: made }); }
          else if (v === "+delete") { if (window.confirm(`Delete the list "${list.name}"?`)) { deleteList(list.name); setPage(i, { arg: "" }); } }
          else setPage(i, { arg: v });
        }}>
          {lists.map((l) => <option key={l.name} value={l.name}>{l.name}</option>)}
          <option value="+new">New list…</option>
          {lists.length > 1 && <option value="+delete">Delete this list…</option>}
        </select>
        <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <input id={`watch-add-${i}`} value={add} placeholder="Add a coin" size={11} aria-label="Add a coin to the watchlist" onChange={(e) => setAdd(e.target.value)} />
          <button type="submit" className="btn ghost">Add</button>
        </form>
        <LiveState live={!board.silent()} what="prices from Binance" />
      </div>
      <div className="term-scroll">
        <table className="term-table">
          <thead><tr>
            <Head id="symbol" label="Market" sort={sort} onSort={setSort} /><Head id="price" label="Last" sort={sort} onSort={setSort} />
            <Head id="change" label="24 h" sort={sort} onSort={setSort} title="Change over the last 24 hours" /><th>Range</th>
            <Head id="volume" label="Volume" sort={sort} onSort={setSort} title="Traded in the last 24 hours, in dollars" />
            <Head id="funding" label="Funding" sort={sort} onSort={setSort} title="Next payment: above zero, longs pay shorts" /><th />
          </tr></thead>
          <tbody>{rows.map(({ s, r, price, change }) => (
            <tr key={s.symbol} data-market={s.symbol} className={page.symbol === s.symbol ? "on" : ""} onClick={() => pickSymbol(i, s.symbol)}>
              <th scope="row" title={coinName(s)}>{s.symbol}</th>
              <td><Tick value={price}>{priceText(price, s)}</Tick></td>
              <td className={side(change)}>{pct(change)}</td>
              <td>{r && price !== null && <RangeBar r={r} price={price} />}</td>
              <td>{r ? compactUsd(r.volume) : "…"}</td>
              <td className={side(r?.funding)}>{r?.funding != null ? rateText(r.funding) : "…"}</td>
              <td><button type="button" className="term-x" aria-label={`Take ${s.symbol} off the list`} onClick={(e) => { e.stopPropagation(); toggleWatch(list.name, s.symbol); }}>×</button></td>
            </tr>
          ))}</tbody>
        </table>
        {rows.length === 0 && <p className="muted term-note">Your list is empty. Type a coin above, or <button type="button" className="link" onClick={() => { for (const c of ["BTC", "ETH", "SOL", "XRP", "BNB"]) toggleWatch(list.name, c); }}>start with five large ones</button>.</p>}
      </div>
    </div>
  );
}

const RANKS = [
  { id: "UP", label: "Biggest gains" }, { id: "DOWN", label: "Biggest losses" }, { id: "VOL", label: "Most traded" },
  { id: "FUND", label: "Highest funding" }, { id: "LOWFUND", label: "Lowest funding" },
];
const MIN_VOLUME = [0, 10e6, 50e6, 250e6];

/** MOST: every perpetual, ranked. */
export function Movers({ i, page, meta, visible }: ScreenProps) {
  const words = page.arg.toUpperCase().split(/\s+/), rank = RANKS.find((r) => words.includes(r.id))?.id ?? "UP", sector = SECTORS.find((x) => words.includes(x.id))?.id ?? "";
  const order = useRef<{ key: string; at: number; list: string[] }>({ key: "", at: 0, list: [] });
  const [min, setMin] = useState(10e6);
  useFeed(visible ? allLive : null, `most${visible}`, 400);
  const all = allMarkets();
  const markets = marketsOf(meta).filter(({ s, r }) => (!sector || sectorOf(s) === sector) && r.volume >= min && (!rank.endsWith("FUND") || r.funding !== null));
  const key = (r: MarketRow) => rank === "UP" ? -r.change : rank === "DOWN" ? r.change : rank === "VOL" ? -r.volume : rank === "FUND" ? -r.funding! : r.funding!;
  // Numbers are live; places change every few seconds, so that a row can be read and clicked.
  const what = `${rank}:${sector}:${min}:${markets.length}`, now = Date.now();
  if (order.current.key !== what || now - order.current.at > 3000) order.current = { key: what, at: now, list: [...markets].sort((a, b) => key(a.r) - key(b.r)).slice(0, 60).map((x) => x.s.symbol) };
  const bySymbol = new Map(markets.map((m) => [m.s.symbol, m])), rows = order.current.list.map((x) => bySymbol.get(x)).filter((x): x is Market => !!x);
  const open = (r: string, x: string) => setPage(i, { arg: `${r} ${x}`.trim() });
  return (
    <div className="term-screen">
      <div className="term-tools">
        <div className="timeframes" role="group" aria-label="Ranking">
          {RANKS.map((r) => <button key={r.id} type="button" data-rank={r.id} aria-pressed={rank === r.id} onClick={() => open(r.id, sector)}>{r.label}</button>)}
        </div>
        <label>Sector <select value={sector} aria-label="Sector" onChange={(e) => open(rank, e.target.value)}><option value="">All</option>{SECTORS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label>Volume from
          <select value={min} aria-label="Smallest volume" onChange={(e) => setMin(Number(e.target.value))}>{MIN_VOLUME.map((v) => <option key={v} value={v}>{v ? compactUsd(v) : "Any"}</option>)}</select>
        </label>
        <LiveState live={!all.silent()} what="all markets" />
      </div>
      <div className="term-scroll">
        <table className="term-table">
          <thead><tr><th>#</th><th>Market</th><th>Last</th><th>24 h</th><th>Range</th><th>Volume</th><th>Funding</th></tr></thead>
          <tbody>{rows.map(({ s, r }, n) => (
            <tr key={s.symbol} data-market={s.symbol} className={page.symbol === s.symbol ? "on" : ""} onClick={() => pickSymbol(i, s.symbol)}>
              <td className="muted">{n + 1}</td><th scope="row" title={coinName(s)}>{s.symbol}</th>
              <td><Tick value={r.price}>{priceText(r.price, s)}</Tick></td><td className={side(r.change)}>{pct(r.change)}</td>
              <td><RangeBar r={r} price={r.price} /></td><td>{compactUsd(r.volume)}</td><td className={side(r.funding)}>{r.funding !== null ? rateText(r.funding) : "none"}</td>
            </tr>
          ))}</tbody>
        </table>
        {rows.length === 0 && <p className="muted term-note">{all.rows.size ? "No market fits. Lower the smallest volume or choose another sector." : "Loading the markets…"}</p>}
      </div>
    </div>
  );
}

/** The numbered menu under a description: click a line, or type its number on the command line. */
const DES_MENU = ["GP", "MDM", "QR", "FPC", "HEAT", "HP", "FUND", "OI", "N", "ALRT"];

/** DES: one market on one page. */
export function Description({ i, page, symbol, visible }: ScreenProps) {
  const binance = symbol?.binance_symbol ?? null;
  useFeed(visible ? allLive : null, `des${visible}`);
  usePrices(`terminal-des${i}`, binance ? [binance] : [], visible);
  const [quote, setQuote] = useState<Quote | null>(null);
  useEffect(() => {
    setQuote(null);
    if (!binance || !visible) return;
    let latest: Quote | null = null, timer: number | null = null;
    const off = bookTicker(binance, (q) => { latest = q; timer ??= window.setTimeout(() => { timer = null; setQuote(latest); }, 100); });
    return () => { off(); if (timer !== null) window.clearTimeout(timer); };
  }, [binance, visible]);
  const oi = useLoad(binance && visible ? () => openInterest(binance) : null, `oi:${binance}`, 10_000);
  useEffect(() => {
    setMenu(i, (n) => { const code = DES_MENU[n - 1]; if (code) runIn(i, { symbol: null, fn: FN(code), arg: "" }); return !!code; });
    return () => setMenu(i, null);
  }, [i]);
  if (!symbol || !binance) return <p className="muted term-note">This market has no live data.</p>;
  const r = allMarkets().rows.get(binance), q = priceBoard().quotes.get(binance);
  const price = q?.price ?? r?.price ?? null, change = q ? q.price / q.open24h - 1 : r?.change ?? null;
  const left = r?.nextFunding ? r.nextFunding - Date.now() : null;
  const size = (v: number) => v.toLocaleString("en-US", { maximumSignificantDigits: 5 });
  const facts: [string, React.ReactNode, string?][] = [
    ["Bid", quote ? <><Tick value={quote.bid} className="up">{priceText(quote.bid, symbol)}</Tick> <small>{size(quote.bidSize)}</small></> : "…", "Highest price someone offers to buy at, and the amount"],
    ["Ask", quote ? <><Tick value={quote.ask} className="down">{priceText(quote.ask, symbol)}</Tick> <small>{size(quote.askSize)}</small></> : "…", "Lowest price someone offers to sell at, and the amount"],
    ["Highest, 24 h", priceText(r?.high, symbol)], ["Lowest, 24 h", priceText(r?.low, symbol)],
    ["Traded, 24 h", r ? compactUsd(r.volume) : "…"], ["Trades, 24 h", r ? r.trades.toLocaleString("en-US") : "…"],
    ["Mark price", priceText(r?.mark, symbol), "The fair price the exchange uses for liquidations"], ["Index price", priceText(r?.index, symbol), "Average price on the spot markets"],
    ["Premium", r?.mark && r.index ? pct(r.mark / r.index - 1, 3) : "…", "Mark price against index price"],
    ["Next funding", r?.funding != null ? <span className={side(r.funding)}>{rateText(r.funding)}</span> : "none", "Above zero: longs pay shorts"],
    ["Paid in", left !== null && left > 0 ? countdown(left) : "…"],
    ["Open interest", oi.data !== null ? <>{compactUsd(oi.data * (r?.mark ?? price ?? 0))} <small>{size(oi.data)} {symbol.base_asset ?? symbol.symbol}</small></> : "…", "Value of all open contracts"],
    ["Price step", String(symbol.tick_size)], ["Size step", String(symbol.quantity_step)],
    ["Contract", "Perpetual future, no expiry"], ["Exchange", symbol.exchange],
  ];
  return (
    <div className="term-screen term-scroll des">
      <div className="des-head">
        <div><b className="des-name">{binance}</b><div className="tk-tags">{symbol.tags.slice(0, 4).map((t) => <i key={t}>{t}</i>)}</div></div>
        <div className="des-price"><Tick value={price} className="des-last">{priceText(price, symbol)}</Tick><b className={side(change)}>{pct(change)}</b></div>
      </div>
      {r && price !== null && <RangeBar r={r} price={price} />}
      <dl className="des-facts">{facts.map(([k, v, why]) => <div key={k} title={why}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {oi.error && <p className="muted term-note">Open interest: {oi.error}</p>}
      <ol className="term-menu" aria-label={`More about ${page.symbol}`}>
        {DES_MENU.map((code, n) => <li key={code}><button type="button" onClick={() => runIn(i, { symbol: null, fn: FN(code), arg: "" })}><b>{n + 1}</b> {FN(code).name} <kbd>{code}</kbd></button></li>)}
      </ol>
      <p className="term-note"><LiveState live={!priceBoard().silent()} what="prices from Binance" /></p>
    </div>
  );
}

const csvOf = (symbol: string, bars: readonly Bar[]): string =>
  ["time_utc,open,high,low,close,volume", ...bars.map((b) => [new Date(b.time * 1000).toISOString(), b.open, b.high, b.low, b.close, b.volume].join(","))].join("\r\n") + `\r\n# ${symbol}\r\n`;

/** HP: finished candles as a table. */
export function PriceHistory({ i, page, meta, zone, symbol }: ScreenProps) {
  const interval = timeframe(page.arg, meta.intervals) ?? "1d";
  const days = normalizeDays(meta, interval, meta.default_lookback_days[interval] ?? 20);
  const { data, error } = useLoad(symbol ? () => api.bars({ symbol: symbol.symbol, interval, source: symbol.default_source, days }) : null, `${symbol?.symbol}:${interval}`, 60_000);
  // The forming candle and provisional ones are left out: every row is final.
  const step = { "1m": 60, "5m": 300, "15m": 900, "30m": 1800, "1h": 3600, "2h": 7200, "4h": 14400, "1d": 86400 }[interval] ?? 60;
  const bars = useMemo(() => (data?.bars ?? []).filter((b) => !b.provisional && b.time + step <= Date.now() / 1000), [data, step]);
  const shown = bars.slice(-400);
  const save = () => {
    const url = URL.createObjectURL(new Blob([csvOf(page.symbol, shown)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${page.symbol}_${interval}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const volume = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return (
    <div className="term-screen">
      <div className="term-tools">
        <div className="timeframes" role="group" aria-label="Timeframe">{meta.intervals.map((x) => <button key={x} type="button" aria-pressed={x === interval} onClick={() => setPage(i, { arg: x.toUpperCase() })}>{x}</button>)}</div>
        <button type="button" className="btn ghost" id={`hp-csv-${i}`} disabled={!shown.length} onClick={save}>Save as CSV</button>
        <span className="muted">{data ? `${shown.length} finished candles` : error ? "" : "Loading…"}</span>
      </div>
      {(error || data?.freshness.status === "stale") && <div className="banner" role="alert">{error ?? data!.freshness.message}</div>}
      <div className="term-scroll">
        <table className="term-table">
          <thead><tr><th>Start</th><th>Open</th><th>High</th><th>Low</th><th>Close</th><th>Change</th><th>Volume ({symbol?.base_asset ?? "coins"})</th></tr></thead>
          <tbody>{shown.map((b, n) => {
            const before = shown[n - 1], change = before ? b.close / before.close - 1 : null;
            return (
              <tr key={b.time}>
                <td className="muted">{interval === "1d" ? new Date(b.time * 1000).toISOString().slice(0, 10) : formatFull(b.time, zone)}</td>
                {[b.open, b.high, b.low, b.close].map((v, k) => <td key={k}>{priceText(v, symbol)}</td>)}
                <td className={side(change)}>{change === null ? "" : pct(change)}</td><td>{volume(b.volume)}</td>
              </tr>
            );
          }).reverse()}</tbody>
        </table>
      </div>
    </div>
  );
}

/** FUND: what longs and shorts paid each other. */
export function Funding({ page, zone, symbol }: ScreenProps) {
  const binance = symbol?.binance_symbol ?? null;
  const { data, error } = useLoad(binance ? () => fundingHistory(binance) : null, `fund:${binance}`, 300_000);
  const points = useMemo(() => (data ?? []).map((p) => ({ time: p.time, value: p.rate * 100 })), [data]);
  const y = data ? yearly(data) : null;
  return (
    <div className="term-screen">
      {error && <div className="banner" role="alert">{error}</div>}
      {y && data && (
        <div className="term-tools term-sum">
          <span>Average payment <b className={side(y.average)}>{rateText(y.average)}</b></span>
          <span>Payments a day <b>{(y.perYear / 365).toFixed(0)}</b></span>
          <span title="Average of the payments shown, times the payments in a year. Not a forecast.">As a yearly rate <b className={side(y.yearly)}>{pct(y.yearly)}</b></span>
          <span className="muted">{y.average >= 0 ? "On average, longs paid shorts." : "On average, shorts paid longs."}</span>
        </div>
      )}
      <div className="term-scroll">
        {points.length > 1 && <SeriesChart id={`fund-chart-${page.symbol}`} title={`Funding of ${page.symbol}, percent per payment`} points={points} color={palette.accent} zone={zone} precision={4} />}
        <table className="term-table">
          <thead><tr><th>Paid at</th><th>Rate</th><th>Who paid</th><th>Mark price</th></tr></thead>
          <tbody>{[...(data ?? [])].reverse().slice(0, 100).map((p) => (
            <tr key={p.time}><td className="muted">{formatFull(p.time, zone)}</td><td className={side(p.rate)}>{rateText(p.rate)}</td><td>{p.rate > 0 ? "Longs" : p.rate < 0 ? "Shorts" : "Nobody"}</td><td>{p.mark ? priceText(p.mark, symbol) : ""}</td></tr>
          ))}</tbody>
        </table>
        {!data && !error && <p className="muted term-note">Loading…</p>}
      </div>
    </div>
  );
}

/** OI: open contracts over time, and the share of long accounts. */
export function OpenInterest({ i, page, zone, symbol }: ScreenProps) {
  const binance = symbol?.binance_symbol ?? null, period = timeframe(page.arg, OI_PERIODS) ?? "1h";
  const oi = useLoad(binance ? () => openInterestHistory(binance, period) : null, `oih:${binance}:${period}`, 120_000);
  const ls = useLoad(binance ? () => longShare(binance, period) : null, `ls:${binance}:${period}`, 120_000);
  const contracts = useMemo(() => (oi.data ?? []).map((p) => ({ time: p.time, value: p.usd / 1e6 })), [oi.data]);
  const long = useMemo(() => (ls.data ?? []).map((p) => ({ time: p.time, value: p.long * 100 })), [ls.data]);
  const first = oi.data?.[0], last = oi.data?.[oi.data.length - 1];
  return (
    <div className="term-screen">
      <div className="term-tools">
        <div className="timeframes" role="group" aria-label="Timeframe">{OI_PERIODS.filter((p) => !["30m", "2h", "6h", "12h"].includes(p)).map((p) => <button key={p} type="button" aria-pressed={p === period} onClick={() => setPage(i, { arg: p.toUpperCase() })}>{p}</button>)}</div>
        {first && last && <span>Now <b>{compactUsd(last.usd)}</b> <span className={side(last.contracts / first.contracts - 1)}>{pct(last.contracts / first.contracts - 1)}</span> <span className="muted">in contracts since {formatFull(first.time, zone)}</span></span>}
      </div>
      {(oi.error || ls.error) && <div className="banner" role="alert">{oi.error ?? ls.error}</div>}
      <div className="term-scroll">
        {contracts.length > 1 && <SeriesChart id={`oi-chart-${page.symbol}`} title="Open interest, millions of dollars" points={contracts} color={palette.accent} zone={zone} />}
        {long.length > 1 && <SeriesChart id={`ls-chart-${page.symbol}`} title="Accounts that are long, percent (accounts, not money)" points={long} color={palette.orange} zone={zone} />}
        {!oi.data && !oi.error && <p className="muted term-note">Loading…</p>}
        {oi.data?.length === 0 && <p className="muted term-note">Binance publishes no open-interest history for this market.</p>}
      </div>
    </div>
  );
}

/** QR: every trade as it happens. */
export function TradeList({ i, page, zone, symbol, visible }: ScreenProps) {
  const binance = symbol?.binance_symbol ?? null, tick = symbol?.tick_size ?? 0.01;
  const [feed, setFeed] = useState<LiveFeed | null>(null);
  useEffect(() => {
    if (!binance || !visible) { setFeed(null); return; }
    const f = liveFeed(binance, tick);
    setFeed(f);
    const off = f.subscribe(() => { /* useFeed redraws */ });
    void f.seedTrades();
    return off;
  }, [binance, tick, visible]);
  useFeed(feed ? (fn) => feed.subscribe(fn) : null, `qr${feed ? binance : ""}`, 100);
  const min = Math.max(0, Number(page.arg.replace(/[,_$]/g, "")) || 0), precision = pricePrecision(tick);
  const trades = feed?.trades ?? [], list: typeof trades[number][] = [];
  for (let k = trades.length - 1; k >= 0 && list.length < 150; k--) if (trades[k]!.p * trades[k]!.q >= min) list.push(trades[k]!);
  const last = trades[trades.length - 1], f = feed && last ? flow(trades, feed.now(), 60_000) : null;
  const total = f ? f.buy + f.sell : 0, live = feed?.status.state === "live";
  const box = useRef<HTMLDivElement>(null);
  return (
    <div className="term-screen">
      <div className="term-tools">
        <label>Trades from $<input value={page.arg} size={8} inputMode="numeric" placeholder="0" aria-label="Smallest trade in dollars" onChange={(e) => setPage(i, { arg: e.target.value.replace(/[^\d]/g, "").slice(0, 10) })} /></label>
        <LiveState live={live} what="trades from Binance" />
        {f && last && <span className="muted"><span className="up">{compactUsd(f.buy * last.p)} bought</span> · <span className="down">{compactUsd(f.sell * last.p)} sold</span> in the last minute</span>}
      </div>
      {total > 0 && <div className="flow-bar" title="Bought against sold in the last minute"><i style={{ width: `${(f!.buy / total) * 100}%` }} /></div>}
      <div className="term-scroll" ref={box}>
        <table className="term-table">
          <thead><tr><th>Time</th><th>Side</th><th>Price</th><th>Size</th><th>Value</th></tr></thead>
          <tbody>{list.map((t) => (
            <tr key={t.id} className={t.p * t.q >= 100_000 ? "big" : ""}><td className="muted">{formatClock(t.t / 1000, zone)}</td><td className={t.sell ? "down" : "up"}>{t.sell ? "Sold" : "Bought"}</td>
              <td className={t.sell ? "down" : "up"}>{t.p.toFixed(precision)}</td><td>{t.q}</td><td>{compactUsd(t.p * t.q)}</td></tr>
          ))}</tbody>
        </table>
        {list.length === 0 && <p className="muted term-note">{min ? "No trade of this size yet." : "Waiting for trades…"}</p>}
      </div>
    </div>
  );
}
