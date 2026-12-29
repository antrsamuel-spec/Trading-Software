import { useEffect, useMemo, useState } from "react";

import { LearnLink } from "../academy/LearnLink";
import { countdown, KIND_LABELS, officialEvents, rateText, SCHEDULE_CHECKED, SCHEDULE_MAX_AGE_MS, visible, type CalEvent, type EventKind } from "../calendar/events";
import { calendarFeed, WATCH, type CalendarFeed, type Reaction } from "../calendar/live";
import { noResult, resultOf, sideBySide, type Compared } from "../economy/figures";
import { useResults } from "../economy/useResults";
import { formatFull, type Zone } from "../format";

const GROUPS: { id: string; label: string; kinds: EventKind[] | null }[] = [
  { id: "all", label: "Everything", kinds: null },
  { id: "economy", label: "Economy", kinds: ["fed", "inflation", "jobs", "growth"] },
  { id: "expiry", label: "Expiries", kinds: ["options", "futures"] },
  { id: "markets", label: "New and closing markets", kinds: ["listing", "delisting"] },
  { id: "hours", label: "Exchange holidays", kinds: ["holiday"] },
  { id: "funding", label: "Funding", kinds: ["funding"] },
];

const STARS = ["", "Routine", "Can move prices", "Often moves prices"];
/** The whole-second clock every countdown uses. */
function useSecond(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [active]);
  return now;
}

const percentText = (v: number) => `${v >= 0 ? "+" : ""}${(v * 100).toFixed(2)} %`;
const priceText = (p: number) => p.toLocaleString("en-US", p >= 1000 ? { minimumFractionDigits: 1, maximumFractionDigits: 1 } : { maximumSignificantDigits: 5 });

/** The next big official event, in the top bar of every tab. Needs no connection. */
export function NextEvent({ onOpen }: { onOpen: () => void }) {
  const now = useSecond(true);
  const official = useMemo(officialEvents, []);
  const next = official.find((e) => e.t > now && e.importance === 3);
  if (!next) return null;
  return (
    <button type="button" id="next-event" className={`next-event${next.t - now < 3_600_000 ? " soon" : ""}`} onClick={onOpen} title="Open the calendar">
      <span>{next.title.replace(/ \(.*$/, "").replace(/ for .*$/, "")}</span> <b>{countdown(next.t - now)}</b>
    </button>
  );
}

/** Event calendar (D-100). */
export function CalendarTab({ zone, active }: { zone: Zone; active: boolean }) {
  const now = useSecond(active);
  const official = useMemo(officialEvents, []);
  const [feed, setFeed] = useState<CalendarFeed | null>(null);
  const [group, setGroup] = useState("all");
  const [importance, setImportance] = useState<1 | 2 | 3>(2);
  const [coin, setCoin] = useState("");
  const [days, setDays] = useState(30);
  const { known, errors: missing } = useResults(active);

  useEffect(() => {
    if (!active) return;
    const f = calendarFeed();
    setFeed(f);
    return f.subscribe(() => { /* the second clock redraws */ });
  }, [active]);

  const all = useMemo(() => [...official, ...(feed?.events() ?? [])], [official, feed, now]);
  const kinds = GROUPS.find((g) => g.id === group)!.kinds;
  const filter = { minImportance: group === "funding" ? 1 as const : importance, kinds: kinds ? new Set(kinds) : null, coin: coin.trim().toUpperCase(), days, past: 14 };
  const list = visible(all, now, filter);
  const upcoming = list.filter((e) => e.t > now);
  const past = list.filter((e) => e.t <= now).reverse();
  const next = upcoming.find((e) => e.importance === 3) ?? upcoming[0];
  const silent = !feed || feed.silent();
  const age = now - SCHEDULE_CHECKED;
  const problems = feed ? Object.entries(feed.errors).map(([part, e]) =>
    `${{ funding: "Funding rates", options: "Option expiries", markets: "New and closing markets", beta: "Coin strength" }[part]}: ${e}`) : [];

  return (
    <div className="panel" id="calendar">
      <h2>Calendar <LearnLink lesson="calendar" /></h2>
      <p className="muted">Dates that can move markets, with a countdown and the coins, stocks or metals they are likely to affect. This shows when something happens, not which way prices will go. US releases show the previous and the actual figure; there is no forecast, because no free source was found whose terms allow showing one.</p>
      <div id="cal-status" className={`live-status${silent ? " warn" : " muted"}`} data-state={silent ? "silent" : "live"}>
        {silent ? (feed?.lastMessage ? "Live prices stopped: the prices below are not current." : "Connecting to live prices…") : "Live: countdowns and prices update every second"}
        {" · "}{["funding rates", "option expiries", "opening and closing markets"].map((name, i) => {
          const at = feed?.loaded[(["funding", "options", "markets"] as const)[i]!];
          return `${name} ${at ? `loaded ${Math.max(0, Math.round((now - at) / 60_000))} min ago` : "loading"}`;
        }).join(" · ")}
      </div>
      {problems.length > 0 && <div id="cal-errors" className="banner" role="alert">Some live data could not be loaded and is tried again every minute. {problems.join(" · ")}</div>}
      {age > SCHEDULE_MAX_AGE_MS && <div id="cal-old" className="banner" role="alert">The official dates in this app were last checked on {formatFull(SCHEDULE_CHECKED / 1000, "UTC").slice(0, 10)}. Please check important dates on the official pages.</div>}

      <div className="cal-prices" id="cal-prices">
        {WATCH.map((c) => {
          const q = feed?.quotes.get(c);
          const change = q && q.open24 > 0 ? q.price / q.open24 - 1 : null;
          return (
            <div key={c} className="cal-price" data-coin={c}>
              <b>{c}</b>
              <span className="mono">{q && q.price > 0 ? priceText(q.price) : "…"}</span>
              <span className={change === null ? "muted" : change >= 0 ? "up" : "down"}>{change === null ? "" : `${percentText(change)} in 24 h`}</span>
              <span className="muted">{q && Number.isFinite(q.funding) ? `Funding ${rateText(q.funding)}` : ""}</span>
            </div>
          );
        })}
      </div>

      {next && (
        <div className={`cal-next${next.t - now < 3_600_000 ? " soon" : ""}`} id="cal-next">
          <div>
            <span className="muted">Next</span>
            <b>{next.title}</b>
            <span className="muted">{formatFull(next.t / 1000, zone)}{next.tentative ? " (may change)" : ""}</span>
          </div>
          <span className="cal-count mono" id="cal-count">{countdown(next.t - now)}</span>
        </div>
      )}

      <div className="toolbar cal-filter">
        <div className="timeframes" role="group" aria-label="Kind of event">
          {GROUPS.map((g) => <button key={g.id} type="button" id={`cal-group-${g.id}`} aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>{g.label}</button>)}
        </div>
        <label>Importance
          <select id="cal-importance" value={importance} onChange={(e) => setImportance(Number(e.target.value) as 1 | 2 | 3)}>
            <option value={3}>Only the biggest</option><option value={2}>Big and medium</option><option value={1}>All</option>
          </select>
        </label>
        <label>Market <input id="cal-coin" value={coin} placeholder="All" size={7} onChange={(e) => setCoin(e.target.value)} /></label>
        <label>Show
          <select id="cal-days" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option><option value={400}>All</option>
          </select>
        </label>
      </div>

      <h4>Coming up</h4>
      <div id="cal-list" className="cal-list">
        {upcoming.length === 0 && <p className="muted">Nothing matches these filters.</p>}
        {/* The previous figure only on the next release of each kind: a later one has another one before it. */}
        {upcoming.map((e, k) => <Row key={e.id} e={e} now={now} zone={zone} feed={feed} figures={upcoming.findIndex((x) => x.id.split("-")[0] === e.id.split("-")[0]) === k ? sideBySide(e, known, now) : undefined} />)}
      </div>
      {past.length > 0 && <>
        <h4>What came out <span className="muted">(economy: 14 days, the rest: 24 hours)</span></h4>
        {missing.length > 0 && <p className="muted" id="cal-missing">{missing.join(" ")}</p>}
        <div id="cal-past" className="cal-list">{past.map((e) => <Row key={e.id} e={e} now={now} zone={zone} feed={feed} result={resultOf(e, known, now) ?? noResult(e.id)} figures={sideBySide(e, known, now)} />)}</div>
      </>}

      <p className="muted" id="cal-notes">
        Official dates from the US Federal Reserve, Bureau of Labor Statistics and Bureau of Economic Analysis, the European Central Bank, the Bank of England and the Bank of Japan, checked on {new Date(SCHEDULE_CHECKED).toISOString().slice(0, 10)}; they can be moved.
        Live data from Binance (prices, funding, markets) and Deribit (options). "1.3×" next to a coin is an ESTIMATE: over the last three weeks it moved 1.3 % on average when
        Bitcoin moved 1 %, so it tends to react more strongly. Past behaviour can change. Published results come from the US Bureau of Labor Statistics and, for key rates, the BIS, where they arrive some days after a decision. Results of US growth and spending, and what experts expected, are not included.
        Importance is this app's own rough judgement. None of this is trading advice.
      </p>
    </div>
  );
}

function Row({ e, now, zone, feed, result, figures }: { e: CalEvent; now: number; zone: Zone; feed: CalendarFeed | null; result?: string; figures?: Compared[] }) {
  const [reaction, setReaction] = useState<Reaction[] | string | null>(null);
  const market = e.coins === "market";
  // Whole-market events: the coins that moved most per 1 % of Bitcoin come first.
  const coins = market ? [...WATCH].sort((a, b) => (feed?.betas.get(b) ?? 0) - (feed?.betas.get(a) ?? 0)) : e.coins as string[];
  const load = () => {
    if (!feed) return;
    setReaction("Loading…");
    feed.reaction(e.t, coins.slice(0, 8)).then(setReaction, (err: unknown) => setReaction(`Could not load prices: ${err instanceof Error ? err.message : String(err)}`));
  };
  return (
    <div className={`cal-row imp-${e.importance}`} data-kind={e.kind} data-id={e.id}>
      <div className="cal-when">
        <b className="mono">{countdown(e.t - now)}</b>
        <span className="muted">{formatFull(e.t / 1000, zone)}{e.tentative ? " (may change)" : ""}</span>
      </div>
      <div className="cal-what">
        <div><span className="cal-kind">{KIND_LABELS[e.kind]}</span> <b>{e.title}</b> <span className="cal-imp" title="Rough judgement of this app">{STARS[e.importance]}</span></div>
        {figures && figures.length > 0 ? (
          <table className="cal-figures">
            <thead><tr><th>Figure</th><th>Previous</th><th>Actual</th></tr></thead>
            <tbody>{figures.map((f) => <tr key={f.name}><th scope="row">{f.name}</th><td>{f.previous}{f.month && <span className="muted"> ({f.month})</span>}</td><td>{f.actual ?? <span className="muted">not out yet</span>}</td></tr>)}</tbody>
          </table>
        ) : result && <p className="cal-result">Result: {result}</p>}
        <p className="muted">{e.why} <span className="cal-source">Source: {e.source}.</span></p>
        <div className="cal-coins">
          <span className="muted">{market ? "Whole market, strongest movers first:" : "Likely affects:"}</span>
          {coins.map((c) => {
            const b = feed?.betas.get(c);
            return <span key={c} className="cal-coin">{c}{market && b !== undefined ? ` ${b.toFixed(1)}×` : ""}</span>;
          })}
          {e.t < now && e.kind !== "delisting" && e.kind !== "funding" && <button type="button" className="btn ghost" onClick={load}>How did prices react?</button>}
        </div>
        {typeof reaction === "string" && <p className="muted">{reaction}</p>}
        {Array.isArray(reaction) && (
          <div className="cal-coins cal-reaction">
            {reaction.map((r) => <span key={r.coin} className="cal-coin">{r.coin}: {r.m5 === null ? "not yet" : percentText(r.m5)} after 5 min, {r.m60 === null ? "not yet" : percentText(r.m60)} after 1 h</span>)}
          </div>
        )}
      </div>
    </div>
  );
}
