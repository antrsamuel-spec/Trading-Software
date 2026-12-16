/** The world economy (D-126): ECON all countries, COUN one, ECST US figures, GC yield curves, FX currencies. */
import { useMemo, useState } from "react";

import { countdown, officialEvents } from "../calendar/events";
import { CurveChart } from "../components/CurveChart";
import { LinesChart } from "../components/LinesChart";
import { COUNTRIES, findCountry, MAJOR, type Country } from "../economy/countries";
import { earlier, FIGURES, figureText, figureValues, rateText, type Figure } from "../economy/figures";
import { cross, crossChange, curveAt, DAY, dayText, monthText, quarterText, ratesAt, spread, steps, valueAt, yieldOf, type Curve, type Point } from "../economy/measures";
import { allInflation, allRates, allStrength, currencies, debtOf, euroCurve, figures, housesOf, inflationOf, loadedAt, rateOf, strengthOf, usCurve, type Release } from "../economy/sources";
import { COMPARE_COLORS } from "../theme";
import { FN } from "./functions";
import { side, useLoad, type ScreenProps } from "./parts";
import { runIn, setPage } from "./store";

const HOUR = 3_600_000;
const last = (s: readonly Point[] | null | undefined): Point | null => (s?.length ? s[s.length - 1]! : null);
/** The sign belongs to the rounded number: no "−0.0". */
const signed = (v: number, digits = 2, plus = "+"): string => { const t = Math.abs(v).toFixed(digits); return `${Number(t) === 0 ? "" : v > 0 ? plus : "−"}${t}`; };
const num = (v: number | null | undefined, digits = 1): string => (v == null ? "–" : `${signed(v, digits, "")} %`);
const share = (v: number | null, digits = 2): string => (v === null ? "–" : `${signed(v * 100, digits)} %`);
const yearChange = (s: readonly Point[] | null | undefined): number | null => {
  const now = last(s), then = s && now ? valueAt(s, now.time - 365 * DAY) : null;
  return now && then && now.time - then.time < 400 * DAY ? now.value / then.value - 1 : null;
};
/** The next decision of a central bank whose dates are in the calendar. */
const nextDecision = (c: Country, now: number) => (c.events ? officialEvents().find((e) => new RegExp(`^${c.events}\\d`).test(e.id) && e.t > now) : undefined);
const daysTo = (t: number, now: number) => { const d = Math.floor((t - now) / 86_400_000); return d < 1 ? `${countdown(t - now).slice(0, 5)} h` : `${d} day${d === 1 ? "" : "s"}`; };
const Source = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
const Choice = ({ label, value, options, onPick }: { label: string; value: string; options: [string, string][]; onPick: (v: string) => void }) => (
  <div className="timeframes" role="group" aria-label={label}>{options.map(([id, text]) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onPick(id)}>{text}</button>)}</div>
);

interface Sort<K> { by: K; down: boolean }
const order = (s: Sort<unknown>, a: number | null, b: number | null) => (a === null ? (b === null ? 0 : 1) : b === null ? -1 : s.down ? b - a : a - b);
/** A column title that sorts; a second click turns the order around. */
function Head<K extends string>({ sort, set, by, title, children }: { sort: Sort<K>; set: (s: Sort<K>) => void; by: K; title?: string; children: React.ReactNode }) {
  const on = sort.by === by;
  return (
    <th title={title} aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined}>
      <button type="button" className="link" data-sort={by} onClick={() => set({ by, down: on ? !sort.down : true })}>{children}{on ? (sort.down ? " ↓" : " ↑") : ""}</button></th>
  );
}

// ---- ECON ----------------------------------------------------------------------------------------

/** A key rate older than this is not presented as the rate of now. */
const OLD = 90 * DAY;
type WorldKey = "size" | "rate" | "change" | "inflation" | "real" | "strength";

/** ECON: every economy in one line. */
export function World({ i, page, visible }: ScreenProps) {
  const all = page.arg.trim().toUpperCase() === "ALL", now = Date.now();
  const rates = useLoad(visible ? allRates : null, "econ-rates", HOUR), inflation = useLoad(visible ? allInflation : null, "econ-cpi", HOUR), strength = useLoad(visible ? allStrength : null, "econ-eer", HOUR);
  const [sort, set] = useState<Sort<WorldKey>>({ by: "size", down: true }), head = { sort, set };
  const list = useMemo(() => COUNTRIES.filter((c) => !c.euro && (all || MAJOR.has(c.code))).map((c, n) => {
    const s = rates.data?.get(c.code) ?? [], rate = last(s), price = last(inflation.data?.get(c.code)), old = !!rate && Date.now() / 1000 - rate.time > OLD;
    const change = steps(s).pop() ?? null, real = rate && price && !old ? rate.value - price.value : null, strong = yearChange(strength.data?.get(c.code));
    const keys: Record<WorldKey, number | null> = { size: -n, rate: rate?.value ?? null, change: change?.time ?? null, inflation: price?.value ?? null, real, strength: strong };
    return { c, rate, old, change, price, real, strong, keys };
  }), [rates.data, inflation.data, strength.data, all]);
  const sorted = [...list].sort((a, b) => order(sort, a.keys[sort.by], b.keys[sort.by]));
  const error = rates.error ?? inflation.error ?? strength.error, newest = Math.max(0, ...list.map((r) => r.rate?.time ?? 0));
  return (
    <div className="term-screen">
      <div className="term-tools">
        <Choice label="Countries" value={all ? "ALL" : ""} options={[["", "Largest"], ["ALL", "All"]]} onPick={(v) => setPage(i, { arg: v })} />
        <span className="muted">{newest ? `Rates up to ${dayText(newest)}` : "Loading…"}</span>
      </div>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        <table className="term-table">
          <thead><tr><Head {...head} by="size">Economy</Head><Head {...head} by="rate" title="The rate with which the central bank steers all others">Key rate</Head><Head {...head} by="change">Last change</Head>
            <Head {...head} by="inflation" title="Consumer prices compared with a year before">Inflation</Head><Head {...head} by="real" title="Key rate minus inflation. Below zero, savings lose value.">Rate − inflation</Head>
            <Head {...head} by="strength" title="The currency against those of its trading partners, over a year">Currency, 1 year</Head><th>Next decision</th></tr></thead>
          <tbody>{sorted.map((r) => {
            const next = nextDecision(r.c, now);
            return (
              <tr key={r.c.code} data-country={r.c.code} onClick={() => runIn(i, { symbol: null, fn: FN("COUN"), arg: r.c.code })}>
                <th scope="row"><button type="button" className="link" title={r.c.bank}>{r.c.name}</button></th>
                <td className={r.old ? "muted" : ""} title={r.rate ? `${r.c.bank}, ${dayText(r.rate.time)}` : undefined}>{r.rate ? rateText(r.rate.value) : "–"}{r.rate && r.old && <small> ({monthText(r.rate.time)})</small>}</td>
                <td>{r.change ? <><span className={side(r.change.to - r.change.from)}>{signed(r.change.to - r.change.from)}</span> <small>{dayText(r.change.time)}</small></> : r.rate ? <small>none for 3 years</small> : "–"}</td>
                <td>{r.price ? <>{num(r.price.value)} <small>{monthText(r.price.time)}</small></> : "–"}</td><td>{num(r.real)}</td><td className={side(r.strong)}>{r.strong === null ? "–" : share(r.strong, 1)}</td>
                <td className="muted">{next ? `in ${daysTo(next.t, now)}` : ""}</td>
              </tr>
            );
          })}</tbody>
        </table>
        <p className="muted term-note">Source: <Source href="https://data.bis.org">BIS</Source> (central banks and statistics offices). New rates arrive here a few days after a decision; the calendar (ECO) has the dates.
          The US rate is the middle of the Fed's range. Click a line for the country's page. Not trading advice.</p>
      </div>
    </div>
  );
}

// ---- COUN ----------------------------------------------------------------------------------------

const YEARS: [string, string][] = [["3Y", "3 years"], ["10Y", "10 years"], ["25Y", "25 years"]];

/** COUN: one economy on one page. */
export function CountryPage({ i, page, zone, visible }: ScreenProps) {
  const words = page.arg.trim().split(/\s+/).filter(Boolean), span = YEARS.find(([id]) => words.some((w) => w.toUpperCase() === id))?.[0] ?? "10Y";
  const asked = words.filter((w) => w.toUpperCase() !== span).join(" "), c = asked ? findCountry(asked) : COUNTRIES[0]!;
  const code = c?.code ?? "", area = c?.euro ? "XM" : code, years = parseInt(span), on = visible && !!c, now = Date.now();
  const rate = useLoad(on ? () => rateOf(area, years) : null, `coun-rate:${area}:${years}`), price = useLoad(on ? () => inflationOf(code, years) : null, `coun-cpi:${code}:${years}`);
  const strength = useLoad(on ? () => strengthOf(code, years) : null, `coun-eer:${code}:${years}`), debt = useLoad(on ? () => debtOf(code) : null, `coun-debt:${code}`), houses = useLoad(on ? () => housesOf(code) : null, `coun-house:${code}`);
  const lines = useMemo(() => [{ name: "Key rate", color: COMPARE_COLORS[0]!, points: rate.data ?? [] }, { name: "Inflation", color: COMPARE_COLORS[1]!, points: price.data ?? [] }].filter((l) => l.points.length), [rate.data, price.data]);
  const money = useMemo(() => [{ name: "Strength", color: COMPARE_COLORS[0]!, points: strength.data ?? [] }], [strength.data]);
  const changes = useMemo(() => steps(rate.data ?? []).reverse(), [rate.data]);
  if (!c) return <div className="term-screen"><p className="muted term-note">No economy here is called "{asked}". Try COUN JAPAN, COUN EU, or ECON ALL for the list.</p></div>;
  const r = last(rate.data), p = last(price.data), g = last(debt.data?.get("G")), h = last(debt.data?.get("H")), home = last(houses.data), next = nextDecision(c.euro ? COUNTRIES[1]! : c, now), year = yearChange(strength.data);
  const error = [rate, price, strength, debt, houses].find((x) => x.error)?.error, old = !!r && now / 1000 - r.time > OLD, none = (x: { ready: boolean }) => (x.ready ? "–" : "…");
  return (
    <div className="term-screen">
      <div className="term-tools">
        <label>Economy <select id={`coun-${i}`} value={c.code} onChange={(e) => setPage(i, { arg: `${e.target.value} ${span}` })}>{[...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name)).map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}</select></label>
        <Choice label="Period" value={span} options={YEARS} onPick={(v) => setPage(i, { arg: `${c.code} ${v}` })} />
        <span className="muted">{c.bank}</span>
      </div>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll des">
        <dl className="des-facts coun-facts">
          <div><dt>Key rate</dt><dd>{r ? rateText(r.value) : none(rate)} <small>{r && dayText(r.time)}</small></dd></div>
          <div><dt>Last change</dt><dd>{changes[0] ? <>{signed(changes[0].to - changes[0].from)} <small>{dayText(changes[0].time)}</small></> : r ? "none in this period" : none(rate)}</dd></div>
          <div><dt>Inflation</dt><dd>{p ? num(p.value) : none(price)} <small>{p && monthText(p.time)}</small></dd></div>
          <div><dt title="Below zero, savings lose value">Key rate minus inflation</dt><dd>{r && p && !old ? num(r.value - p.value) : "–"}</dd></div>
          <div><dt title="As a share of what the country produces in a year">Government debt / output</dt><dd>{g ? num(g.value, 0) : none(debt)} <small>{g && quarterText(g.time)}</small></dd></div>
          <div><dt title="As a share of what the country produces in a year">Household debt / output</dt><dd>{h ? num(h.value, 0) : none(debt)} <small>{h && quarterText(h.time)}</small></dd></div>
          <div><dt title="Compared with a year before, with inflation taken out">House prices, real</dt><dd className={side(home?.value)}>{home ? `${signed(home.value, 1)} %` : none(houses)} <small>{home && quarterText(home.time)}</small></dd></div>
          <div><dt title="Against the currencies of its trading partners">{c.currency}, over a year</dt><dd className={side(year)}>{year === null ? none(strength) : share(year, 1)}</dd></div>
          {next && <div><dt>Next decision</dt><dd>{dayText(next.t / 1000)} <small>in {daysTo(next.t, now)}</small></dd></div>}
        </dl>
        {lines.length > 0 && <LinesChart id={`coun-rates-${i}`} title="Key rate and inflation, percent" lines={lines} zone={zone} level={0} dates />}
        {changes.length > 0 && (
          <details className="des-more"><summary>Every change of the key rate in this period ({changes.length})</summary>
            <table className="term-table"><thead><tr><th>From</th><th>Change</th><th>Before</th><th>After</th></tr></thead>
              <tbody>{changes.map((s) => <tr key={s.time}><th scope="row">{dayText(s.time)}</th><td className={side(s.to - s.from)}>{signed(s.to - s.from)}</td><td>{rateText(s.from)}</td><td>{rateText(s.to)}</td></tr>)}</tbody></table></details>
        )}
        {(strength.data?.length ?? 0) > 1 && <LinesChart id={`coun-strength-${i}`} title={`${c.currency} against the currencies of its trading partners (2020 = 100)`} lines={money} zone={zone} dates />}
        <p className="muted term-note">{c.euro ? `${c.name} uses the euro; its key rate is that of the European Central Bank. ` : ""}Up in the second chart means a stronger currency. Source: <Source href="https://data.bis.org">BIS</Source>.
          Economic growth is not included, and unemployment only for the US (ECST): no source we checked clearly allowed it.</p>
      </div>
    </div>
  );
}

// ---- ECST ----------------------------------------------------------------------------------------

/** ECST: the US figures that move markets most, with their history. */
export function UsFigures({ i, page, zone, visible }: ScreenProps) {
  const id = page.arg.trim().toUpperCase(), chosen = FIGURES.find((f) => f.id === id) ?? FIGURES[0]!, now = Date.now();
  const cpi = useLoad(visible ? () => figures("cpi") : null, "ecst-cpi", HOUR / 4), jobs = useLoad(visible ? () => figures("jobs") : null, "ecst-jobs", HOUR / 4), ppi = useLoad(visible ? () => figures("ppi") : null, "ecst-ppi", HOUR / 4);
  const load = { cpi, jobs, ppi }, error = cpi.error ?? jobs.error ?? ppi.error, data = load[chosen.release].data, got = loadedAt(chosen.release);
  const values = (f: Figure) => { const d = load[f.release].data; return d ? figureValues(f, d) : []; };
  const lines = useMemo(() => [{ name: chosen.name, color: COMPARE_COLORS[0]!, points: data ? figureValues(chosen, data) : [] }], [chosen, data]);
  const next = (r: Release) => officialEvents().find((e) => e.id.startsWith(`${r}-`) && e.t > now);
  return (
    <div className="term-screen">
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        <table className="term-table">
          <thead><tr><th>United States</th><th>Month</th><th>Newest</th><th>Before</th><th>A year ago</th><th>Next</th></tr></thead>
          <tbody>{FIGURES.map((f) => {
            const s = values(f), p = last(s), old = earlier(s, s.length - 1), n = next(f.release), ago = p && valueAt(s, p.time - 360 * DAY);
            return (
              <tr key={f.id} data-figure={f.id} className={f.id === chosen.id ? "on" : ""} title={f.about} onClick={() => setPage(i, { arg: f.id })}>
                <th scope="row"><button type="button" className="link">{f.name}</button></th><td className="muted">{p ? monthText(p.time) : none(load[f.release].ready)}</td><td><b>{figureText(f, p?.value)}</b></td>
                <td>{figureText(f, old?.value)}{old?.month && <small> {old.month}</small>}</td><td>{figureText(f, ago && p && p.time - ago.time < 375 * DAY ? ago.value : null)}</td><td className="muted">{n ? `in ${daysTo(n.t, now)}` : ""}</td>
              </tr>
            );
          })}</tbody>
        </table>
        {lines[0]!.points.length > 1 && <LinesChart id={`ecst-chart-${i}`} title={`${chosen.name}${chosen.unit === "jobs" ? ", thousands" : ", percent"}`} lines={lines} zone={zone} precision={chosen.digits} level={chosen.unit === "jobs" || chosen.id === "CPIM" ? 0 : undefined} dates />}
        <p className="muted term-note">{chosen.about} Where a month or its comparison was never published (October 2025), it is left out.
          Source: <Source href="https://www.bls.gov">US Bureau of Labor Statistics</Source>{got ? `, retrieved ${dayText(got / 1000)}` : ""}; changes calculated here. BLS.gov cannot vouch for the data or analyses derived from these data after the data have been retrieved from BLS.gov.
          What experts expected is not included: such forecasts are sold, not given away.</p>
      </div>
    </div>
  );
}
const none = (ready: boolean) => (ready ? "–" : "…");

// ---- GC ------------------------------------------------------------------------------------------

const AREAS: [string, string][] = [["US", "United States"], ["EU", "Euro area"], ["BOTH", "Both"]];
const areaOf = (arg: string) => { const a = arg.trim().toUpperCase(); return a === "BOTH" ? "BOTH" : findCountry(a)?.currency === "EUR" ? "EU" : "US"; };
const newest = (c: Curve) => c.days[c.days.length - 1]!;
const [FIRST, SECOND, THIRD] = COMPARE_COLORS as [string, string, string];

function curveLine(c: Curve, t: number, color: string, name?: string) {
  const d = curveAt(c, t);
  return d ? [{ name: name ?? dayText(d.time), color, points: c.maturities.flatMap((m, k) => { const value = d.values[k]; return value == null ? [] : [{ years: m.years, label: m.label, value }]; }) }] : [];
}

function CurveTable({ c, name }: { c: Curve; name: string }) {
  const d = newest(c), then = [c.days[c.days.length - 2] ?? null, curveAt(c, d.time - 30 * DAY), curveAt(c, d.time - 365 * DAY)];
  return (
    <table className="term-table" data-curve={name}>
      <thead><tr><th>{name}, {dayText(d.time)}</th><th>Yield</th><th>1 day</th><th>30 days</th><th>1 year</th></tr></thead>
      <tbody>{c.maturities.map((m, k) => {
        const v = d.values[k];
        return v == null ? null : (
          <tr key={m.label}><th scope="row">{m.label}</th><td>{v.toFixed(2)} %</td>
            {then.map((x, n) => { const before = yieldOf(c, x, m.years), diff = before === null ? null : Math.round((v - before) * 100) / 100; return <td key={n} className={side(diff)}>{diff === null ? "–" : signed(diff)}</td>; })}</tr>
        );
      })}</tbody>
    </table>
  );
}

/** GC: what governments pay for loans of different length. */
export function YieldCurves({ i, page, zone, visible }: ScreenProps) {
  const area = areaOf(page.arg), us = useLoad(visible && area !== "EU" ? usCurve : null, "gc-us", HOUR / 2), eu = useLoad(visible && area !== "US" ? euroCurve : null, "gc-eu", 6 * HOUR);
  const a = area === "EU" ? null : us.data, b = area === "US" ? null : eu.data;
  const shown = useMemo(() => {
    if (area === "BOTH") return [...(a ? curveLine(a, newest(a).time, FIRST, "United States") : []), ...(b ? curveLine(b, newest(b).time, SECOND, "Euro area") : [])];
    const c = a ?? b;
    return c ? [...curveLine(c, newest(c).time, FIRST), ...curveLine(c, newest(c).time - 30 * DAY, SECOND), ...curveLine(c, newest(c).time - 365 * DAY, THIRD)] : [];
  }, [area, a, b]);
  const gaps = useMemo(() => [...(a ? [{ name: "United States", color: FIRST, points: spread(a, 10, 2) }] : []), ...(b ? [{ name: "Euro area", color: a || area === "BOTH" ? SECOND : FIRST, points: spread(b, 10, 2) }] : [])]
    // Side by side, both lines cover the same time.
    .map((g) => (area === "BOTH" && b ? { ...g, points: g.points.filter((p) => p.time >= b.days[0]!.time) } : g)).filter((g) => g.points.length > 1), [area, a, b]);
  const waiting = (area !== "EU" && !us.ready) || (area !== "US" && !eu.ready);
  return (
    <div className="term-screen">
      <div className="term-tools">
        <Choice label="Area" value={area} options={AREAS} onPick={(v) => setPage(i, { arg: v })} />
        {gaps.map((g) => { const v = last(g.points)!.value; return <span key={g.name} className="muted" data-gap={g.name}>{area === "BOTH" ? `${g.name}: ` : ""}10 years {v < 0 ? "below" : "above"} 2 years by <b>{Math.abs(v).toFixed(2)}</b></span>; })}
      </div>
      {[area !== "EU" && us.error, area !== "US" && eu.error].filter(Boolean).map((e) => <div key={String(e)} className="banner" role="alert">{e}</div>)}
      <div className="term-scroll">
        {shown.length > 0 && <CurveChart id={`gc-curve-${i}`} title="Yield by length of the loan, percent" lines={shown} />}
        {gaps.length > 0 && <LinesChart id={`gc-gap-${i}`} title="10 years minus 2 years, percentage points" lines={gaps} zone={zone} level={0} dates />}
        {waiting && <p className="muted term-note">Loading…{area !== "US" ? " The European Central Bank's server often needs half a minute." : ""}</p>}
        {a && <CurveTable c={a} name="United States" />}
        {b && <CurveTable c={b} name="Euro area" />}
        <p className="muted term-note">Finished days only; changes in percentage points. {area !== "EU" && <>US: <Source href="https://home.treasury.gov">US Treasury</Source>, par yields. </>}
          {area !== "US" && <>Euro area: <Source href="https://data.ecb.europa.eu">ECB</Source>, spot yields of government bonds with the best rating. </>}{area === "BOTH" ? "The two are calculated a little differently." : ""}</p>
      </div>
    </div>
  );
}

// ---- FX ------------------------------------------------------------------------------------------

const MAIN = ["USD", "EUR", "JPY", "GBP", "CNY", "CHF", "CAD", "AUD"];
const names = new Intl.DisplayNames(["en"], { type: "currency" });
const rate = (v: number | null): string => (v === null ? "–" : v >= 1000 ? v.toLocaleString("en-US", { maximumFractionDigits: 0 }) : v >= 10 ? v.toFixed(2) : v >= 0.01 ? v.toFixed(4) : v.toPrecision(3));
type FxKey = "name" | "day" | "month" | "year";

/** FX: exchange rates of the day, and one pair over time. "FX EUR JPY 5Y", "FX MATRIX". */
export function Currencies({ i, page, zone, visible }: ScreenProps) {
  const words = page.arg.toUpperCase().split(/[\s/]+/).filter(Boolean), five = words.includes("5Y"), matrix = words.includes("MATRIX");
  const { data, error } = useLoad(visible ? () => currencies(five ? 5 : 1) : null, `fx:${five}`, HOUR / 2);
  const [sort, set] = useState<Sort<FxKey>>({ by: "name", down: true }), head = { sort, set };
  const now = data?.[data.length - 1] ?? null, all = useMemo(() => {
    const got = ["USD", ...Object.keys(now?.rates ?? {})];
    return [...MAIN.filter((x) => got.includes(x)), ...got.filter((x) => !MAIN.includes(x)).sort()];
  }, [now]);
  const picked = words.map((w) => (all.includes(w) ? w : findCountry(w)?.currency)).filter((w): w is string => !!w && all.includes(w));
  const base = picked[0] ?? "USD", quote = picked[1] && picked[1] !== base ? picked[1] : base === "EUR" ? "USD" : "EUR";
  const go = (b: string, q: string, o: { five?: boolean; matrix?: boolean } = {}) => setPage(i, { arg: [b, q, (o.five ?? five) && "5Y", (o.matrix ?? matrix) && "MATRIX"].filter(Boolean).join(" ") });
  const line = useMemo(() => [{ name: `${base}/${quote}`, color: FIRST, points: (data ?? []).flatMap((d) => { const value = cross(d, base, quote); return value === null ? [] : [{ time: d.time, value }]; }) }], [data, base, quote]);
  const back = (days: number) => (data && now ? ratesAt(data, now.time - days * DAY) : null), then = { day: data?.[data.length - 2] ?? null, month: back(30), year: back(365) };
  const change = (a: string, b: string, k: "day" | "month" | "year") => crossChange(then[k], now, a, b);
  const list = all.filter((x) => x !== base), by = sort.by;
  const sorted = by === "name" ? (sort.down ? list : [...list].reverse()) : [...list].sort((a, b) => order(sort, change(a, base, by), change(b, base, by)));
  const level = cross(now, base, quote) ?? 1;
  return (
    <div className="term-screen">
      <div className="term-tools">
        <label>Currency <select id={`fx-base-${i}`} value={base} onChange={(e) => go(e.target.value, e.target.value === quote ? base : quote)}>{all.map((x) => <option key={x} value={x}>{x} {names.of(x)}</option>)}</select></label>
        <Choice label="Period" value={five ? "5Y" : "1Y"} options={[["1Y", "1 year"], ["5Y", "5 years"]]} onPick={(v) => go(base, quote, { five: v === "5Y" })} />
        <Choice label="View" value={matrix ? "M" : "L"} options={[["L", "List"], ["M", "Matrix"]]} onPick={(v) => go(base, quote, { matrix: v === "M" })} />
        {now && <span className="muted">Rates of {dayText(now.time)}</span>}
      </div>
      {error && <div className="banner" role="alert">{error}</div>}
      {!data && !error && <p className="muted term-note">Loading…</p>}
      {data && now && (
        <div className="term-scroll">
          <LinesChart id={`fx-chart-${i}`} title={`How many ${quote} for 1 ${base}`} lines={line} zone={zone} precision={level >= 1000 ? 0 : level >= 10 ? 2 : level >= 0.01 ? 4 : 6} dates />
          {matrix ? (
            <table className="term-table corr fx">
              <thead><tr><th>1 of … buys</th>{MAIN.map((q) => <th key={q}>{q}</th>)}</tr></thead>
              <tbody>{MAIN.map((b) => <tr key={b}><th scope="row">{b}</th>{MAIN.map((q) => (b === q ? <td key={q} className="same" /> : (
                <td key={q}><button type="button" data-pair={`${b}-${q}`} aria-pressed={b === base && q === quote} title={`Show ${b}/${q}; ${share(change(b, q, "day"))} in a day`} onClick={() => go(b, q)}>{rate(cross(now, b, q))}</button></td>)))}</tr>)}</tbody>
            </table>
          ) : (
            <table className="term-table">
              <thead><tr><Head {...head} by="name">Currency</Head><th>1 {base} buys</th><th>Costs in {base}</th><Head {...head} by="day" title={`Above zero: it got stronger against ${base}`}>1 day</Head><Head {...head} by="month">30 days</Head><Head {...head} by="year">1 year</Head></tr></thead>
              <tbody>{sorted.map((x) => (
                <tr key={x} data-currency={x} className={x === quote ? "on" : ""} onClick={() => go(base, x)}>
                  <th scope="row"><button type="button" className="link">{x}</button> <small>{names.of(x)}</small></th><td>{rate(cross(now, base, x))}</td><td>{rate(cross(now, x, base))}</td>
                  {(["day", "month", "year"] as const).map((k) => { const v = change(x, base, k); return <td key={k} className={side(v)}>{v === null ? "–" : share(v)}</td>; })}
                </tr>
              ))}</tbody>
            </table>
          )}
          <p className="muted term-note">One reference rate per banking day, set by the European Central Bank around 14:15 in Frankfurt and published around 16:00; not live, and not a price at which you could trade.
            Loaded from <Source href="https://frankfurter.dev">Frankfurter</Source>.{matrix ? "" : ` Changes show the listed currency against ${base}.`}</p>
        </div>
      )}
    </div>
  );
}
