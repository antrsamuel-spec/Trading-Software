import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { LearnLink } from "../academy/LearnLink";
import { formatFull, type Zone } from "../format";
import type { NewsItem } from "../news/classify";
import { foldStories } from "../news/classify";
import { countByCountry, countryName, mentions } from "../news/countries";
import { newsFeed, OFFICIAL, SOURCES } from "../news/feed";
import { moveWatch, WATCHED, type Move } from "../news/moves";
import { searchFor } from "../news/search";
import { isMuted, newsFilter, subscribeNewsFilter } from "../news/rank";
import { MutedWords } from "./MutedWords";
import { CalendarTab } from "./CalendarTab";
import { LOOKS, type LookId } from "../world/pictures";
import { WorldGlobe } from "./WorldGlobe";

export const NEWS_KEY = "news.v1";
/** `look` and `sun`: what the globe wears (D-144). */
export interface NewsSettings { alerts: boolean; moves: boolean; look?: LookId; sun?: boolean }
export function loadNewsSettings(): NewsSettings {
  try {
    const v = JSON.parse(localStorage.getItem(NEWS_KEY) ?? "{}") as Partial<NewsSettings>;
    return { alerts: v.alerts !== false, moves: v.moves !== false, ...(LOOKS.some((l) => l.id === v.look) ? { look: v.look } : {}), ...(v.sun === true ? { sun: true } : {}) };
  } catch { return { alerts: true, moves: true }; }
}
export function saveNewsSettings(s: NewsSettings): void {
  try { localStorage.setItem(NEWS_KEY, JSON.stringify(s)); } catch { /* applies until the page closes */ }
}

const ago = (ms: number) => ms < 60_000 ? `${Math.max(0, Math.round(ms / 1000))} s ago` : ms < 3_600_000 ? `${Math.floor(ms / 60_000)} min ago` : `${Math.floor(ms / 3_600_000)} h ago`;
const percent = (v: number) => `${v >= 0 ? "+" : ""}${(v * 100).toFixed(1)} %`;
const affectsText = (a: string[]) => a.map((x) => (x === "market" ? "Whole market" : x)).join(", ");

function useTick(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [active]);
  return now;
}

interface Props { zone: Zone; active: boolean; settings: NewsSettings; onSettings: (s: NewsSettings) => void }

/** Latest headlines and the event calendar, side by side (D-101). */
export function NewsTab(props: Props) {
  return (
    <div className="news-layout">
      <LatestNews {...props} />
      <CalendarTab zone={props.zone} active={props.active} />
    </div>
  );
}

function LatestNews({ zone, active, settings, onSettings }: Props) {
  const now = useTick(active);
  const [show, setShow] = useState<"major" | "market" | "official" | "all">("market");
  const feed = newsFeed();
  const live = feed.live();
  const min = { major: 2, market: 1, official: 0, all: 0 }[show];
  // The globe (D-140): headlines per country for the chosen kind of news; a chosen country narrows the list.
  const [naturals, setNaturals] = useState<string[]>([]);
  const [country, setCountry] = useState<string | null>(null);
  const filter = useSyncExternalStore(subscribeNewsFilter, newsFilter);
  const shown = feed.items.filter((i) => i.level >= min && (show !== "official" || OFFICIAL.has(i.source)) && !isMuted(i, filter.muted)).slice(0, 300);
  const feedKey = `${feed.items.length}:${feed.items[0]?.id}:${feed.items[feed.items.length - 1]?.id}:${show}:${filter.muted.join()}`;
  // The feed changes its list in place, so the key says when to count again.
  const counts = useMemo(() => countByCountry(naturals, shown), [feedKey, naturals]);
  const onCountries = useCallback((list: string[]) => setNaturals(list), []);
  const byName = [...naturals].sort((a, b) => countryName(a).localeCompare(countryName(b)));
  const list = foldStories(shown.filter((i) => !country || mentions(country, i))).slice(0, 80);
  return (
    <div className="panel" id="news">
      <h2>Latest news <LearnLink lesson="news" /></h2>
      <div id="news-status" className={`live-status${live ? " muted" : " warn"}`} data-state={live ? "live" : "silent"}>
        {live ? `Live: posts from ${SOURCES.length - OFFICIAL.size} newsrooms and ${OFFICIAL.size} authorities appear as they are published` : "Not live: new headlines may be missing. Connecting…"}
        {feed.error && ` · last check failed: ${feed.error}`}
      </div>
      <div className="toolbar cal-filter">
        <label>Show
          <select id="news-show" value={show} onChange={(e) => setShow(e.target.value as typeof show)}>
            <option value="major">Major only</option><option value="market">About markets</option><option value="official">Official voices</option><option value="all">Everything</option>
          </select>
        </label>
        <MutedWords id="news-muted" />
        <label><input id="news-alerts" type="checkbox" checked={settings.alerts} onChange={(e) => onSettings({ ...settings, alerts: e.target.checked })} /> Pop up major news</label>
        <label><input id="news-moves" type="checkbox" checked={settings.moves} onChange={(e) => onSettings({ ...settings, moves: e.target.checked })} /> Pop up sudden price moves</label>
      </div>
      <WorldGlobe id="news" counts={counts} chosen={country} onChoose={setCountry} onCountries={onCountries} look={settings.look} sun={settings.sun} />
      <div className="toolbar news-country">
        <label>Country
          <select id="news-country" value={country ?? ""} onChange={(e) => setCountry(e.target.value || null)}>
            <option value="">All countries</option>
            <optgroup label="With headlines now">
              {byName.filter((n) => counts.has(n)).map((n) => <option key={n} value={n}>{countryName(n)} ({counts.get(n)})</option>)}
            </optgroup>
            <optgroup label="No headlines now">
              {byName.filter((n) => !counts.has(n)).map((n) => <option key={n} value={n}>{countryName(n)}</option>)}
            </optgroup>
          </select>
        </label>
        <label>Surface
          <select id="news-look" value={settings.look ?? "map"} onChange={(e) => onSettings({ ...settings, look: e.target.value as LookId })}>{LOOKS.map((l) => <option key={l.id} value={l.id} title={l.about}>{l.name}</option>)}</select>
        </label>
        <label><input id="news-sun" type="checkbox" checked={!!settings.sun} disabled={settings.look === "night"} onChange={(e) => onSettings({ ...settings, sun: e.target.checked })} /> Day and night</label>
        {country && <button type="button" className="btn ghost" id="news-country-clear" onClick={() => setCountry(null)}>Show all countries</button>}
      </div>
      <div id="news-list">
        {list.length === 0 && <p className="muted">{!feed.checked ? "Loading…" : country ? `No headlines about ${countryName(country)} among the latest posts. Newsrooms mostly post about a few large countries; try again later or choose "Everything" above.` : "Nothing matches."}</p>}
        {list.map(({ item: i, also }) => (
          <article key={i.id} className={`news-row level-${i.level}`} data-level={i.level}>
            <div className="muted">{i.source}{also.length > 0 && `, also ${also.join(", ")}`} · <span title={formatFull(i.time / 1000, zone)}>{ago(now - i.time)}</span>{i.level === 2 && <b className="news-major">Major</b>}</div>
            <a href={i.url} target="_blank" rel="noopener noreferrer">{i.title}</a>
            {i.summary && <p>{i.summary}</p>}
            {i.affects.length > 0 && <div className="muted">May affect: {affectsText(i.affects)}</div>}
          </article>
        ))}
      </div>
      <p className="muted" id="news-notes">
        Headlines are the newsrooms' own public posts on the Bluesky network; the texts belong to them. "Major" means the newsroom marked it as breaking,
        or two newsrooms reported the same event. This simple rule misses some news and flags some that does not matter. Prices often move minutes before the first post.
        A post can be wrong. A country counts when its name, people, capital or central bank is named, so some headlines are counted for the wrong country.
        Map: Natural Earth. Satellite pictures: <a href="https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api" target="_blank" rel="noopener noreferrer">NASA GIBS</a>. The world page in the terminal (GLOB) shows storms, straits and sea lanes on the same globe. None of this is trading advice.
      </p>
    </div>
  );
}

type Alert = { id: string; time: number } & ({ kind: "news"; item: NewsItem; search?: string } | { kind: "move"; move: Move });
const KEEP_MS = 30 * 60_000;

/** The panel on the right of every tab. Keeps the news and price connections open for the whole visit. */
export function NewsAlerts({ settings, zone, onOpen }: { settings: NewsSettings; zone: Zone; onOpen: () => void }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const now = useTick(alerts.length > 0);
  const push = (a: Alert) => setAlerts((l) => (l.some((x) => x.id === a.id) ? l : [a, ...l].slice(0, 12)));
  useEffect(() => newsFeed().subscribe(() => { /* the second clock redraws */ }), []);
  useEffect(() => {
    if (!settings.alerts) return;
    return newsFeed().onAlert((item) => { if (!isMuted(item, newsFilter().muted)) push({ id: item.id, time: Date.now(), kind: "news", item }); });
  }, [settings.alerts]);
  // Searches kept in N alert on their own: whoever asks for them wants them, even with major news switched off.
  useEffect(() => newsFeed().onFresh((item) => {
    const search = isMuted(item, newsFilter().muted) ? null : searchFor(item);
    if (search) push({ id: item.id, time: Date.now(), kind: "news", item, search });
  }), []);
  // Prices are watched for news alerts too: they show how far the price has moved already.
  useEffect(() => {
    if (!settings.alerts && !settings.moves) return;
    return moveWatch().onMove((move) => { if (settings.moves) push({ id: `${move.coin}${move.time}`, time: move.time, kind: "move", move }); });
  }, [settings.alerts, settings.moves]);
  const shown = alerts.filter((a) => now - a.time < KEEP_MS && (a.kind === "news" ? settings.alerts || a.search !== undefined : settings.moves));
  if (!shown.length) return null;
  return (
    <aside id="news-panel" className="news-panel" role="alert" aria-label="Market alerts">
      <header>
        <b>Market alert</b>
        <button type="button" className="btn ghost" id="news-panel-open" onClick={onOpen}>Open News</button>
        <button type="button" className="btn ghost" id="news-panel-close" onClick={() => setAlerts([])}>Close</button>
      </header>
      <div className="news-panel-list">
        {shown.map((a) => (
          <article key={a.id} className="news-alert" data-kind={a.kind}>
            <div className="muted">
              {a.kind === "news" ? a.item.source : "Sudden price move"} · {ago(now - (a.kind === "news" ? a.item.time : a.time))}
              <button type="button" className="news-x" aria-label="Close this alert" onClick={() => setAlerts((l) => l.filter((x) => x.id !== a.id))}>×</button>
            </div>
            {a.kind === "news" ? <>
              <h3>{a.item.title}</h3>
              {a.item.summary && <p>{a.item.summary}</p>}
              <a href={a.item.url} target="_blank" rel="noopener noreferrer">Read the article</a>
              <p className="muted">{formatFull(a.item.time / 1000, zone)}. {a.item.affects.length > 0 && `May affect: ${affectsText(a.item.affects)}. `}Shown because {a.search !== undefined ? `it fits your search: ${a.search}` : a.item.reason}.</p>
              <AlreadyMoved affects={a.item.affects} />
            </> : <>
              <h3>{a.move.coin} <span className={a.move.change >= 0 ? "up" : "down"}>{percent(a.move.change)}</span> in {a.move.seconds} s</h3>
              <p>No reason is known yet. A headline may follow in the next minutes, or there may be none.</p>
            </>}
          </article>
        ))}
      </div>
      <p className="muted">Not advice. The price may already have moved, and it can turn around.</p>
    </aside>
  );
}

function AlreadyMoved({ affects }: { affects: string[] }) {
  const coins = [...new Set(affects.flatMap((a) => (a === "market" ? ["BTC", "ETH", "SPY", "QQQ"] : [a])))].filter((c) => WATCHED.includes(c));
  const moved = coins.flatMap((c) => { const v = moveWatch().change(c); return v === null ? [] : [{ c, v }]; });
  if (!moved.length) return null;
  return <p className="news-moved">Last 10 minutes: {moved.map(({ c, v }) => <b key={c} className={v >= 0 ? "up" : "down"}>{c} {percent(v)} </b>)}</p>;
}

// For scripts/ui_check.mjs: feeds a message into the code a real one takes. Affects only this page.
if (typeof window !== "undefined") {
  (window as unknown as { __news: unknown }).__news = { news: (raw: string) => newsFeed().onMessage(raw), price: (raw: string) => moveWatch().onMessage(raw) };
}
