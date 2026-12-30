/** NITE and GAPS (D-145): what stocks, metals and currencies do while their exchange is closed, and what usually followed. */
import { useEffect, useMemo, useRef, useState } from "react";

import { classOf, isCoin } from "../assets";
import { countdown, rateText } from "../calendar/events";
import { compactUsd } from "../chart/liveHeatmap";
import { LinesChart } from "../components/LinesChart";
import { XYChart } from "../components/XYChart";
import { formatFull } from "../format";
import { homeNow, homeOf, hoursFor, STATE_TEXT } from "../homeHours";
import { allMarkets } from "../live/allMarkets";
import { dailyStore, moment, momentStore } from "../live/dailyStore";
import { candles, dividends, dividendsFrom } from "../live/oneMarket";
import { coinName } from "../tickers";
import { COMPARE_COLORS, palette } from "../theme";
import { WindowTools } from "../components/WindowTools";
import type { Candle } from "./compare";
import { allLive, marketsOf } from "./MonitorScreens";
import { nightsOf, nightStats, parts, sessionsBetween } from "./nights";
import { LiveState, pct, priceText, side, Tick, useFeed, useLoad, type ScreenProps } from "./parts";
import { pickSymbol, setPage } from "./store";
import { usualDay } from "./strength";

/** Home markets as they are typed, and their names. */
const PLACES = [["US", "us_stocks", "US stocks and funds"], ["KR", "kr_stocks", "Korea"], ["HK", "hk_stocks", "Hong Kong"], ["TW", "tw_stocks", "Taiwan"], ["CN", "cn_stocks", "China"], ["RAW", "metals_energy", "Metals and energy"], ["FX", "currencies", "Currencies"]] as const;
const MOST = 60;

/** NITE: every contract against the price at which its exchange closed. */
export function Nights({ i, page, meta, zone, visible }: ScreenProps) {
  const words = page.arg.toUpperCase().split(/\s+/), place = PLACES.find((p) => words.includes(p[0])) ?? PLACES[0], store = momentStore(), days = dailyStore();
  const [by, setBy] = useState<"size" | "since" | "volume">("since"), [down, setDown] = useState(true);
  useFeed(visible ? allLive : null, `nite${visible}`, 500);
  useFeed(visible ? (fn) => store.subscribe(fn) : null, `nite-at${visible}`, 400);
  useFeed(visible ? (fn) => days.subscribe(fn) : null, `nite-days${visible}`, 700);
  const all = marketsOf(meta).filter(({ s }) => s.home_market === place[1]).sort((a, b) => b.r.volume - a.r.volume).slice(0, MOST), home = homeOf(all[0]?.s) ?? null;
  const now = Date.now(), h = home ? homeNow(home, now) : null, trading = h?.state === "open" || h?.state === "break", base = h?.last.close ?? 0, opened = trading ? h!.session!.open : null;
  const names = all.map((m) => m.s.binance_symbol!), key = visible && base ? [...names].sort().join() : "", wish = useRef("");
  useEffect(() => {
    const mark = `${key}:${base}:${opened}`;
    if (mark === wish.current) return;
    wish.current = mark;
    const list = key ? names : [];
    momentStore().want(`nite${i}`, list.flatMap((b) => [moment(b, base), ...(opened ? [moment(b, opened)] : [])]));
    dailyStore().want(`nite${i}`, list);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, base, opened, i]);
  useEffect(() => () => { momentStore().want(`nite${i}`, []); dailyStore().want(`nite${i}`, []); }, [i]);
  const rows = all.map(({ s, r }) => {
    const b = s.binance_symbol!, before = store.get(moment(b, base)), first = opened ? store.get(moment(b, opened)) : null, d = days.get(b), usual = d ? usualDay(d) : null;
    const since = before ? r.price / before - 1 : null;
    return { s, r, before, since, usual, size: since !== null && usual ? Math.log(1 + since) / usual : null, gap: before && first ? first / before - 1 : null, after: first ? r.price / first - 1 : null };
  });
  const value = (x: (typeof rows)[number]) => (by === "volume" ? x.r.volume : by === "size" ? x.size : x.since);
  const order = useRef<{ key: string; at: number; list: string[] }>({ key: "", at: 0, list: [] }), what = `${place[0]}:${by}:${down}:${rows.filter((x) => value(x) !== null).length}`;
  if (order.current.key !== what || now - order.current.at > 5000) order.current = { key: what, at: now, list: [...rows].sort((a, b) => { const x = value(a), y = value(b); return x === null ? 1 : y === null ? -1 : down ? y - x : x - y; }).map((x) => x.s.symbol) };
  const found = new Map(rows.map((x) => [x.s.symbol, x])), listed = order.current.list.flatMap((x) => found.get(x) ?? []), known = rows.filter((x) => x.since !== null), up = known.filter((x) => x.since! > 0).length;
  const head = (id: typeof by, label: string, title: string) => <th title={title} aria-sort={by === id ? (down ? "descending" : "ascending") : undefined}><button type="button" className="th-sort" data-sort={id} onClick={() => { if (by === id) setDown(!down); else { setBy(id); setDown(true); } }}>{label}{by === id ? (down ? " ▾" : " ▴") : ""}</button></th>;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={!allMarkets().silent()} what="all markets" />
      </>}>
        <div className="timeframes" role="group" aria-label="Which exchange">{PLACES.filter((p) => meta.symbols.some((s) => s.home_market === p[1])).map((p) => <button key={p[0]} type="button" data-place={p[0]} aria-pressed={p === place} onClick={() => setPage(i, { arg: p[0] })}>{p[2]}</button>)}</div>
      </WindowTools>
      {h && home && <p className="term-note nite-state" data-home={h.state}><b className={h.state === "open" ? "up" : ""}>{STATE_TEXT[h.state]}</b> at {home.label}. {trading ? <>Closes in <b className="mono">{countdown(h.session!.close - now)}</b>.</> : <>Opens in <b className="mono">{countdown(h.next.open - now)}</b> ({formatFull(h.next.open / 1000, zone)}).</>}
        {" "}Compared with the last close on {formatFull(base / 1000, zone)}.{known.length > 5 && <> {up} of {known.length} are higher.</>}</p>}
      <div className="term-scroll">
        <table id={`nite-table-${i}`} className="term-table">
          <thead><tr><th>Market</th><th className="wide name-col">Name</th><th>At the close</th><th>Now</th>{head("since", "Since the close", "Price now against the price of the same contract when its exchange closed last")}
            {trading && <th title="From the last close to the opening of today">Opening gap</th>}{trading && <th title="Since the opening of today">Since the opening</th>}
            {head("size", "In usual days", "The move since the close, measured in usual daily moves of this market: 1 is an ordinary day")}{head("volume", "Volume, 24 h", "Traded in the last 24 hours, in dollars. With little trading a price means little")}<th title="Next payment: above zero, longs pay shorts">Funding</th></tr></thead>
          <tbody>{listed.map(({ s, r, before, since, size, gap, after }) => (
            <tr key={s.symbol} data-market={s.symbol} className={page.symbol === s.symbol ? "on" : ""} onClick={() => pickSymbol(i, s.symbol)}>
              <th scope="row" title={coinName(s)}>{s.symbol}</th><td className="wide name-col muted">{coinName(s)}</td><td>{before ? priceText(before, s) : "…"}</td><td><Tick value={r.price}>{priceText(r.price, s)}</Tick></td>
              <td className={side(since)} data-v={since === null ? "" : `${(since * 100).toFixed(4)}%`}>{since === null ? "…" : pct(since)}</td>
              {trading && <td className={side(gap)}>{gap === null ? "…" : pct(gap)}</td>}{trading && <td className={side(after)}>{after === null ? "…" : pct(after)}</td>}
              <td data-v={size ?? ""}>{size === null ? "–" : <span className={`size-bar ${size >= 0 ? "up" : "down"}`} title={`${Math.abs(size).toFixed(2)} usual days`}><i style={{ width: `${Math.min(100, Math.abs(size) / 3 * 100)}%` }} /><b>{size >= 0 ? "+" : "−"}{Math.abs(size).toFixed(1)}</b></span>}</td>
              <td data-v={r.volume}>{compactUsd(r.volume)}</td><td className={side(r.funding)}>{r.funding !== null ? rateText(r.funding) : "none"}</td>
            </tr>
          ))}</tbody>
        </table>
        {!rows.length && <p className="muted term-note">Loading the markets…</p>}
        <p className="muted term-note">The {MOST} busiest contracts of this exchange. While it is closed, nobody can compare them with the real market: the index follows the contract's own order book, and the first price after the opening can be far away. GAPS shows for one market what followed in the past. Not trading advice.</p>
      </div>
    </div>
  );
}

const PAGE = 1500, STEP = 1800, YEAR = 365 * 86_400_000;
/** Half-hour candles of up to a year, from the first day of the contract on. */
async function halfHours(binance: string, from: number): Promise<Candle[]> {
  const starts: number[] = [];
  for (let t = from; t < Date.now(); t += PAGE * STEP * 1000) starts.push(t);
  const got: Candle[] = [];
  // Three at a time: a year is twelve requests.
  for (let k = 0; k < starts.length; k += 3) for (const part of await Promise.all(starts.slice(k, k + 3).map((t) => candles(binance, "30m", PAGE, t)))) got.push(...part);
  return got.filter((c, k) => !k || c.time > got[k - 1]!.time);
}

/** GAPS: one market, night by night. */
export function Gaps({ i, page, symbol, zone, visible }: ScreenProps) {
  const home = hoursFor(symbol), binance = symbol?.binance_symbol ?? null, only = /WEEKENDS?/i.test(page.arg) ? "long" : /NIGHTS?/i.test(page.arg) ? "short" : "all";
  const from = Math.max(Date.now() - YEAR, symbol?.listed ? Date.parse(symbol.listed) : 0);
  const { data, error } = useLoad(binance && visible ? () => halfHours(binance, Math.floor(from / 86_400_000) * 86_400_000) : null, `gaps:${binance}`, 1_800_000);
  const paid = useLoad(binance && symbol && visible && classOf(symbol) === "STOCKS" ? () => dividends(binance, dividendsFrom(symbol?.listed)) : null, `div:${binance}`, 3_600_000).data;
  const nights = useMemo(() => (data && home ? nightsOf(data, sessionsBetween(home, data[0]?.time ? data[0].time * 1000 : 0, Date.now()), paid ?? []) : []), [data, home, paid]);
  const has = nights.some((n) => n.long) && nights.some((n) => !n.long), shown = useMemo(() => nights.filter((n) => only === "all" || !has || n.long === (only === "long")), [nights, only, has]);
  const stats = useMemo(() => nightStats(shown), [shown]), lines = useMemo(() => parts(shown), [shown]);
  if (!symbol || !binance || !home) return <p className="muted term-note">This market has no opening hours to compare with.</p>;
  const round = home.day_start !== null, words = round ? { night: "weekend", session: "day after it" } : { night: "night", session: "session" }, p = (v: number, d = 2) => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(d)}%`;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <span className="muted">{isCoin(symbol) ? "Hours of the New York stock exchanges" : `Hours of ${home.label}`}{stats ? `, ${stats.count} ${words.night}s since ${shown[0]!.day}` : ""}</span>
      </>}>
        {has && <div className="timeframes" role="group" aria-label="Which nights">{[["", "All", "all"], ["NIGHTS", "Single nights", "short"], ["WEEKENDS", "Weekends and holidays", "long"]].map(([arg, name, id]) => <button key={id} type="button" data-nights={id} aria-pressed={only === id} onClick={() => setPage(i, { arg: arg! })}>{name}</button>)}</div>}
      </WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll gaps">
        {!data && !error && <p className="muted term-note">Loading half-hour candles of up to a year…</p>}
        {data && !stats && <p className="muted term-note">Too young: fewer than ten {words.night}s so far.</p>}
        {stats && (
          <>
            <LinesChart id={`gaps-parts-${i}`} title={`Held only during ${words.night}s, only during the ${words.session}s, or all the time (percent, without costs)`} zone={zone} precision={1} level={0} dates
              lines={[{ name: `${words.night[0]!.toUpperCase()}${words.night.slice(1)}s only`, color: COMPARE_COLORS[1]!, points: lines.night }, { name: round ? "Days after them" : "Sessions only", color: COMPARE_COLORS[0]!, points: lines.session }, { name: "Both", color: palette.muted, points: lines.both }]} />
            <h4>After a {words.night} that …, the {words.session} did</h4>
            <table className="term-table gaps-table">
              <thead><tr><th>The {words.night}</th><th>How often</th><th title="Average move from the opening to the close after it">Average after it</th><th title="With so few cases the average can be off by this much through chance alone (95 %)">Chance</th><th>Rose after it</th></tr></thead>
              <tbody>{stats.buckets.map((b) => { const clear = b.count > 1 && Math.abs(b.average) > b.range; return (
                <tr key={b.name}><th scope="row">{b.name}</th><td>{b.count}</td><td className={clear ? side(b.average) : ""} data-v={b.average}>{b.count ? p(b.average) : "–"}</td><td className="muted">{b.count > 1 ? `±${(b.range * 100).toFixed(2)}%` : "–"}</td><td>{b.count ? `${Math.round(b.rose * 100)}%` : "–"}</td></tr>); })}</tbody>
            </table>
            <p className="term-note" data-link={stats.link ?? ""}>{stats.link === null ? "" : Math.abs(stats.link) > stats.chance
              ? <>Link between a {words.night} and the {words.session}: <b>{stats.link.toFixed(2)}</b>. {stats.link > 0 ? "The way of the night was more often continued" : "The night's move was more often taken back"} than chance explains ({stats.chance.toFixed(2)}). It is one of many markets: among twenty, one looks like this by luck.</>
              : <>Link between a {words.night} and the {words.session}: <b>{stats.link.toFixed(2)}</b>. Chance alone reaches {stats.chance.toFixed(2)}, so there is no sign that one says anything about the other.</>}</p>
            <XYChart id={`gaps-dots-${i}`} title={`Every ${words.night} (from left to right) and the ${words.session} after it (up and down), in percent`} zero xText={(v) => `${v.toFixed(1)}%`} yText={(v) => `${v.toFixed(1)}%`} marks={[{ x: 0, name: "" }]}
              lines={[{ name: "Single nights", color: COMPARE_COLORS[1]!, dots: true, points: shown.filter((n) => !n.long).map((n) => ({ x: n.night * 100, y: n.session * 100, name: n.day })) }, { name: "Weekends and holidays", color: COMPARE_COLORS[2]!, dots: true, points: shown.filter((n) => n.long).map((n) => ({ x: n.night * 100, y: n.session * 100, name: n.day })) }].filter((l) => l.points.length)} />
            <dl className="des-facts">{[["Usual move while closed", `±${(stats.night * 100).toFixed(2)}%`], [`Usual move of a ${round ? "day" : "session"}`, `±${(stats.session * 100).toFixed(2)}%`],
              ["Largest while closed", (() => { const n = shown.reduce((a, x) => (Math.abs(x.night) > Math.abs(a.night) ? x : a)); return `${p(n.night)} on ${n.day}`; })()]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </>
        )}
        <p className="muted term-note">Prices of the contract itself, in half-hour candles. {classOf(symbol) === "STOCKS" && Date.parse(symbol.listed ?? "2030") < Date.UTC(2026, 4, 16) && "Until 16 May 2026 the exchange held the index of stocks still while the stock exchange was closed; since then it follows the contract's own order book. Older nights are therefore not quite comparable. "}Dividends are added to the night in which they were paid{paid?.length ? ` (${paid.length} so far)` : ""}; fees and funding are not counted. Colour only where the average is larger than chance. Not trading advice.</p>
      </div>
    </div>
  );
}
