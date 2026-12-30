/** The terminal's charts, news, calendar, alarms and help (D-123). */
import type { Meta } from "../api";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { LearnLink } from "../academy/LearnLink";
import { countdown, ECONOMY, KIND_LABELS, officialEvents, visible as matching } from "../calendar/events";
import { calendarFeed } from "../calendar/live";
import { cleanCell, defaultCell, type CellSettings, type ChartType } from "../chart/layouts";
import { useAlarms } from "../components/AlarmCenter";
import { ChartPanel } from "../components/ChartPanel";
import { normalizeDays, sourceFor } from "../components/DataSelector";
import { noResult, resultOf } from "../economy/figures";
import { useResults } from "../economy/useResults";
import { formatFull } from "../format";
import { IdPrefix } from "../ids";
import { addAlarm, alarmLevel, clearFired, removeAlarm } from "../live/alarms";
import { priceBoard } from "../live/prices";
import { foldStories } from "../news/classify";
import { newsFeed } from "../news/feed";
import { emptyQuery, matchesNews, parseNews, searches, subscribeSearches, toggleSearch } from "../news/search";
import { isMuted, newsFilter, rankNews, setNewsFilter, subscribeNewsFilter } from "../news/rank";
import { MutedWords } from "../components/MutedWords";
import { newsNames } from "../news/names";
import { coinName } from "../tickers";
import { WindowTools } from "../components/WindowTools";
import { timeframe } from "./command";
import { FN, FN_GROUPS, FUNCTIONS, type Fn } from "./functions";
import { LiveState, priceText, useFeed, usePrices, useTerminal, type ScreenProps } from "./parts";
import { loadSymbol, patchTerminal, pickSymbol, runIn, setChart, setMenu, setPage, terminal, type Page } from "./store";

const TYPE_OF: Record<string, ChartType> = { GP: "candles", FPC: "footprint", HEAT: "liveheat", MDM: "livescreen" };
const CODE_OF: Record<ChartType, string> = { candles: "GP", footprint: "FPC", liveheat: "HEAT", livescreen: "MDM", tape: "GP" };

/** The settings of a chart window: what was saved for it, with the window's market, function and timeframe. */
export function chartSettings(page: Page & { chart?: unknown }, meta: Meta): CellSettings {
  const at = (interval: string, source: string) => ({ symbol: page.symbol, interval, source: sourceFor(meta, page.symbol, source),
    days: normalizeDays(meta, interval, meta.default_lookback_days[interval] ?? 20) });
  const c = cleanCell(page.chart, defaultCell(at("5m", meta.default_source)));
  const interval = timeframe(page.arg, meta.intervals) ?? c.selection.interval;
  const days = c.selection.interval === interval ? c.selection.days : meta.default_lookback_days[interval] ?? 20;
  // The trade list of a chart is a view of the price chart window.
  const type = page.fn === "GP" && c.chartType === "tape" ? "tape" : TYPE_OF[page.fn] ?? "candles";
  return { ...c, chartType: type, selection: { ...at(interval, c.selection.source), days: normalizeDays(meta, interval, days) } };
}

/** Saves a chart window's settings; a changed market, view or timeframe changes the window with them. */
export function changeChart(i: number, meta: Meta, patch: Partial<CellSettings>): void {
  const page = terminal().panels[i]!, before = chartSettings(page, meta), next = { ...before, ...patch }, s = next.selection;
  setChart(i, next);
  if (s.symbol !== page.symbol) loadSymbol(i, s.symbol);
  const fn = next.chartType !== before.chartType ? CODE_OF[next.chartType] : page.fn;
  const arg = s.interval !== before.selection.interval ? s.interval.toUpperCase() : page.arg;
  if (fn !== page.fn || arg !== page.arg) setPage(i, { fn, arg });
}

/** GP, FPC, HEAT, MDM: the charts, with everything they can do. */
export function ChartScreen({ i, page, meta, zone, visible, host }: ScreenProps) {
  const { panels, full, active } = useTerminal();
  const saved = panels[i]!.chart;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const settings = useMemo(() => chartSettings({ ...page, chart: saved }, meta), [saved, page.fn, page.arg, page.symbol, meta]);
  return (
    <IdPrefix.Provider value={host?.prefix ?? `t${i + 1}-`}>
      <ChartPanel active={!!host?.active} onActivate={() => { /* the window does it */ }} meta={meta} zone={zone} visible={visible} index={i} settings={settings}
        onSettings={(patch) => changeChart(i, meta, patch)} onLookAll={host?.onLookAll} demo={host?.demo ?? null} execution={host?.execution} onDemo={host?.onDemo}
        multi={false} maximized={false} tool={host?.tool ?? "none"} onToolDone={host?.onToolDone ?? (() => {})} onMaximize={() => patchTerminal({ full: !(full && active === i), active: i })} />
    </IdPrefix.Provider>
  );
}

const ago = (ms: number) => (ms < 3_600_000 ? `${Math.max(0, Math.floor(ms / 60_000))} min` : ms < 86_400_000 ? `${Math.floor(ms / 3_600_000)} h` : `${Math.floor(ms / 86_400_000)} d`);

/** N and TOP: headlines, newest first. */
export function Headlines({ i, page, zone, visible, symbol }: ScreenProps) {
  const feed = newsFeed(), top = page.fn === "TOP", query = parseNews(page.arg), searching = !top && !emptyQuery(query), saved = useSyncExternalStore(subscribeSearches, searches);
  useFeed(visible ? (fn) => feed.subscribe(fn) : null, `news${visible}`, 300);
  const coin = symbol?.base_asset ?? page.symbol, names = symbol ? newsNames(symbol) : [coin];
  const filter = useSyncExternalStore(subscribeNewsFilter, newsFilter);
  const found = feed.items.filter((n) => !isMuted(n, filter.muted) && (top ? n.level === 2 : searching ? matchesNews(query, n)
    : n.level >= 1 && n.affects.some((a) => a === "market" || names.includes(a))));
  // This market first, then the big news (brief item 39). A search and the major headlines stay in order of time.
  const list = top || searching ? found : rankNews(found, names, Date.now(), filter.newest);
  const stories = foldStories(list.slice(0, 250)).slice(0, 100), oldest = feed.items[feed.items.length - 1]?.time;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <LiveState live={feed.live()} what="headlines from the newsrooms" />
      </>}>
        <button type="button" className="btn ghost" data-do="major" aria-pressed={top} title="Only breaking news and things that happened (the same as typing TOP)" onClick={() => runIn(i, { symbol: null, fn: FN(top ? "N" : "TOP"), arg: "" })}>Major only</button>
        {!top && <label>Order <select data-do="order" value={filter.newest ? "newest" : "market"} onChange={(e) => setNewsFilter({ newest: e.target.value === "newest" })}><option value="market">This market first</option><option value="newest">Newest first</option></select></label>}
        {!top && <label>Search <input value={page.arg} size={22} placeholder={'etf OR "rate cut" -japan'} title={'Words, "a phrase", OR, -without, from:reuters, from:official'} aria-label="Search the headlines" onChange={(e) => setPage(i, { arg: e.target.value.slice(0, 80) })} /></label>}
        <MutedWords id={`muted-${i}`} />
        {!top && <button type="button" className="btn ghost" data-do="official" aria-pressed={query.from.includes("official")} title="Only what central banks and authorities say themselves" onClick={() => setPage(i, { arg: query.from.includes("official") ? "" : "from:official" })}>Official</button>}
        {searching && <button type="button" className="btn ghost" data-do="alert" aria-pressed={saved.includes(page.arg.trim())} title="Keep this search, and show a notice when a new headline fits" onClick={() => toggleSearch(page.arg)}>{saved.includes(page.arg.trim()) ? "Alert is on" : "Alert me"}</button>}
        {!top && saved.filter((x) => x !== page.arg.trim()).map((x) => <span key={x} className="chip"><button type="button" className="link" onClick={() => setPage(i, { arg: x })}>{x}</button><button type="button" className="term-x" aria-label={`Forget the search ${x}`} onClick={() => toggleSearch(x)}>×</button></span>)}
      </WindowTools>
      <div className="term-scroll term-news">
        {stories.map(({ item: n, also }) => (
          <article key={n.id} className={n.level === 2 ? "major" : ""}>
            <time title={formatFull(n.time / 1000, zone)}>{ago(Date.now() - n.time)}</time>
            <a href={n.url} target="_blank" rel="noopener noreferrer">{n.title}</a>
            <span className="muted">{n.source}{also.length > 0 && `, also ${also.join(", ")}`}{n.affects.length > 0 && ` · ${n.affects.map((a) => (a === "market" ? "whole market" : a)).join(", ")}`}</span>
          </article>
        ))}
        {list.length === 0 && <p className="muted term-note">{!feed.checked ? "Loading…" : top ? "No major headline among the latest." : searching ? `No loaded headline fits "${page.arg}".` : `Nothing about ${coin} or the whole market among the latest headlines.`}</p>}
        {feed.checked > 0 && <p className="term-note news-back"><button type="button" className="btn ghost" data-do="older" disabled={feed.digging || feed.dugOut} onClick={() => void feed.digOlder()}>{feed.digging ? "Loading…" : "Look further back"}</button>
          {oldest && <span className="muted"> {feed.items.length.toLocaleString("en-US")} headlines loaded, the oldest from {formatFull(oldest / 1000, zone)}.</span>}</p>}
        <p className="muted term-note">Headlines belong to the newsrooms and can be wrong. Not trading advice. The News window has every headline and the alerts.</p>
      </div>
    </div>
  );
}

/** ECO: what is coming up, and what came out. */
export function EconomicCalendar({ i, page, zone, visible }: ScreenProps) {
  const past = /^RESULTS?$/i.test(page.arg.trim()), { known, errors } = useResults(visible && past);
  const feed = calendarFeed(), official = useMemo(officialEvents, []);
  const [importance, setImportance] = useState<1 | 2 | 3>(2);
  useFeed(visible ? (fn) => feed.subscribe(fn) : null, `eco${visible}`, 1000);
  const now = Date.now();
  const list = matching([...official, ...feed.events()], now, { minImportance: importance, kinds: null, coin: "", days: 45, past: 45 }).filter((e) => (past ? e.t <= now && ECONOMY.has(e.kind) : e.t > now)).slice(0, 80);
  if (past) list.reverse();
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <span className="muted">{past ? "Last" : "Next"} 45 days</span>
      </>}>
        <label>Importance <select value={importance} onChange={(e) => setImportance(Number(e.target.value) as 1 | 2 | 3)}><option value={3}>Only the biggest</option><option value={2}>Big and medium</option><option value={1}>All</option></select></label>
        <div className="timeframes" role="group" aria-label="Which events">{[["", "Coming up"], ["RESULTS", "Results"]].map(([arg, label]) => <button key={label} type="button" aria-pressed={past === !!arg} onClick={() => setPage(i, { arg: arg! })}>{label}</button>)}</div>
      </WindowTools>
      {past && errors.length > 0 && <div className="banner" role="alert">{errors.join(" ")}</div>}
      <div className="term-scroll">
        <table className="term-table">
          <thead><tr><th>{past ? "Ago" : "In"}</th><th>When</th><th className="wide">Event</th>{past ? <th className="wide">Result</th> : <><th>Kind</th><th>Concerns</th></>}</tr></thead>
          <tbody>{list.map((e) => (
            <tr key={e.id} className={e.importance === 3 ? "big" : ""} title={`${e.why} Source: ${e.source}.`}>
              <td className="mono">{countdown(e.t - now)}</td><td className="muted">{formatFull(e.t / 1000, zone)}{e.tentative ? " (may change)" : ""}</td><td className="wide">{e.title}</td>
              {past ? <td className="wide">{resultOf(e, known, now) ?? <span className="muted">{noResult(e.id)}</span>}</td>
                : <><td className="muted">{KIND_LABELS[e.kind]}</td><td className="muted">{e.coins === "market" ? "Whole market" : e.coins.slice(0, 3).join(", ")}</td></>}
            </tr>
          ))}</tbody>
        </table>
        {past && <p className="muted term-note">Figures from the US Bureau of Labor Statistics (history: ECST), key rates from the BIS, where they arrive some days later. What experts expected is not included.</p>}
      </div>
    </div>
  );
}

/** ALRT: all price alarms, and a new one for the loaded market. */
export function Alarms({ i, page, meta, zone, symbol, visible }: ScreenProps) {
  const { alarms } = useAlarms(), binance = symbol?.binance_symbol ?? null;
  usePrices(`terminal-alrt${i}`, binance ? [binance] : [], visible);
  const [price, setPrice] = useState(page.arg), [done, setDone] = useState<string | null>(null);
  useEffect(() => { setPrice(page.arg); setDone(null); }, [page.arg, page.symbol]);
  const now = binance ? priceBoard().quotes.get(binance)?.price ?? null : null, level = alarmLevel(price, now, symbol?.tick_size ?? 0.01);
  const info = (s: string) => meta.symbols.find((x) => x.symbol === s);
  return (
    <div className="term-screen">
      <form className="term-tools" onSubmit={(e) => {
        e.preventDefault();
        if (!(level > 0) || now === null) return;
        addAlarm(page.symbol, level, now);
        setDone(`Alarm set: ${page.symbol} at ${priceText(level, symbol)}.`);
        setPrice("");
      }}>
        <label>{page.symbol} reaches <input id={`alrt-price-${i}`} value={price} size={10} inputMode="decimal" placeholder="price or +5%" onChange={(e) => setPrice(e.target.value)} /></label>
        <button type="submit" className="btn ghost" id={`alrt-set-${i}`} disabled={!(level > 0) || now === null}>Set alarm</button>
        <span className="muted" role="status">{done ?? (now === null ? "Waiting for the live price…" : `Now ${priceText(now, symbol)}${price.includes("%") && level > 0 ? `, alarm at ${priceText(level, symbol)}` : ""}`)}</span>
      </form>
      <div className="term-scroll">
        <table className="term-table">
          <thead><tr><th>Market</th><th>Level</th><th>State</th><th /></tr></thead>
          <tbody>{alarms.map((a) => (
            <tr key={a.id} onClick={() => pickSymbol(i, a.symbol)}><th scope="row">{a.symbol}</th><td>{a.above ? "rises to" : "falls to"} {priceText(a.price, info(a.symbol))}</td>
              <td className={a.fired ? "up" : "muted"}>{a.fired ? `reached ${formatFull(a.fired / 1000, zone)}` : "waiting"}</td>
              <td><button type="button" className="term-x" aria-label="Remove this alarm" onClick={(e) => { e.stopPropagation(); removeAlarm(a.id); }}>×</button></td></tr>
          ))}</tbody>
        </table>
        {alarms.length === 0 && (
          <div className="term-empty" id={`alrt-empty-${i}`}>
            <p>No alarms yet. An alarm makes a sound and shows a notice when the price reaches the level you choose. Type a price above, or start with one near today's:</p>
            {[["+1%", "When it rises 1 %"], ["-1%", "When it falls 1 %"]].map(([typed, label]) => <button key={typed} type="button" className="btn" data-quick={typed} disabled={now === null}
              onClick={() => { if (now === null) return; const level = alarmLevel(typed!, now, symbol?.tick_size ?? 0.01); addAlarm(page.symbol, level, now); setDone(`Alarm set: ${page.symbol} at ${priceText(level, symbol)}.`); }}>{label}</button>)}
          </div>
        )}
        {alarms.some((a) => a.fired) && <button type="button" className="btn ghost" onClick={clearFired}>Remove reached alarms</button>}
        <p className="muted term-note">Alarms sound only while this page is open. Not a trading signal.</p>
      </div>
    </div>
  );
}

/** HELP: every function, or the page of one. */
export function Help({ i, page, onRun }: ScreenProps & { onRun: (command: string) => void }) {
  const one = page.arg ? FN(page.arg.toUpperCase()) : undefined;
  const numbered = useMemo(() => FN_GROUPS.flatMap((g) => FUNCTIONS.filter((f) => f.group === g)), []);
  useEffect(() => {
    if (one) return;
    setMenu(i, (n) => { const f = numbered[n - 1]; if (f) onRun(f.code); return !!f; });
    return () => setMenu(i, null);
  }, [i, one, numbered, onRun]);
  if (one) return <OneFunction f={one} symbol={page.symbol} onRun={onRun} onList={() => setPage(i, { arg: "" })} />;
  return (
    <div className="term-screen term-scroll term-help">
      <p>Type a market and a function, then press Enter: <code>BTC GP</code>. Or type only one of them. <LearnLink lesson="terminal-commands" /></p>
      <div className="help-groups">
        {FN_GROUPS.map((g) => (
          <section key={g}><h4>{g}</h4>
            <ol className="term-menu">{numbered.map((f, n) => f.group === g && (
              <li key={f.code}><button type="button" data-fn={f.code} title={f.about} onClick={() => onRun(f.code)}><b>{n + 1}</b> {f.name} <kbd>{f.code}</kbd></button></li>
            ))}</ol>
          </section>
        ))}
      </div>
      <h4>Keys</h4>
      <table className="term-table keys"><tbody>
        {[["Any letter", "Starts typing on the command line (on the desktop)"], ["Ctrl+K", "Goes to the command line from any tab"], ["Enter", "Opens the command in a new window"], ["Shift+Enter", "Runs it in the window in front"], ["↑ ↓", "Moves through the suggestions, or through earlier commands"],
          ["Esc", "Clears the command line"], ["Alt+1 to Alt+9", "Chooses a window"], ["Backspace", "Goes back one page in the active panel"], ["F1", "Explains the active panel"]].map(([k, v]) => <tr key={k}><th scope="row"><kbd>{k}</kbd></th><td className="wide">{v}</td></tr>)}
      </tbody></table>
    </div>
  );
}

function OneFunction({ f, symbol, onRun, onList }: { f: Fn; symbol: string; onRun: (c: string) => void; onList: () => void }) {
  const example = `${f.market ? `${symbol} ` : ""}${f.code}`;
  return (
    <div className="term-screen term-scroll term-help">
      <h3><kbd>{f.code}</kbd> {f.name}</h3>
      <p>{f.about}</p>
      {f.how.length > 0 && <ul>{f.how.map((h) => <li key={h}>{h}</li>)}</ul>}
      <dl className="des-facts">
        <div><dt>Type</dt><dd><code>{example}</code></dd></div>
        {f.arg && <div><dt>Can be followed by</dt><dd>{f.arg}</dd></div>}
        {f.also.length > 0 && <div><dt>Also works</dt><dd>{f.also.join(", ")}</dd></div>}
        {f.tab && <div><dt>Opens</dt><dd>its own tab</dd></div>}
      </dl>
      <p className="term-tools">
        <button type="button" className="primary" onClick={() => onRun(example)}>Open {example}</button>
        <button type="button" className="btn ghost" onClick={onList}>All functions</button>
        {f.lesson && <span>Lesson <LearnLink lesson={f.lesson} /></span>}
      </p>
    </div>
  );
}

/** The long name in a panel's title. */
export const marketName = (p: ScreenProps): string => (p.symbol ? coinName(p.symbol) : p.page.symbol);
