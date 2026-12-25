/** ECST (D-126, D-144): the US figures that move markets, how unusual they are, and what inflation is made of. */
import { useMemo, useState } from "react";

import { officialEvents } from "../calendar/events";
import { LinesChart } from "../components/LinesChart";
import { MiniBars, StackChart } from "../components/StackChart";
import { earlier, FIGURES, figureText, figureValues, periodText, type Figure } from "../economy/figures";
import { DAY, dayText, valueAt, type Point } from "../economy/measures";
import { addsOver, MAIN, partTable, usualOf, type PartRow } from "../economy/prices";
import { figures, lateNote, loadedAt, priceParts, type Release } from "../economy/sources";
import { COMPARE_COLORS } from "../theme";
import { Choice, daysTo, HOUR, last, Loading, signed, Source } from "./economyParts";
import { side, useLoad, type ScreenProps } from "./parts";
import { setPage } from "./store";

const RELEASES: Release[] = ["cpi", "pce", "jobs", "gdp", "ppi"];
const none = (ready: boolean) => (ready ? "–" : "…");
const monthName = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "short", year: "numeric" }), nameOf = (m: number) => monthName.format(Date.UTC(Math.floor(m / 12), m % 12, 15));
const tenth = (v: number | null, digits = 1) => (v === null ? "–" : `${signed(v, digits, "")} %`);
/** "1.8 above usual": how many usual swings from the average. */
const unusual = (score: number | null) => (score === null ? "–" : Math.abs(score) < 0.05 ? "average" : `${signed(score, 1)}`);

/** What the total is made of: the four groups over time, and every part in the newest month. */
function PriceParts({ i, visible }: { i: number; visible: boolean }) {
  const got = useLoad(visible ? priceParts : null, "ecst-parts", HOUR), [five, setFive] = useState(true);
  const table = useMemo(() => (got.data ? partTable(got.data.series, got.data.weights) : null), [got.data]);
  const bars = useMemo(() => (got.data ? addsOver(got.data.series, got.data.weights, five ? 60 : 24).map((b) => ({ name: nameOf(b.month), label: b.month % 12 === 0 ? String(b.month / 12) : "", parts: b.parts, total: b.total })) : []), [got.data, five]);
  const groups = useMemo(() => MAIN.map((p, k) => ({ name: p.name, color: COMPARE_COLORS[k]! })), []);
  if (got.error) return <div className="banner" role="alert">{got.error}</div>;
  if (!table) return got.ready ? null : <Loading />;
  const newest = table.monthly ?? table.month, cells = (months: (number | null)[], year: number | null, before: PartRow["yearBefore"], name: string) => {
    const late = table.month - newest;
    return <>{[2, 1, 0].map((back) => { const v = months[months.length - 1 - back] ?? null; return <td key={back} className={side(v === null ? null : Number(v.toFixed(1)))}>{v === null && late > back ? <small>tomorrow</small> : tenth(v)}</td>; })}
      <td>{tenth(before?.value ?? null)}{before && before.month !== table.month - 1 && <small> {nameOf(before.month).slice(0, -5)}</small>}</td><td><b>{tenth(year)}</b></td><td><MiniBars values={months} title={`${name}: change of each of the last ${months.length} months`} /></td></>;
  };
  return (
    <section id={`ecst-parts-${i}`}>
      <Choice label="Period" value={five ? "5" : "2"} options={[["2", "2 years"], ["5", "5 years"]]} onPick={(v) => setFive(v === "5")} />
      <StackChart id={`ecst-adds-${i}`} title="What adds to inflation over a year, percentage points" groups={groups} bars={bars} total="All prices" text={(v) => signed(v, 1, "")} />
      <table className="term-table" data-parts={table.month}>
        <thead><tr><th>What inflation is made of, {nameOf(table.month)}</th><th title="Share of an average household's spending">Weight</th>{[2, 1, 0].map((b) => <th key={b} title="Change over one month, adjusted for the season">{nameOf(table.month - b).slice(0, -5)}</th>)}<th title="Change over a year, in the last month before that has one">Year, before</th><th title="Change over a year">Year</th><th title="Changes over one month, the newest at the right">13 months</th><th title="How many of the total's percentage points come from here">Adds</th></tr></thead>
        <tbody>
          <tr className="total" data-part="ALL"><th scope="row">All prices</th><td>100 %</td>{cells(table.total.months, table.total.year, table.total.yearBefore, "All prices")}<td>{tenth(table.total.year, 2).replace(" %", "")}</td></tr>
          {table.rows.map((r) => <tr key={r.part.id} data-part={r.part.id} className={r.part.main ? undefined : "sub"} title={r.part.about}><th scope="row">{r.part.name}</th><td>{r.weight === null ? "–" : `${r.weight.toFixed(1)} %`}</td>{cells(r.months, r.year, r.yearBefore, r.part.name)}<td>{r.adds === null ? "–" : signed(r.adds, 2)}</td></tr>)}
        </tbody>
      </table>
      <p className="muted term-note">Goods and services are without food and energy; the indented lines are parts of the group above them, not all of them. Changes over a month are adjusted for the season, those over a year are not, as in the news.
        The weights are calculated here from the index numbers themselves (the total is an exact weighted sum of its four groups), not copied from the bureau; "–" where the published numbers do not allow it.</p>
    </section>
  );
}

function Prints({ f, points, i }: { f: Figure; points: Point[]; i: number }) {
  const list = points.map((p, k) => ({ p, old: earlier(points, k, f.quarterly), k })).slice(-12).reverse();
  return (
    <table className="term-table" id={`ecst-last-${i}`}>
      <thead><tr><th>The last {list.length} of {f.name.toLowerCase()}</th><th>Figure</th><th>Before</th><th>Difference</th></tr></thead>
      <tbody>{list.map(({ p, old }) => { const d = old && !old.month ? p.value - old.value : null; return <tr key={p.time}><th scope="row">{periodText(f, p.time)}</th><td><b>{figureText(f, p.value)}</b></td><td>{figureText(f, old?.value)}{old?.month && <small> {old.month}</small>}</td><td className={side(d === null ? null : Number(d.toFixed(f.digits)))}>{d === null ? "–" : f.unit === "jobs" ? figureText(f, d) : signed(Number(d.toFixed(f.digits)), f.digits)}</td></tr>; })}</tbody>
    </table>
  );
}

/** ECST: the US figures that move markets most, with their history. */
export function UsFigures({ i, page, zone, visible }: ScreenProps) {
  const id = page.arg.trim().toUpperCase(), chosen = FIGURES.find((f) => f.id === id) ?? FIGURES[0]!, now = Date.now();
  const cpi = useLoad(visible ? () => figures("cpi") : null, "ecst-cpi", HOUR / 4), jobs = useLoad(visible ? () => figures("jobs") : null, "ecst-jobs", HOUR / 4), ppi = useLoad(visible ? () => figures("ppi") : null, "ecst-ppi", HOUR / 4);
  const pce = useLoad(visible ? () => figures("pce") : null, "ecst-pce", HOUR), gdp = useLoad(visible ? () => figures("gdp") : null, "ecst-gdp", HOUR);
  const load = { cpi, jobs, ppi, pce, gdp }, errors = [...new Set(RELEASES.flatMap((r) => load[r].error ?? lateNote(r, load[r].data) ?? []))], got = loadedAt(chosen.release);
  const all = useMemo(() => new Map(FIGURES.map((f) => { const d = { cpi: cpi.data, jobs: jobs.data, ppi: ppi.data, pce: pce.data, gdp: gdp.data }[f.release]; return [f.id, d ? figureValues(f, d) : []] as const; })), [cpi.data, jobs.data, ppi.data, pce.data, gdp.data]);
  const [long, setLong] = useState(false), points = all.get(chosen.id)!;
  const lines = useMemo(() => [{ name: chosen.name, color: COMPARE_COLORS[0]!, points: points.filter((p) => p.time > Date.now() / 1000 - (long ? 40 : 5) * 365.25 * DAY) }], [chosen, points, long]);
  const next = (r: Release) => officialEvents().find((e) => e.id.startsWith(`${r}-`) && e.t > now);
  return (
    <div className="term-screen">
      {errors.map((e) => <div key={e} className="banner" role="alert">{e}</div>)}
      <div className="term-scroll">
        <table className="term-table">
          <thead><tr><th>United States</th><th>For</th><th>Newest</th><th>Before</th><th>A year ago</th><th>5-year average</th><th>Low and high of 5 years</th><th title="How many usual swings (standard deviations) the newest figure is from the average of five years. Beyond 2 is rare.">Unusual?</th><th>Next</th></tr></thead>
          <tbody>{FIGURES.map((f) => {
            const s = all.get(f.id)!, p = last(s), old = earlier(s, s.length - 1, f.quarterly), n = next(f.release), ago = p && valueAt(s, p.time - 360 * DAY), u = usualOf(s);
            return (
              <tr key={f.id} data-figure={f.id} className={f.id === chosen.id ? "on" : ""} title={f.about} onClick={() => setPage(i, { arg: f.id })}>
                <th scope="row"><button type="button" className="link">{f.name}</button></th><td className="muted">{p ? periodText(f, p.time) : none(load[f.release].ready)}</td><td><b>{figureText(f, p?.value)}</b></td>
                <td>{figureText(f, old?.value)}{old?.month && <small> {old.month}</small>}</td><td>{figureText(f, ago && p && p.time - ago.time < 375 * DAY ? ago.value : null)}</td>
                <td>{u ? figureText(f, f.unit === "jobs" ? Math.round(u.mean) : u.mean) : "–"}</td><td className="range-cell">{u && p && <><small>{figureText(f, u.low)}</small><span className="range-bar"><i style={{ left: `${u.high > u.low ? (p.value - u.low) / (u.high - u.low) * 100 : 50}%` }} /></span><small>{figureText(f, u.high)}</small></>}</td>
                <td>{unusual(u?.score ?? null)}</td><td className="muted">{n ? `in ${daysTo(n.t, now)}` : ""}</td>
              </tr>
            );
          })}</tbody>
        </table>
        {lines[0]!.points.length > 1 && <>
          <Choice label="Chart" value={long ? "ALL" : "5"} options={[["5", "5 years"], ["ALL", "Everything"]]} onPick={(v) => setLong(v === "ALL")} />
          <LinesChart id={`ecst-chart-${i}`} title={`${chosen.name}${chosen.unit === "jobs" ? ", thousands" : ", percent"}`} lines={lines} zone={zone} precision={chosen.digits} level={chosen.unit === "jobs" || chosen.id === "CPIM" || chosen.id === "GDP" ? 0 : undefined} dates />
        </>}
        {chosen.release === "cpi" && points.length > 1 && <PriceParts i={i} visible={visible} />}
        {points.length > 1 && <Prints f={chosen} points={points} i={i} />}
        <p className="muted term-note">{chosen.about} Where a month or its comparison was never published (October 2025), it is left out.
          {chosen.release === "pce" || chosen.release === "gdp" ? <> Source: <Source href="https://www.bea.gov">US Bureau of Economic Analysis</Source> through <Source href="https://db.nomics.world">DBnomics</Source>, newest estimates.</>
            : <> Source: <Source href="https://www.bls.gov">US Bureau of Labor Statistics</Source>{got ? `, retrieved ${dayText(got / 1000)}` : ""}; changes calculated here. BLS.gov cannot vouch for the data or analyses derived from these data after the data have been retrieved from BLS.gov.</>}
          {" "}What experts expected is not included: such forecasts are sold, not given away.</p>
      </div>
    </div>
  );
}
