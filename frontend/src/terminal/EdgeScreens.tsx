/** Pages that look for an edge (D-149): SEAS (hours, weekdays, months), LEAD (who moves first), LIKE (times that looked like this one) and PAIR (two markets that belong together). */
import { useEffect, useMemo, useRef, useState } from "react";

import type { Meta, SymbolInfo } from "../api";
import { classOf, isCoin } from "../assets";
import { LinesChart } from "../components/LinesChart";
import { XYChart } from "../components/XYChart";
import { formatDay, formatFull, percent, zoneClock, type Zone } from "../format";
import { openCondition } from "../lab";
import { budget } from "../live/budget";
import { candles } from "../live/oneMarket";
import { loadTickers } from "../live/tickers24h";
import { coinName, exactTicker } from "../tickers";
import { COMPARE_COLORS, palette, rgba } from "../theme";
import { WindowTools } from "../components/WindowTools";
import type { Candle } from "./compare";
import { align } from "./compare";
import { BELONG, calmChanges, follow, lagged, leadRow, likeRecord, luckyAtMost, monthly, pairTests, pairView, readySeries, RETURNS, seasons, similar, type Cell, type LeadRow, type PairView } from "./edge";
import { side, useLoad, type ScreenProps } from "./parts";
import { inGroup, sectorOf } from "./sectors";
import { setPage } from "./store";

const PAGE = 1500, MINUTES: Record<string, number> = { "1m": 1, "5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": 1440 };
/** Complete candles of the last `count` steps, three requests at a time. */
export async function pastCandles(binance: string, interval: string, count: number, listed?: string | null): Promise<Candle[]> {
  const step = MINUTES[interval]! * 60_000, now = Date.now(), from = Math.max(Math.floor(now / step) * step - count * step, listed ? Math.floor(Date.parse(listed) / step) * step : 0), starts: number[] = [];
  for (let t = from; t < now; t += PAGE * step) starts.push(t);
  const got: Candle[] = [];
  for (let k = 0; k < starts.length; k += 3) for (const part of await Promise.all(starts.slice(k, k + 3).map((t) => candles(binance, interval, PAGE, t)))) got.push(...part);
  const all = got.filter((c, k) => !k || c.time > got[k - 1]!.time);
  return all.filter((c) => (c.time * 1000) + step <= now);
}
const pc = (v: number, digits = 2) => `${v < 0 && Number(Math.abs(v).toFixed(digits)) !== 0 ? "−" : "+"}${Math.abs(v).toFixed(digits)}%`;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], LONG_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Fee and slippage of one order in and one out, percent (Binance's ordinary taker fee, and a guess for the slippage). */
const COST = 0.1 + 0.02;
const words = (arg: string) => arg.toUpperCase().split(/[\s,]+/).filter(Boolean);

function Choice<T extends string>({ label, value, items, onPick }: { label: string; value: T; items: readonly (readonly [T, string])[]; onPick: (v: T) => void }) {
  return <div className="timeframes" role="group" aria-label={label}>{items.map(([id, name]) => <button key={id} type="button" data-choice={id} aria-pressed={id === value} onClick={() => onPick(id)}>{name}</button>)}</div>;
}
const zoneName = (zone: Zone) => ({ UTC: "world time (UTC)", "America/New_York": "New York time", "America/Chicago": "Chicago time", local: "your local time" })[zone];

// ---- SEAS -----------------------------------------------------------------------------------------------------------------------
const YEARS = [["1Y", "1 year", 365], ["2Y", "2 years", 730], ["3Y", "3 years", 1095]] as const;
type Shown = "MOVE" | "SIZE" | "VOLUME";
/** "Loading …", with the reason when the request meter is holding the load back (F-117). */
function Loading({ what }: { what: string }) {
  const [held, setHeld] = useState(budget.waiting);
  useEffect(() => { const t = window.setInterval(() => setHeld(budget.waiting), 500); return () => window.clearInterval(t); }, []);
  return <p className="muted term-note">Loading {what}…{held ? " It is waiting its turn, because Binance limits how much may be asked per minute. This can take a minute." : ""}</p>;
}

export function SeasonsScreen({ i, page, symbol, zone, visible }: ScreenProps) {
  const w = words(page.arg), months = w.includes("MONTHS"), shown: Shown = w.includes("SIZE") ? "SIZE" : w.includes("VOLUME") ? "VOLUME" : "MOVE", span = YEARS.find((y) => w.includes(y[0])) ?? YEARS[0], binance = symbol?.binance_symbol ?? null;
  const go = (m: boolean, s: Shown, y: string) => setPage(i, { arg: [m ? "MONTHS" : "", m || s === "MOVE" ? "" : s, m || y === "1Y" ? "" : y].filter(Boolean).join(" ") });
  const { data, error } = useLoad(binance && visible ? () => (months ? pastCandles(binance, "1d", 3650, symbol!.listed) : pastCandles(binance, "1h", span[2] * 24, symbol!.listed)) : null, `seas:${binance}:${months}:${months ? "" : span[0]}`, 3_600_000);
  if (!symbol || !binance) return <p className="muted term-note">This page needs a market that Binance trades.</p>;
  return (
    <div className="term-screen">
      <WindowTools>
        <Choice label="Pattern" value={months ? "MONTHS" : "HOURS"} items={[["HOURS", "Hours and weekdays"], ["MONTHS", "Months"]]} onPick={(v) => go(v === "MONTHS", shown, span[0])} />
        {!months && <Choice label="Measure" value={shown} items={[["MOVE", "Direction"], ["SIZE", "Size of the move"], ["VOLUME", "Volume"]]} onPick={(v) => go(false, v, span[0])} />}
        {!months && <Choice label="Period" value={span[0]} items={YEARS.map((y) => [y[0], y[1]] as const)} onPick={(v) => go(false, shown, v)} />}
      </WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        {!data && !error && <Loading what={months ? "daily candles since the first day" : `hourly candles of up to ${span[1]}`} />}
        {data && (months ? <MonthsTable i={i} data={data} symbol={symbol} /> : <HoursGrid i={i} data={data} shown={shown} symbol={symbol} zone={zone} interval="1h" />)}
      </div>
    </div>
  );
}

function HoursGrid({ i, data, shown, symbol, zone, interval }: { i: number; data: Candle[]; shown: Shown; symbol: SymbolInfo; zone: Zone; interval: string }) {
  const s = useMemo(() => seasons(data, zoneClock(zone)), [data, zone]), clock = zoneClock(zone);
  if (!s) return <p className="muted term-note">Too young: four weeks of hourly candles are needed.</p>;
  const value = (c: Cell) => (shown === "MOVE" ? c.mean : shown === "SIZE" ? c.size : c.volume / (s.all.volume || 1)), text = (c: Cell) => (shown === "MOVE" ? pc(c.mean, 2) : shown === "SIZE" ? `${c.size.toFixed(2)}%` : `${value(c).toFixed(1)}×`);
  const flat = s.cells.flat().map(value).sort((a, b) => a - b), low = flat[0]!, high = flat[Math.floor(flat.length * 0.97)]!, most = Math.max(...flat.map(Math.abs)) || 1, clear = (c: Cell) => c.error > 0 && Math.abs(c.mean - s.all.mean) > 1.96 * c.error;
  const paint = (c: Cell) => (shown === "MOVE" ? rgba(c.mean >= 0 ? palette.up : palette.down, Math.min(0.75, Math.abs(c.mean) / most * 0.9)) : rgba(palette.accent, Math.max(0.03, Math.min(0.85, (value(c) - low) / (high - low || 1) * 0.8))));
  const say = (c: Cell, name: string) => `${name}: on average ${pc(c.mean, 3)} (could be ${pc(c.mean - 1.96 * c.error, 2)} to ${pc(c.mean + 1.96 * c.error, 2)}), rose ${percent(c.up * 100, 0)} of ${c.count} times, usual size ${c.size.toFixed(2)}%, ${(c.volume / (s.all.volume || 1)).toFixed(1)} times the average volume`;
  const cell = (c: Cell, name: string, key: string | number, pick?: () => void) => <td key={key} className={shown === "MOVE" && clear(c) ? "clear" : ""} style={{ background: paint(c) }} title={say(c, name)} data-v={value(c)}>{pick ? <button type="button" onClick={pick}>{text(c)}</button> : text(c)}</td>;
  // The Builder's clock runs in world time: the same hour, shifted by today's difference.
  const shift = Math.round(clock(data[data.length - 1]!.time) / 3600), look = (d: number, h: number) => {
    const utc = h - shift, hour = (utc + 48) % 24, day = (d + Math.floor(utc / 24) + 7) % 7, number = (id: string, v: number) => ({ left: { kind: "indicator" as const, id, output: "value", params: {} }, op: "eq", right: { kind: "value" as const, value: v } });
    // Decided at the close of the candle before, so that the trade is held during this hour.
    const before = (hour + 23) % 24;
    openCondition({ section: { mode: "all", rules: [number("weekday", hour === 0 ? (day + 6) % 7 : day), number("minute_of_day", before * 60)] }, hold: 1, selection: { symbol: symbol.symbol, interval, source: "binance", days: 365 } });
  };
  const strongest = s.hours.map((c, h) => ({ c, h })).sort((a, b) => b.c.size - a.c.size), firm = s.repeats.mean !== null && s.repeats.mean > s.repeats.chance;
  return (
    <>
      <p className="term-note" id={`seas-verdict-${i}`} data-repeats={s.repeats.mean ?? ""} data-size={s.repeats.size ?? ""}>
        <b>Direction:</b> {s.standOut} of {s.cells.flat().filter((c) => c.count > 2).length} hours of the week stand out; luck alone gives about {s.luck.toFixed(0)}, sometimes {s.luckHigh}. First half against second half of the time: likeness <b>{s.repeats.mean?.toFixed(2) ?? "–"}</b> ({firm ? "a part of the pattern came back" : `below ${s.repeats.chance.toFixed(2)}, so it did not come back`}).
        {" "}<b>Size of the move:</b> likeness <b>{s.repeats.size?.toFixed(2) ?? "–"}</b>, busiest at {strongest.slice(0, 3).map((x) => `${String(x.h).padStart(2, "0")}:00`).join(", ")}, calmest at {String(strongest[23]!.h).padStart(2, "0")}:00.</p>
      <table id={`seas-hours-${i}`} className="term-table seas">
        <thead><tr><th scope="col" title={`Hours in ${zoneName(zone)}`}>Hour</th>{DAYS.map((d) => <th key={d}>{d}</th>)}<th>Every day</th></tr></thead>
        <tbody>{s.hours.map((all, h) => <tr key={h}><th scope="row">{String(h).padStart(2, "0")}:00</th>{DAYS.map((d, k) => cell(s.cells[k]![h]!, `${LONG_DAYS[k]} ${String(h).padStart(2, "0")}:00`, d, () => look(k, h)))}{cell(all, `Every day ${String(h).padStart(2, "0")}:00`, "all")}</tr>)}
          <tr className="total"><th scope="row">All day</th>{s.days.map((c, k) => cell(c, `${LONG_DAYS[k]}, an average hour`, DAYS[k]!))}{cell(s.all, "Any hour", "any")}</tr></tbody>
      </table>
      <p className="muted term-note">Change within each hour in {zoneName(zone)}, average since {formatDay(data[0]!.time)}. {shown === "MOVE" ? "Framed: further from the average than luck usually takes a single hour. " : ""}Click an hour to test it with costs: buying and selling costs about {COST.toFixed(2)}%, more than almost every average here. {!isCoin(symbol) && "While the home exchange is closed little is traded, so moves are small."}</p>
    </>
  );
}

function MonthsTable({ i, data, symbol }: { i: number; data: Candle[]; symbol: SymbolInfo }) {
  const m = useMemo(() => monthly(data, Date.now()), [data]);
  if (!m) return <p className="muted term-note">Too young: two months are needed.</p>;
  const most = 40, paint = (v: number | null) => (v === null ? undefined : { background: rgba(v >= 0 ? palette.up : palette.down, Math.min(0.7, Math.abs(v) / most * 0.7)) }), full = m.average.filter((a) => a.count).length, enough = m.average.some((a) => a.count >= 8);
  return (
    <>
      <p className="term-note" id={`seas-verdict-${i}`}>{m.years.length < 2 ? "One year of a month says nothing about the next one." : `Every month has happened at most ${Math.max(...m.average.map((a) => a.count))} times. `}{!enough && "With so few years even a coin would show a \"good\" and a \"bad\" month: twelve coins thrown six times each show one with five or six heads in most rounds."}</p>
      <table id={`seas-months-${i}`} className="term-table seas">
        <thead><tr><th>Year</th>{MONTHS.map((x) => <th key={x}>{x}</th>)}<th>Year</th></tr></thead>
        <tbody>{[...m.years].reverse().map((y) => <tr key={y.year}><th scope="row">{y.year}</th>{y.months.map((v, k) => <td key={k} className={y.year === m.open[0] && k === m.open[1] ? "open" : ""} style={paint(v)} title={y.year === m.open[0] && k === m.open[1] ? "Not over yet" : undefined}>{v === null ? "" : pc(v, 0)}</td>)}<td className={side(y.total)}><b>{pc(y.total, 0)}</b></td></tr>)}
          {full > 0 && <tr className="total"><th scope="row">Average</th>{m.average.map((a, k) => <td key={k} title={`Could be ${pc(a.mean - 2 * a.error, 0)} to ${pc(a.mean + 2 * a.error, 0)}`}>{a.count ? pc(a.mean, 0) : ""}</td>)}<td /></tr>}
          {full > 0 && <tr className="total"><th scope="row">Rose</th>{m.average.map((a, k) => <td key={k}>{a.count ? `${a.up} of ${a.count}` : ""}</td>)}<td /></tr>}</tbody>
      </table>
      <p className="muted term-note">{coinName(symbol)} by calendar month in world time, from the first full month on Binance&apos;s futures market. The month that is not over is not in the averages.</p>
    </>
  );
}

// ---- The other markets of LEAD and PAIR ---------------------------------------------------------------------------------------------
const OTHERS = 12;
/** The market a page compares with: typed, or null for the table of many. */
function second(meta: Meta, arg: string, self: string, skip: readonly string[]): SymbolInfo | null {
  for (const w of words(arg)) if (!skip.includes(w)) { const s = exactTicker(meta.symbols, w); if (s?.binance_symbol && s.symbol !== self) return s; }
  return null;
}
/** The busiest markets of the same kind: the large coins and the own sector for a coin, the own sector for a stock. */
async function relatives(meta: Meta, symbol: SymbolInfo): Promise<SymbolInfo[]> {
  const tickers = await loadTickers(), volume = (s: SymbolInfo) => tickers.get(s.binance_symbol!)?.volume ?? 0, rest = meta.symbols.filter((s) => s.binance_symbol && s.symbol !== symbol.symbol).sort((a, b) => volume(b) - volume(a));
  const own = sectorOf(symbol), near = own ? rest.filter((s) => inGroup(s, own)) : [], wide = rest.filter((s) => classOf(s) === classOf(symbol));
  return [...new Map([...wide.slice(0, 6), ...near.slice(0, OTHERS - 6), ...wide].map((s) => [s.symbol, s])).values()].slice(0, OTHERS);
}
async function many(symbol: SymbolInfo, others: SymbolInfo[], interval: string, count: number): Promise<{ main: Candle[]; rows: { s: SymbolInfo; c: Candle[] }[] }> {
  const main = await pastCandles(symbol.binance_symbol!, interval, count, symbol.listed), rows: { s: SymbolInfo; c: Candle[] }[] = [];
  for (let k = 0; k < others.length; k += 2) rows.push(...(await Promise.all(others.slice(k, k + 2).map(async (s) => ({ s, c: await pastCandles(s.binance_symbol!, interval, count, s.listed).catch(() => []) })))).filter((r) => r.c.length > 300));
  return { main, rows };
}
function PickSecond({ id, meta, value, self, onPick }: { id: string; meta: Meta; value: SymbolInfo | null; self: string; onPick: (symbol: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); const s = exactTicker(meta.symbols, text) ?? meta.symbols.find((x) => coinName(x).toLowerCase() === text.trim().toLowerCase()); if (s?.binance_symbol && s.symbol !== self) { onPick(s.symbol); setText(""); } }}>
      <input id={id} value={text} placeholder={value ? `With ${value.symbol}` : "With another market"} size={16} aria-label="Second market" onChange={(e) => setText(e.target.value)} /><button type="submit" className="btn ghost">Show</button>
      {value && <button type="button" className="btn ghost" onClick={() => onPick("")}>All markets</button>}
    </form>
  );
}

// ---- LEAD ------------------------------------------------------------------------------------------------------------------------------
const PACES = [["1M", "1-minute candles, 3 days", "1m", 4320], ["5M", "5-minute candles, 15 days", "5m", 4320], ["1H", "Hourly candles, 180 days", "1h", 4320]] as const;
export function Lead({ i, page, meta, symbol, visible }: ScreenProps) {
  const pace = PACES.find((p) => words(page.arg).includes(p[0])) ?? PACES[0], other = second(meta, page.arg, page.symbol, PACES.map((p) => p[0])), binance = symbol?.binance_symbol ?? null;
  const { data, error } = useLoad(binance && visible ? async () => many(symbol!, other ? [other] : await relatives(meta, symbol!), pace[2], pace[3]) : null, `lead:${binance}:${other?.symbol ?? ""}:${pace[0]}`, 900_000);
  const go = (o: string, p: string) => setPage(i, { arg: [o, p === "1M" ? "" : p].filter(Boolean).join(" ") }), step = MINUTES[pace[2]]! * 60, unit = { "1M": "minute", "5M": "5 minutes", "1H": "hour" }[pace[0]];
  const rows = useMemo(() => (data && !other ? data.rows.flatMap(({ s, c }) => { const r = leadRow(data.main, c, step); return r ? [{ s, r }] : []; }).sort((a, b) => a.r.net / a.r.error - b.r.net / b.r.error) : []), [data, other, step]);
  if (!symbol || !binance) return <p className="muted term-note">This page needs a market that Binance trades.</p>;
  const firm = (r: LeadRow) => Math.abs(r.net) > 3 * r.error;
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <span className="muted">{pace[1]}</span>
      </>}><Choice label="Candles" value={pace[0]} items={PACES.map((p) => [p[0], p[0].toLowerCase()] as const)} onPick={(v) => go(other?.symbol ?? "", v)} /><PickSecond id={`lead-with-${i}`} meta={meta} value={other} self={symbol.symbol} onPick={(s) => go(s, pace[0])} /></WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        {!data && !error && <Loading what={other ? "both markets" : `${OTHERS + 1} markets`} />}
        {data && !other && <>
          <table id={`lead-table-${i}`} className="term-table">
            <thead><tr><th>Market</th><th className="wide name-col">Name</th><th title="Correlation of the changes in the same candle: 1 is the same move">Together</th><th title={`Correlation of its move with the move of ${symbol.symbol} one candle later`}>It moves first</th><th title={`Correlation of the move of ${symbol.symbol} with its move one candle later`}>{symbol.symbol} moves first</th><th title="Difference of the two, in its standard errors. Beyond 3 it is hardly luck, also with a dozen markets">Clear?</th></tr></thead>
            <tbody>{rows.map(({ s, r }) => <tr key={s.symbol} data-market={s.symbol} onClick={() => go(s.symbol, pace[0])} style={{ cursor: "pointer" }}><th scope="row">{s.symbol}</th><td className="wide name-col muted">{coinName(s)}</td><td>{r.together.toFixed(2)}</td><td className={r.net < 0 && firm(r) ? "up" : ""}>{r.follows.toFixed(3)}</td><td className={r.net > 0 && firm(r) ? "up" : ""}>{r.leads.toFixed(3)}</td>
              <td>{firm(r) ? (r.net > 0 ? `${symbol.symbol} leads` : `${s.symbol} leads`) : "no"} <span className="muted">({(r.net / r.error).toFixed(1)})</span></td></tr>)}</tbody>
          </table>
          <p className="muted term-note">Who moved one {unit} earlier? On top the markets that move before {symbol.symbol}. Click one to see how much of it is left after costs. Large markets are watched by everybody, so a lead is usually over within seconds; in quiet markets old prices can look like one.</p></>}
        {data && other && data.rows[0] && <LeadPair i={i} main={symbol} other={other} a={data.main} b={data.rows[0].c} step={step} unit={unit} />}
        {data && other && !data.rows.length && <p className="muted term-note">Too few common candles.</p>}
      </div>
    </div>
  );
}
function LeadPair({ i, main, other, a, b, step, unit }: { i: number; main: SymbolInfo; other: SymbolInfo; a: Candle[]; b: Candle[]; step: number; unit: string }) {
  const got = useMemo(() => { const [x, y] = align([a, b]); const p = calmChanges(x!, step), q = calmChanges(y!, step); return { lags: lagged(p, q, 10), ab: follow(p, q), ba: follow(q, p), n: x!.length }; }, [a, b, step]);
  const at = (k: number) => got.lags.find((l) => l.lag === k)!, net = at(1).value - at(-1).value, error = Math.hypot(at(1).error, at(-1).error), clear = Math.abs(net) > 3 * error, first = net > 0 ? main : other;
  const later = got.lags.filter((l) => l.lag !== 0), high = Math.max(...later.map((l) => Math.abs(l.value) + 2 * l.error), 0.02);
  return (
    <>
      <p className="term-note" id={`lead-verdict-${i}`} data-net={net.toFixed(4)}>{clear ? <><b>{first.symbol} usually moves first.</b> Its change is linked with the next {unit === "5 minutes" ? "5-minute candle" : unit} of {first === main ? other.symbol : main.symbol}</> : <><b>Neither moves clearly first.</b> The links across one candle are</>} ({main.symbol} first: {at(1).value.toFixed(3)}, {other.symbol} first: {at(-1).value.toFixed(3)}). In the same candle: {at(0).value.toFixed(2)}.</p>
      <XYChart id={`lead-chart-${i}`} title={`Link by delay, in candles. Left: ${other.symbol} first. Right: ${main.symbol} first`} zero xText={(v) => (Number.isInteger(v) ? String(v) : "")} yText={(v) => v.toFixed(Math.abs(high) < 0.1 ? 3 : 2)} marks={[{ x: 0, name: "same candle" }]}
        lines={[{ name: "Link", color: COMPARE_COLORS[0]!, dots: true, points: later.map((l) => ({ x: l.lag, y: l.value, name: `${Math.abs(l.lag)} ${Math.abs(l.lag) === 1 ? "candle" : "candles"}, ${l.lag > 0 ? main.symbol : other.symbol} first` })) },
          { name: "Luck stays between these", color: palette.muted, dashed: true, points: later.map((l) => ({ x: l.lag, y: 2 * l.error })) }, { name: "", color: palette.muted, dashed: true, points: later.map((l) => ({ x: l.lag, y: -2 * l.error })) }]} />
      <h4 className="edge-head">If you react to the largest moves of one, and trade the other</h4>
      <table id={`lead-follow-${i}`} className="term-table">
        <thead><tr><th>After a jump of</th><th>Counts from</th><th>Times</th><th>The other, same candle</th><th>The other, next candle</th><th>Left after costs</th></tr></thead>
        <tbody>{([[main, got.ab], [other, got.ba]] as const).map(([s, f]) => f && <tr key={s.symbol}><th scope="row">{s.symbol}</th><td>{f.from.toFixed(2)}%</td><td>{f.count}</td><td>{pc(f.same, 3)}</td><td className={Math.abs(f.next) > 2 * f.error ? side(f.next) : ""} title={`Could be ${pc(f.next - 2 * f.error, 3)} to ${pc(f.next + 2 * f.error, 3)}`}>{pc(f.next, 3)}</td><td className={side(f.next - COST)}>{pc(f.next - COST, 2)}</td></tr>)}</tbody>
      </table>
      <p className="muted term-note">{got.n.toLocaleString("en-US")} common candles. Counted are the largest 5% of the moves, in the direction of the jump. Most of the answer comes in the same candle, before anybody could react. Costs: {COST.toFixed(2)}% for buying and selling once with ordinary fees.</p>
    </>
  );
}

// ---- LIKE --------------------------------------------------------------------------------------------------------------------------------
const BASES = [["5M", "5m", 60 * 288, "60 days"], ["1H", "1h", 730 * 24, "2 years"], ["4H", "4h", 1825 * 6, "5 years"], ["1D", "1d", 3650, "all days"]] as const, LENGTHS = ["24", "48", "96"] as const, FOUND = 20;
export function Like({ i, page, symbol, zone, visible }: ScreenProps) {
  const w = words(page.arg), base = BASES.find((b) => w.includes(b[0])) ?? BASES[1], length = Number(LENGTHS.find((l) => w.includes(l)) ?? 48), ahead = length / 2, binance = symbol?.binance_symbol ?? null, go = (b: string, l: string) => setPage(i, { arg: [b === "1H" ? "" : b, l === "48" ? "" : l].filter(Boolean).join(" ") });
  const { data, error } = useLoad(binance && visible ? () => pastCandles(binance, base[1], base[2], symbol!.listed) : null, `like:${binance}:${base[0]}`, MINUTES[base[1]]! * 60_000);
  const [record, setRecord] = useState<{ key: string; r: ReturnType<typeof likeRecord> } | null>(null), key = `${binance}:${base[0]}:${length}:${data?.length ?? 0}`;
  const found = useMemo(() => { if (!data || data.length < length * 10) return null; const r = readySeries(data.map((c) => c.close)); return { r, list: similar(r, data.length - 1, length, ahead, FOUND) }; }, [data, length, ahead]);
  // The record takes a moment: the page is drawn first.
  useEffect(() => { if (!found) return; const t = window.setTimeout(() => setRecord({ key, r: likeRecord(found.r, length, ahead, FOUND) }), 60); return () => window.clearTimeout(t); }, [found, key, length, ahead]);
  if (!symbol || !binance) return <p className="muted term-note">This page needs a market that Binance trades.</p>;
  const list = found?.list ?? [], ends = list.map((m) => m.after[ahead - 1]!), up = ends.filter((e) => e > 0).length, mid = (j: number) => { const v = list.map((m) => m.after[j]!).sort((a, b) => a - b); return v; }, r = record?.key === key ? record.r : undefined;
  const past = found && data ? Array.from({ length: length + 1 }, (_, k) => ({ x: k - length, y: (found.r.log[data.length - 1 - length + k]! - found.r.log[data.length - 1]!) * 100 })) : [], average = Array.from({ length: ahead }, (_, j) => ({ x: j + 1, y: ends.length ? mid(j).reduce((a, v) => a + v, 0) / list.length : 0 }));
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <span className="muted">out of {base[3]}</span>
      </>}><Choice label="Candles" value={base[0]} items={BASES.map((b) => [b[0], { "5M": "5m", "1H": "1h", "4H": "4h", "1D": "1D" }[b[0]]] as const)} onPick={(v) => go(v, String(length))} /><Choice label="Length" value={String(length)} items={LENGTHS.map((l) => [l as string, `${l} candles`] as const)} onPick={(v) => go(base[0], v)} /></WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        {!data && !error && <Loading what="candles" />}
        {data && !found && <p className="muted term-note">Too young for this search.</p>}
        {found && data && list.length > 0 && <>
          <p className="term-note" id={`like-verdict-${i}`} data-right={r?.right ?? ""} data-chance={r?.chance ?? ""}>After the {list.length} stretches most like the last {length} candles the price was higher {up} times out of {list.length} ({ahead} candles later).{" "}
            {r === undefined ? <span className="muted">Checking how good this method has been…</span> : r === null ? "There is too little history to check the method." : r.right > r.chance
              ? <><b>How good was the method?</b> It was right in <b>{percent(r.right * 100, 0)}</b> of {r.tries} past tries; luck reaches {percent(r.chance * 100, 0)}. Following it brought {pc(r.earned, 2)} per try, and one trade costs about {COST.toFixed(2)}%.</>
              : <><b>How good was the method?</b> It was right in <b>{percent(r.right * 100, 0)}</b> of {r.tries} past tries, no better than luck (which reaches {percent(r.chance * 100, 0)}). Do not read the lines as a forecast.</>}
            {r && <> <b>How far?</b> The lines end between {pc(Math.min(...ends), 1)} and {pc(Math.max(...ends), 1)}. In the past tries the price ended inside such a range {percent(r.inside * 100, 0)} of the time (an exact range reaches {percent(r.fair * 100, 0)}){r.inside > r.fair - 0.06 ? ": as a range it can be used." : ": too narrow to rely on."}</>}</p>
          <XYChart id={`like-chart-${i}`} title={`The last ${length} candles, and what followed the ${list.length} most similar stretches (percent, in swings of today)`} zero xText={(v) => v.toFixed(0)} yText={(v) => `${v.toFixed(1)}%`} marks={[{ x: 0, name: "now" }]}
            lines={[{ name: "Now", color: palette.text, points: past }, { name: "Average of what followed", color: COMPARE_COLORS[0]!, points: [{ x: 0, y: 0 }, ...average] }, ...list.map((m, k) => ({ name: k ? "" : "Each of them", color: rgba(palette.muted, 0.55), points: [{ x: 0, y: 0 }, ...m.after.map((v, j) => ({ x: j + 1, y: v }))] }))]} />
          <table id={`like-table-${i}`} className="term-table"><thead><tr><th>Ended on</th><th title="0 would be exactly the same shape">Difference in shape</th><th>After {ahead / 2} candles</th><th>After {ahead} candles</th></tr></thead>
            <tbody>{list.map((m) => <tr key={m.at}><th scope="row">{base[1] === "1d" ? formatDay(data[m.at]!.time) : formatFull(data[m.at]!.time, zone)}</th><td>{m.distance.toFixed(2)}</td><td className={side(m.after[ahead / 2 - 1]!)}>{pc(m.after[ahead / 2 - 1]!)}</td><td className={side(m.after[ahead - 1]!)}>{pc(m.after[ahead - 1]!)}</td></tr>)}</tbody></table>
          <p className="muted term-note">Compared is the shape of the way, measured in the swings of its own time; what followed is shown in swings of today. For the record the same search was made at {r ? r.tries : "many"} past moments, each with only the candles before it.</p></>}
      </div>
    </div>
  );
}

// ---- PAIR --------------------------------------------------------------------------------------------------------------------------------
const TERMS = [["HOURS", "Hourly, 180 days", "1h", 180 * 24, 168, 24], ["DAYS", "Daily, 3 years", "1d", 1095, 30, 10]] as const;
export function Pair({ i, page, meta, symbol, zone, visible }: ScreenProps) {
  const term = TERMS.find((t) => words(page.arg).includes(t[0])) ?? TERMS[0], other = second(meta, page.arg, page.symbol, TERMS.map((t) => t[0])), binance = symbol?.binance_symbol ?? null, [, , interval, count, window_, hold] = term;
  const { data, error } = useLoad(binance && visible ? async () => many(symbol!, other ? [other] : await relatives(meta, symbol!), interval, count) : null, `pair:${binance}:${other?.symbol ?? ""}:${term[0]}`, 1_800_000);
  const go = (o: string, t: string) => setPage(i, { arg: [o, t === "HOURS" ? "" : t].filter(Boolean).join(" ") });
  const views = useMemo(() => (data ? data.rows.flatMap(({ s, c }) => { const v = pairView(data.main, c, window_); return v ? [{ s, v }] : []; }).sort((a, b) => (a.v.first?.t ?? 0) - (b.v.first?.t ?? 0)) : []), [data, window_]);
  if (!symbol || !binance) return <p className="muted term-note">This page needs a market that Binance trades.</p>;
  const unit = interval === "1h" ? "hours" : "days", good = views.filter(({ v }) => (v.first?.t ?? 0) < BELONG).length;
  return (
    <div className="term-screen">
      <WindowTools><Choice label="Candles" value={term[0]} items={TERMS.map((t) => [t[0], t[1]] as const)} onPick={(v) => go(other?.symbol ?? "", v)} /><PickSecond id={`pair-with-${i}`} meta={meta} value={other} self={symbol.symbol} onPick={(s) => go(s, term[0])} /></WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        {!data && !error && <Loading what={other ? "both markets" : `${OTHERS + 1} markets`} />}
        {data && !other && <>
          <p className="term-note" id={`pair-verdict-${i}`} data-good={good}>{good ? <><b>{good} of {views.length}</b> markets belonged together with {symbol.symbol} in the first 60% of the time. By luck it would be about {(views.length * 0.05).toFixed(1)}, sometimes {luckyAtMost(views.length, 0.05)}.</> : <>None of these {views.length} markets belonged together with {symbol.symbol} in the first 60% of the time.</>} {good > 0 && `${views.filter(({ v }) => (v.first?.t ?? 0) < BELONG && (v.rest?.t ?? 0) < RETURNS).length} of them still did in the unseen rest.`}</p>
          <table id={`pair-table-${i}`} className="term-table">
            <thead><tr><th>Market</th><th className="wide name-col">Name</th><th title="Correlation of the changes">Moves alike</th><th title={`How much the price of ${symbol.symbol} moved for 1 % of this market, in the first part`}>Weight</th><th title={`Below ${BELONG} the distance came back more than it does between two unrelated prices`}>Comes back?</th><th title="Until half of a distance is gone">Half-way back in</th><th title={`The same weight in the last 40 % of the time; below ${RETURNS} it still came back`}>In the unseen part</th><th title="Distance now, in standard deviations">Now</th></tr></thead>
            <tbody>{views.map(({ s, v }) => { const now = v.z[v.z.length - 1], ok = (v.first?.t ?? 0) < BELONG, still = (v.rest?.t ?? 0) < RETURNS; return (
              <tr key={s.symbol} data-market={s.symbol} onClick={() => go(s.symbol, term[0])} style={{ cursor: "pointer" }}><th scope="row">{s.symbol}</th><td className="wide name-col muted">{coinName(s)}</td><td>{v.link?.toFixed(2) ?? "–"}</td><td>{v.beta.toFixed(2)}</td><td className={ok ? "up" : ""}>{ok ? "yes" : "no"} <span className="muted">({v.first?.t.toFixed(1) ?? "–"})</span></td><td>{v.first?.half ? `${v.first.half.toFixed(0)} ${unit}` : "–"}</td><td className={ok && still ? "up" : ""}>{still ? "yes" : "no"} <span className="muted">({v.rest?.t.toFixed(1) ?? "–"})</span></td><td>{now == null ? "–" : `${now >= 0 ? "+" : "−"}${Math.abs(now).toFixed(1)}`}</td></tr>); })}</tbody></table>
          <p className="muted term-note">Moving alike is not belonging together: two markets can rise on the same days and still drift apart for ever. Click one to see the distance and what its way back would have paid.</p></>}
        {data && other && views[0] && <PairChart i={i} v={views[0].v} a={symbol} b={other} hold={hold} window_={window_} unit={unit} zone={zone} dates={interval === "1d"} />}
        {data && other && !views.length && <p className="muted term-note">Too few common candles.</p>}
      </div>
    </div>
  );
}
function PairChart({ i, v, a, b, hold, window_, unit, zone, dates }: { i: number; v: PairView; a: SymbolInfo; b: SymbolInfo; hold: number; window_: number; unit: string; zone: Zone; dates: boolean }) {
  const tests = useMemo(() => pairTests(v, hold), [v, hold]), now = v.z[v.z.length - 1], ok = (v.first?.t ?? 0) < BELONG, still = (v.rest?.t ?? 0) < RETURNS, at = (t: number) => (dates ? formatDay(t) : formatFull(t, zone));
  const noon = dates ? 43_200 : 0, z = useMemo(() => [{ name: "Distance", color: COMPARE_COLORS[0]!, points: v.times.flatMap((time, k) => (v.z[k] === null ? [] : [{ time: time + noon, value: v.z[k]! }])) }, ...[2, -2].map((l) => ({ name: l > 0 ? "2 deviations" : "", color: rgba(palette.muted, 0.7), points: v.times.flatMap((time, k) => (v.z[k] === null ? [] : [{ time: time + noon, value: l }])) }))], [v, noon]);
  const gap = useMemo(() => [{ name: "Gap", color: COMPARE_COLORS[1]!, points: v.times.map((time, k) => ({ time: time + noon, value: v.gap[k]! })) }], [v, noon]), started = useRef(0);
  started.current = v.times[v.cut]!;
  return (
    <>
      <p className="term-note" id={`pair-verdict-${i}`} data-t={v.first?.t ?? ""}>{ok && still ? <><b>They belonged together, also in the unseen part.</b></> : ok ? <><b>They belonged together until {at(v.times[v.cut]!)}, not afterwards.</b> That is the usual end of such a pair.</> : <><b>They do not belong together.</b> The distance wanders as it does between two unrelated prices.</>}{" "}
        For 1 dollar of {a.symbol} the pair holds {Math.abs(v.beta).toFixed(2)} dollars of {b.symbol} on the other side.{v.first?.half ? <> Half of a distance was gone after about {v.first.half.toFixed(0)} {unit}.</> : ""} Now the distance is <b>{now == null ? "–" : `${now >= 0 ? "+" : "−"}${Math.abs(now).toFixed(1)}`}</b> deviations{now != null && Math.abs(now) >= 2 ? `: ${now > 0 ? a.symbol : b.symbol} is dear against the other` : ""}.</p>
      <LinesChart id={`pair-z-${i}`} title={`Distance in standard deviations of the last ${window_} ${unit}`} lines={z} zone={zone} level={0} precision={1} dates={dates} />
      <LinesChart id={`pair-gap-${i}`} title={`${a.symbol} against ${v.beta.toFixed(2)} × ${b.symbol}, percent; weights from the time before ${at(v.times[v.cut]!)}`} lines={gap} zone={zone} level={0} precision={1} dates={dates} />
      <h4 className="edge-head">When the distance reached …, and both were closed {hold} {unit} later</h4>
      <table id={`pair-tests-${i}`} className="term-table">
        <thead><tr><th>Deviations</th><th>Times</th><th>Came closer</th><th>Average</th><th>Unseen: times</th><th>Came closer</th><th>Average</th><th>Left after costs</th></tr></thead>
        <tbody>{tests.map((t) => <tr key={t.from}><th scope="row">{t.from}</th>{[t.first, t.rest].map((s, k) => (s ? [<td key={`${k}n`}>{s.count}</td>, <td key={`${k}r`}>{percent(s.right * 100, 0)}</td>, <td key={`${k}m`} className={Math.abs(s.mean) > 2 * s.error ? side(s.mean) : ""} title={`Could be ${pc(s.mean - 2 * s.error)} to ${pc(s.mean + 2 * s.error)}`}>{pc(s.mean)}</td>] : [<td key={`${k}n`} colSpan={3} className="muted">fewer than 5 times</td>]))}<td className={t.rest ? side(t.rest.mean - COST) : ""}>{t.rest ? pc(t.rest.mean - COST) : "–"}</td></tr>)}</tbody></table>
      <p className="muted term-note">Per dollar of both positions together. The dearer one is sold and the cheaper one bought at the next candle. Costs: {COST.toFixed(2)}% (fees and slippage of both, in and out); funding is not in it. A distance that keeps growing has no limit: such a pair needs a stop of its own.</p>
    </>
  );
}
