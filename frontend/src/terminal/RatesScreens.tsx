/** Interest rates (D-126, D-144): GC what governments pay for loans of every length, WIRP where the Fed's key rate may go. */
import { useMemo, useState } from "react";

import { officialEvents } from "../calendar/events";
import { CurveChart } from "../components/CurveChart";
import { LinesChart } from "../components/LinesChart";
import { SurfaceChart } from "../components/SurfaceChart";
import { findCountry } from "../economy/countries";
import { breakeven, expectedLater, GAPS, lengthOf, movesOf, ratePath, sheetOf } from "../economy/curves";
import { rateText } from "../economy/figures";
import { curveAt, DAY, dayText, spread, steps, valueAt, type Curve, type Point } from "../economy/measures";
import { euroCurve, fedRate, usCurve } from "../economy/sources";
import { COMPARE_COLORS, palette } from "../theme";
import { Choice, daysTo, HOUR, last, Loading, MoveCells, RangeCell, signed, Source, SPAN_NAMES, type Span } from "./economyParts";
import { useLoad, type ScreenProps } from "./parts";
import { setPage } from "./store";

// ---- GC ------------------------------------------------------------------------------------------

const AREAS: [string, string][] = [["US", "United States"], ["EU", "Euro area"], ["BOTH", "Both"]];
type What = "YIELD" | "REAL" | "INFLATION";
const WHAT: [What, string][] = [["YIELD", "Yields"], ["REAL", "After inflation"], ["INFLATION", "Priced-in inflation"]];
const TITLE: Record<What, string> = { YIELD: "Yield by length of the loan, percent", REAL: "Yield after inflation by length of the loan, percent", INFLATION: "Inflation priced in, by length of the loan, percent a year" };
const [FIRST, SECOND] = COMPARE_COLORS as [string, string], NOW = COMPARE_COLORS[0]!;
/** Curves to compare with; each keeps its colour whichever are shown. */
const THEN: { id: Span; days: number; color: string }[] = [{ id: "week", days: 7, color: COMPARE_COLORS[3]! }, { id: "month", days: 30, color: COMPARE_COLORS[1]! }, { id: "quarter", days: 91, color: COMPARE_COLORS[4]! }, { id: "year", days: 365, color: COMPARE_COLORS[2]! }];
const SPANS: Span[] = ["day", "week", "month", "quarter", "year"];

/** "EU", "US REAL 3D 5Y": the area, what is measured, the picture. */
export function curveWords(arg: string): { area: string; what: What; land: boolean; long: boolean } {
  const w = arg.trim().toUpperCase().split(/\s+/).filter(Boolean), what = w.includes("REAL") ? "REAL" : w.some((x) => x === "INFLATION" || x === "BREAKEVEN") ? "INFLATION" : "YIELD";
  const area = w.includes("BOTH") ? "BOTH" : w.some((x) => findCountry(x)?.currency === "EUR") ? "EU" : "US";
  return { area, what: area === "US" ? what : "YIELD", land: w.includes("3D") && area !== "BOTH", long: w.includes("5Y") && area === "US" };
}

const newest = (c: Curve) => c.days[c.days.length - 1]!;
function curveLine(c: Curve, t: number, color: string, name?: string) {
  const d = curveAt(c, t);
  return d ? [{ name: name ?? dayText(d.time), color, points: c.maturities.flatMap((m, k) => { const value = d.values[k]; return value == null ? [] : [{ years: m.years, label: m.label, value }]; }) }] : [];
}
const two = (v: number) => signed(v), plain = (v: number) => signed(v, 2, "");

interface Row { name: string; gap: boolean; points: Point[] }
/** Every length and every gap of a curve, day by day. */
const rowsOf = (c: Curve): Row[] => [...c.maturities.map((m) => ({ name: m.label, gap: false, points: lengthOf(c, m.years) })), ...GAPS.map(([name, long, short]) => ({ name, gap: true, points: spread(c, long, short) }))].filter((r) => r.points.length > 1 && r.points[r.points.length - 1]!.time === newest(c).time);

function CurveTable({ c, name, rows, pick, onPick }: { c: Curve; name: string; rows: Row[]; pick: string; onPick: (name: string) => void }) {
  const list = (gap: boolean) => rows.filter((r) => r.gap === gap).map((r) => {
    const m = movesOf(r.points)!;
    return <tr key={r.name} className="pick" aria-selected={r.name === pick} data-length={r.name} onClick={() => onPick(r.name)}><th scope="row"><button type="button" className="link">{r.name}</button></th><td>{plain(m.now)}{gap ? "" : " %"}</td><MoveCells m={m} spans={SPANS} text={two} /><RangeCell m={m} text={plain} /></tr>;
  });
  return (
    <table className="term-table" data-curve={name}>
      <thead><tr><th>{name}, {dayText(newest(c).time)}</th><th>Now</th>{SPANS.map((s) => <th key={s}>{SPAN_NAMES[s]}</th>)}<th>Low and high of 12 months</th></tr></thead>
      <tbody>{list(false)}</tbody>
      <tbody><tr className="part"><th colSpan={8}>Gaps between two lengths, percentage points</th></tr>{list(true)}</tbody>
    </table>
  );
}

/** GC: what governments pay for loans of different length, now and on any day of the past years. */
export function YieldCurves({ i, page, zone, visible }: ScreenProps) {
  const { area, what, land, long } = curveWords(page.arg), back = long ? 5 : 1;
  const to = (o: Partial<{ area: string; what: What; land: boolean; long: boolean }>) => { const n = { area, what, land, long, ...o }; setPage(i, { arg: [n.area, n.area === "US" && n.what !== "YIELD" && n.what, n.land && n.area !== "BOTH" && "3D", n.long && n.area === "US" && "5Y"].filter(Boolean).join(" ") }); };
  const us = useLoad(visible && area !== "EU" && what !== "REAL" ? () => usCurve(back) : null, `gc-us-${back}`, HOUR / 2), real = useLoad(visible && what !== "YIELD" ? () => usCurve(back, true) : null, `gc-real-${back}`, HOUR / 2);
  const eu = useLoad(visible && area !== "US" ? euroCurve : null, "gc-eu", 6 * HOUR), fed = useLoad(visible && area === "US" ? () => fedRate(back + 1) : null, `gc-fed-${back}`, HOUR);
  const a = useMemo(() => (area === "EU" ? null : what === "YIELD" ? us.data : what === "REAL" ? real.data : us.data && real.data ? breakeven(us.data, real.data) : null), [area, what, us.data, real.data]), b = area === "US" ? null : eu.data;
  const one = area === "BOTH" ? null : a ?? b, [on, setOn] = useState<ReadonlySet<Span>>(new Set<Span>(["month", "year"])), [chosen, pick] = useState("10Y − 2Y");
  const rowsA = useMemo(() => (a ? rowsOf(a) : []), [a]), rowsB = useMemo(() => (b ? rowsOf(b) : []), [b]);
  const lines = useMemo(() => {
    if (area === "BOTH") return [...(a ? curveLine(a, newest(a).time, FIRST, "United States") : []), ...(b ? curveLine(b, newest(b).time, SECOND, "Euro area") : [])];
    return one ? [...curveLine(one, newest(one).time, NOW), ...THEN.filter((t) => on.has(t.id)).flatMap((t) => curveLine(one, newest(one).time - t.days * DAY, t.color))] : [];
  }, [area, a, b, one, on]);
  const since = THEN.find((t) => on.has(t.id)), bars = useMemo(() => {
    if (!one || !since) return undefined;
    const before = curveAt(one, newest(one).time - since.days * DAY), d = newest(one);
    return { name: `Change in ${SPAN_NAMES[since.id]}`, points: one.maturities.flatMap((m, k) => { const x = d.values[k], y = before?.values[k]; return x == null || y == null ? [] : [{ years: m.years, value: x - y }]; }) };
  }, [one, since]);
  const main = rowsA.length ? rowsA : rowsB, row = main.find((r) => r.name === chosen) ?? main.find((r) => r.gap) ?? main[0], other = area === "BOTH" ? rowsB.find((r) => r.name === row?.name) : undefined;
  const history = useMemo(() => {
    if (!row) return [];
    // Side by side, both lines cover the same time.
    const from = other?.points[0]?.time ?? 0;
    return [{ name: area === "EU" || (area === "BOTH" && !a) ? "Euro area" : "United States", color: area === "BOTH" && !a ? SECOND : FIRST, points: row.points.filter((p) => p.time >= from) }, ...(other && a ? [{ name: "Euro area", color: SECOND, points: other.points }] : [])].filter((l) => l.points.length > 1);
  }, [row, other, area, a]);
  const moved = useMemo(() => (area === "US" && fed.data && row ? steps(fed.data).filter((s) => s.time > row.points[0]!.time).map((s, _, all) => ({ time: s.time, text: all.length > 8 ? "" : signed(s.to - s.from), up: s.to > s.from })) : undefined), [area, fed.data, row]);
  const sheet = useMemo(() => (land && one ? sheetOf(one, 90) : null), [land, one]);
  const surface = useMemo(() => sheet && { depth: sheet.days.map((t) => t / DAY), across: sheet.maturities.map((m) => Math.sqrt(m.years)), rows: sheet.days.map((t, k) => (k % Math.ceil(sheet.days.length / 6) === 0 || k === sheet.days.length - 1 ? dayText(t) : "")), columns: sheet.maturities.map((m) => (m.years < 0.5 && m.label !== "1M" && m.label !== "3M" ? "" : m.label)), path: { name: "Newest curve", color: palette.accent, points: sheet.maturities.map((_, column) => ({ row: sheet.days.length - 1, column })) } }, [sheet]);
  const waiting = (area !== "EU" && !a && !us.error && !real.error) || (area !== "US" && !eu.ready), ten = (rows: Row[]) => last(rows.find((r) => r.name === "10Y − 2Y")?.points)?.value;
  return (
    <div className="term-screen">
      <div className="term-tools">
        <Choice label="Area" value={area} options={AREAS} onPick={(v) => to({ area: v })} />
        {area === "US" && <Choice label="Measure" value={what} options={WHAT} onPick={(v) => to({ what: v as What })} />}
        {area !== "BOTH" && <Choice label="Picture" value={land ? (long ? "LONG" : "YEAR") : "NOW"} options={[["NOW", "Curves"], ["YEAR", "Two years in 3D"], ...(area === "US" ? [["LONG", "Six years in 3D"] as [string, string]] : [])]} onPick={(v) => to({ land: v !== "NOW", long: v === "LONG" })} />}
        {[{ name: "United States", v: ten(rowsA) }, { name: "Euro area", v: ten(rowsB) }].map((g) => (g.v === undefined ? null : <span key={g.name} className="muted" data-gap={g.name}>{area === "BOTH" ? `${g.name}: ` : ""}10 years {g.v < 0 ? "below" : "above"} 2 years by <b>{Math.abs(g.v).toFixed(2)}</b></span>))}
      </div>
      {[area !== "EU" && us.error, what !== "YIELD" && real.error, area !== "US" && eu.error].filter(Boolean).map((e) => <div key={String(e)} className="banner" role="alert">{e}</div>)}
      <div className="term-scroll">
        {surface && sheet ? <SurfaceChart id={`gc-surface-${i}`} title={`${TITLE[what]}, day by day since ${dayText(sheet.days[0]!)}`} columns={surface.columns} rows={surface.rows} depth={surface.depth} across={surface.across} values={sheet.values} text={(v) => `${v.toFixed(2)} %`} smooth={0} height={430} path={surface.path} />
          : lines.length > 0 && <>
            {one && <div className="timeframes" role="group" aria-label="Compare with">{THEN.map((t) => <button key={t.id} type="button" data-then={t.id} aria-pressed={on.has(t.id)} onClick={() => setOn((was) => { const n = new Set(was); if (!n.delete(t.id)) n.add(t.id); return n; })}>{SPAN_NAMES[t.id]} ago</button>)}</div>}
            <CurveChart id={`gc-curve-${i}`} title={TITLE[what]} lines={lines} bars={area === "BOTH" ? undefined : bars} />
          </>}
        {history.length > 0 && row && <LinesChart id={`gc-gap-${i}`} title={row.gap ? `${row.name}, percentage points${moved?.length ? "; arrows: the Fed changed its key rate" : ""}` : `${row.name}, percent${moved?.length ? "; arrows: the Fed changed its key rate" : ""}`} lines={history} zone={zone} {...(row.gap ? { level: 0 } : {})} dates {...(moved ? { marks: moved } : {})} />}
        {waiting && <Loading slow={area !== "US"} />}
        {a && <CurveTable c={a} name="United States" rows={rowsA} pick={row?.name ?? ""} onPick={pick} />}
        {b && <CurveTable c={b} name="Euro area" rows={rowsB} pick={row?.name ?? ""} onPick={pick} />}
        <p className="muted term-note">Finished days only; changes in percentage points; a click on a line shows its past. {area !== "EU" && <>US: <Source href="https://home.treasury.gov">US Treasury</Source>, par yields; key rate: New York Fed (WIRP). </>}
          {what === "REAL" && "After inflation: loans whose payments grow with consumer prices, so the yield is what is left on top of inflation. "}{what === "INFLATION" && "Priced-in inflation: ordinary yield minus the yield after inflation. Buyers also want something for the risk and for how easily a loan can be sold, so it is not a pure forecast. "}
          {area !== "US" && <>Euro area: <Source href="https://data.ecb.europa.eu">ECB</Source>, spot yields of government bonds with the best rating. </>}{area === "BOTH" ? "The two are calculated a little differently." : ""}</p>
      </div>
    </div>
  );
}

// ---- WIRP ----------------------------------------------------------------------------------------

/** Days on which the Fed decides, ms. */
const decisions = () => officialEvents().filter((e) => /^fomc-\d/.test(e.id)).map((e) => e.t);
const CHECKS: [string, number][] = [["3 months ago", 91], ["6 months ago", 182], ["1 year ago", 365]];

/** The estimate as a line of steps with a point for every working day, so that its time is as wide as that of the past. */
export function ahead(from: Point, path: readonly { time: number; rate: number }[]): Point[] {
  const out = [from], end = (path[path.length - 1]?.time ?? 0) / 1000 + 30 * DAY;
  let k = 0;
  if (path.length) for (let t = from.time + DAY; t <= end; t += DAY) {
    while (path[k + 1] && path[k + 1]!.time / 1000 <= t) k++;
    if (new Date(t * 1000).getUTCDay() % 6) out.push({ time: t, value: path[k]!.time / 1000 <= t ? path[k]!.rate : from.value });
  }
  return out;
}

/** WIRP: where the Fed's key rate may go, read from Treasury bills. */
export function RatePath({ i, zone, visible }: ScreenProps) {
  const us = useLoad(visible ? () => usCurve(1) : null, "gc-us-1", HOUR / 2), key = useLoad(visible ? () => fedRate(7) : null, "wirp-key", HOUR), now = Date.now();
  const rate = last(key.data), path = useMemo(() => (us.data && rate ? ratePath(us.data, rate.value, decisions(), Date.now()) : null), [us.data, rate]);
  const changes = useMemo(() => steps(key.data ?? []), [key.data]), lastChange = changes[changes.length - 1], before = rate && valueAt(key.data!, rate.time - 365 * DAY);
  const lines = useMemo(() => (!key.data?.length || !path || !rate ? [] : [{ name: "Key rate", color: FIRST, points: key.data }, { name: "Estimate from Treasury bills", color: SECOND, points: ahead(rate, path.steps) }]), [key.data, path, rate]);
  // How far off the same calculation was in the past.
  const past = useMemo(() => (us.data && key.data && rate ? CHECKS.flatMap(([name, days]) => { const said = expectedLater(us.data!, key.data!, rate.time - days * DAY, days); return said === null ? [] : [{ name, said, off: rate.value - said }]; }) : []), [us.data, key.data, rate]);
  const next = path?.steps[0], end = path?.steps[path.steps.length - 1], low = path?.steps.length ? path.steps.reduce((m, s) => (Math.abs(s.change) > Math.abs(m.change) ? s : m)) : undefined;
  const steps25 = (v: number) => `${signed(v / 0.25, 1)} × 0.25`;
  return (
    <div className="term-screen">
      {[us.error, key.error].filter(Boolean).map((e) => <div key={String(e)} className="banner" role="alert">{e}</div>)}
      <div className="term-scroll">
        {rate && <div className="facts-box"><dl className="des-facts term-facts" id={`wirp-facts-${i}`}>
          <div><dt title="The middle of the range that the Fed sets">Key rate</dt><dd>{rateText(rate.value)}</dd></div>
          <div><dt>Last change</dt><dd>{lastChange ? `${signed(lastChange.to - lastChange.from)} since ${dayText(lastChange.time)}` : "none in seven years"}</dd></div>
          <div><dt>A year ago</dt><dd>{before ? `${rateText(before.value)} (${signed(rate.value - before.value)})` : "–"}</dd></div>
          <div><dt>Next decision</dt><dd>{next ? `in ${daysTo(next.time, now)}` : "–"}</dd></div>
          <div><dt>Priced in for it (estimate)</dt><dd>{next ? signed(next.change) : "–"}</dd></div>
          <div><dt title="The decision after which the estimated rate lies furthest from today's">Furthest (estimate)</dt><dd>{low ? `${signed(low.change)} by ${dayText(low.time / 1000)}` : "–"}</dd></div>
        </dl></div>}
        {lines.length > 0 && <LinesChart id={`wirp-chart-${i}`} title="The Fed's key rate and where Treasury bills see it, percent (ESTIMATE)" lines={lines} zone={zone} dates />}
        {path && path.steps.length > 0 && <table className="term-table" id={`wirp-table-${i}`}>
          <thead><tr><th>Decision</th><th>In</th><th>Rate after it (estimate)</th><th>Against today</th><th>In steps of 0.25</th><th>At this meeting</th></tr></thead>
          <tbody>{path.steps.map((s, k) => { const own = s.rate - (k ? path.steps[k - 1]!.rate : rate!.value); return <tr key={s.time} data-decision={k}><th scope="row">{dayText(s.time / 1000)}</th><td>{daysTo(s.time, now)}</td><td>{s.rate.toFixed(2)} %</td><td className={s.change > 0.005 ? "up" : s.change < -0.005 ? "down" : ""}>{signed(s.change)}</td><td>{steps25(s.change)}</td><td>{signed(own)}</td></tr>; })}</tbody>
        </table>}
        {past.length > 0 && <table className="term-table" id={`wirp-past-${i}`}>
          <thead><tr><th>How good was this estimate?</th><th>It expected for {dayText(rate!.time)}</th><th>It is</th><th>Off by</th></tr></thead>
          <tbody>{past.map((p) => <tr key={p.name}><th scope="row">{p.name}</th><td>{p.said.toFixed(2)} %</td><td>{rate!.value.toFixed(2)} %</td><td>{signed(p.off)}</td></tr>)}</tbody>
        </table>}
        {!path && !us.error && !key.error && (us.ready && key.ready ? <p className="muted term-note">There are too few short Treasury yields today for an estimate.</p> : <Loading />)}
        {path && end && <p className="muted term-note">An estimate, not a forecast by the Fed or by this app. A Treasury bill pays about the average key rate until it is paid back, so bills of different length show what buyers expect in between. The one-month bill pays {Math.abs(path.gap).toFixed(2)} points {path.gap < 0 ? "less" : "more"} than the key rate today; the estimate assumes the same for every length. Buyers of longer bills also want something for waiting, so far-away numbers tend to be too high. Professionals use futures on the Fed's rate, whose prices are not free.
          {" "}Yields: <Source href="https://home.treasury.gov">US Treasury</Source>. Key rate: the target range published with the Effective Federal Funds Rate, which <Source href="https://www.newyorkfed.org/privacy/termsofuse">is subject to the Terms of Use posted at newyorkfed.org</Source>. The New York Fed is not responsible for publication of the rate by this app, does not sanction or endorse any particular republication, and has no liability for your use.</p>}
      </div>
    </div>
  );
}
