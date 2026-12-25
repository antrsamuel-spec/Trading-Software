/** The world economy (D-126): ECON all countries, COUN one, FX currencies. */
import { useMemo, useState } from "react";

import { LinesChart } from "../components/LinesChart";
import { Spark } from "../components/Spark";
import { COUNTRIES, findCountry, MAJOR } from "../economy/countries";
import { movesOf } from "../economy/curves";
import { rateText } from "../economy/figures";
import { cross, crossChange, DAY, dayText, monthText, quarterText, ratesAt, steps } from "../economy/measures";
import { allInflation, allRates, allStrength, currencies, debtOf, housesOf, inflationOf, rateOf, strengthOf } from "../economy/sources";
import { COMPARE_COLORS, palette, rgba } from "../theme";
import { Choice, daysTo, Head, HOUR, last, MoveCells, nextDecision, num, order, RangeCell, share, signed, Source, SPAN_NAMES, yearChange, type Sort, type Span } from "./economyParts";
import { FN } from "./functions";
import { side, useLoad, type ScreenProps } from "./parts";
import { runIn, setPage } from "./store";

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
        <span className="muted">{newest ? `Rates up to ${dayText(newest)}` : error ? "" : "Loading…"}</span>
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
          Economic growth and unemployment are there only for the US (ECST): no source we checked clearly allowed them for every country.</p>
      </div>
    </div>
  );
}

// ---- FX ------------------------------------------------------------------------------------------

const MAIN = ["USD", "EUR", "JPY", "GBP", "CNY", "CHF", "CAD", "AUD"];
const names = new Intl.DisplayNames(["en"], { type: "currency" });
const rate = (v: number | null): string => (v === null ? "–" : v >= 1000 ? v.toLocaleString("en-US", { maximumFractionDigits: 0 }) : v >= 10 ? v.toFixed(2) : v >= 0.01 ? v.toFixed(4) : v.toPrecision(3));
type FxKey = "name" | Span;
const FX_SPANS: Span[] = ["day", "week", "month", "quarter", "year"];
/** What the matrix shows: rates, or how much the row's currency rose against the column's. */
const CELLS: [string, string, Span | null][] = [["RATE", "Rates", null], ["1D", "1 day", "day"], ["1W", "1 week", "week"], ["1M", "1 month", "month"], ["3M", "3 months", "quarter"]];

/** Every currency against the seven others, strongest first: the average of its changes. */
export function strengths(change: (a: string, b: string) => number | null, list: readonly string[]): { name: string; mean: number }[] {
  return list.flatMap((name) => { const v = list.flatMap((o) => (o === name ? [] : change(name, o) ?? [])); return v.length ? [{ name, mean: v.reduce((a, b) => a + b, 0) / v.length }] : []; }).sort((a, b) => b.mean - a.mean);
}

/** FX: exchange rates of the day, and one pair over time. "FX EUR JPY 5Y", "FX MATRIX", "FX MATRIX 1M". */
export function Currencies({ i, page, zone, visible }: ScreenProps) {
  const words = page.arg.toUpperCase().split(/[\s/]+/).filter(Boolean), five = words.includes("5Y"), matrix = words.includes("MATRIX"), cells = CELLS.find((c) => words.includes(c[0])) ?? CELLS[0]!;
  const { data, error } = useLoad(visible ? () => currencies(five ? 5 : 1) : null, `fx:${five}`, HOUR / 2);
  const [sort, set] = useState<Sort<FxKey>>({ by: "name", down: true }), head = { sort, set };
  const now = data?.[data.length - 1] ?? null, all = useMemo(() => {
    const got = ["USD", ...Object.keys(now?.rates ?? {})];
    return [...MAIN.filter((x) => got.includes(x)), ...got.filter((x) => !MAIN.includes(x)).sort()];
  }, [now]);
  const picked = words.map((w) => (all.includes(w) ? w : findCountry(w)?.currency)).filter((w): w is string => !!w && all.includes(w));
  const base = picked[0] ?? "USD", quote = picked[1] && picked[1] !== base ? picked[1] : base === "EUR" ? "USD" : "EUR";
  const go = (b: string, q: string, o: { five?: boolean; matrix?: boolean; cells?: string } = {}) => setPage(i, { arg: [b, q, (o.five ?? five) && "5Y", (o.matrix ?? matrix) && "MATRIX", (o.matrix ?? matrix) && (o.cells ?? cells[0]) !== "RATE" && (o.cells ?? cells[0])].filter(Boolean).join(" ") });
  const line = useMemo(() => [{ name: `${base}/${quote}`, color: COMPARE_COLORS[0]!, points: (data ?? []).flatMap((d) => { const value = cross(d, base, quote); return value === null ? [] : [{ time: d.time, value }]; }) }], [data, base, quote]);
  const back = (days: number) => (data && now ? ratesAt(data, now.time - days * DAY) : null), then: Record<Span, ReturnType<typeof back>> = { day: data?.[data.length - 2] ?? null, week: back(7), month: back(30), quarter: back(91), year: back(365) };
  const change = (a: string, b: string, k: Span) => crossChange(then[k], now, a, b);
  const list = useMemo(() => all.filter((x) => x !== base), [all, base]), by = sort.by;
  const past = useMemo(() => new Map(list.map((x) => { const s = (data ?? []).flatMap((d) => { const value = cross(d, x, base); return value === null ? [] : [{ time: d.time, value }]; }), m = movesOf(s, true, 90); return [x, m ? { m, line: s.filter((p) => p.time >= m.time - 90 * DAY).map((p) => p.value) } : null] as const; })), [data, base, list]);
  const sorted = by === "name" ? (sort.down ? list : [...list].reverse()) : [...list].sort((a, b) => order(sort, past.get(a)?.m[by] ?? null, past.get(b)?.m[by] ?? null));
  const ranks = cells[2] ? strengths((a, b) => change(a, b, cells[2]!), MAIN) : [], widest = Math.max(1e-6, ...MAIN.flatMap((a) => MAIN.map((b) => (cells[2] && a !== b ? Math.abs(change(a, b, cells[2]) ?? 0) : 0))));
  const level = cross(now, base, quote) ?? 1;
  return (
    <div className="term-screen">
      <div className="term-tools">
        <label>Currency <select id={`fx-base-${i}`} value={base} onChange={(e) => go(e.target.value, e.target.value === quote ? base : quote)}>{all.map((x) => <option key={x} value={x}>{x} {names.of(x)}</option>)}</select></label>
        <Choice label="Period" value={five ? "5Y" : "1Y"} options={[["1Y", "1 year"], ["5Y", "5 years"]]} onPick={(v) => go(base, quote, { five: v === "5Y" })} />
        <Choice label="View" value={matrix ? "M" : "L"} options={[["L", "List"], ["M", "Matrix"]]} onPick={(v) => go(base, quote, { matrix: v === "M" })} />
        {matrix && <Choice label="Cells" value={cells[0]} options={CELLS.map(([id, name]) => [id, name])} onPick={(v) => go(base, quote, { cells: v })} />}
        {now && <span className="muted">Rates of {dayText(now.time)}</span>}
      </div>
      {error && <div className="banner" role="alert">{error}</div>}
      {!data && !error && <p className="muted term-note">Loading…</p>}
      {data && now && (
        <div className="term-scroll">
          <LinesChart id={`fx-chart-${i}`} title={`How many ${quote} for 1 ${base}`} lines={line} zone={zone} precision={level >= 1000 ? 0 : level >= 10 ? 2 : level >= 0.01 ? 4 : 6} dates />
          {matrix ? (
            <table className={`term-table corr fx${cells[2] ? " heat" : ""}`} id={`fx-matrix-${i}`}>
              <thead><tr><th>{cells[2] ? `Change in ${cells[1]} against …` : "1 of … buys"}</th>{MAIN.map((q) => <th key={q}>{q}</th>)}{cells[2] && <th title="Average of its changes against the seven others">Against all</th>}</tr></thead>
              <tbody>{(cells[2] ? ranks.map((r) => r.name) : MAIN).map((b) => <tr key={b} data-strength={cells[2] ? b : undefined}><th scope="row">{b}</th>{MAIN.map((q) => { const v = cells[2] ? change(b, q, cells[2]) : null; return b === q ? <td key={q} className="same" /> : (
                <td key={q} style={v ? { background: rgba(v > 0 ? palette.up : palette.down, 0.06 + 0.42 * Math.abs(v) / widest) } : undefined}><button type="button" data-pair={`${b}-${q}`} aria-pressed={b === base && q === quote} title={cells[2] ? `Show ${b}/${q}` : `Show ${b}/${q}; ${share(change(b, q, "day"))} in a day`} onClick={() => go(b, q)}>{cells[2] ? share(v) : rate(cross(now, b, q))}</button></td>); })}
                {cells[2] && (() => { const m = ranks.find((r) => r.name === b)!.mean; return <td className={side(m)}><b>{share(m)}</b></td>; })()}</tr>)}</tbody>
            </table>
          ) : (
            <table className="term-table">
              <thead><tr><Head {...head} by="name">Currency</Head><th>1 {base} buys</th><th>Costs in {base}</th>{FX_SPANS.map((s) => <Head key={s} {...head} by={s} title={`Above zero: it got stronger against ${base}`}>{SPAN_NAMES[s]}</Head>)}<th>Low and high of 90 days</th><th>90 days</th></tr></thead>
              <tbody>{sorted.map((x) => { const p = past.get(x); return (
                <tr key={x} data-currency={x} className={x === quote ? "on" : ""} onClick={() => go(base, x)}>
                  <th scope="row"><button type="button" className="link">{x}</button> <small>{names.of(x)}</small></th><td>{rate(cross(now, base, x))}</td><td>{rate(cross(now, x, base))}</td>
                  <MoveCells m={p?.m ?? null} spans={FX_SPANS} text={share} />{p ? <RangeCell m={p.m} text={rate} /> : <td>–</td>}<td>{p && <Spark values={p.line} title={`${x} in ${base}, 90 days`} />}</td>
                </tr>
              ); })}</tbody>
            </table>
          )}
          <p className="muted term-note">One reference rate per banking day, set by the European Central Bank around 14:15 in Frankfurt and published around 16:00; not live, and not a price at which you could trade.
            Loaded from <Source href="https://frankfurter.dev">Frankfurter</Source>.{matrix ? "" : ` Changes, range and line show the listed currency in ${base}.`}{matrix && cells[2] ? " Green: the currency of the line rose against that of the column. The strongest is at the top." : ""}</p>
        </div>
      )}
    </div>
  );
}
