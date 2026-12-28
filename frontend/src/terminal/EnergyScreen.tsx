/** ENRG (D-144): US oil and gas by week, against what is usual for the season. */
import { useMemo } from "react";

import { BandChart, type BandPoint } from "../components/BandChart";
import { Spark } from "../components/Spark";
import { movesOf } from "../economy/curves";
import { FLOWS, gapBefore, seasonAt, yearOf, type Flow } from "../economy/energy";
import { DAY, dayText } from "../economy/measures";
import { energy } from "../economy/sources";
import { grouped } from "../format";
import { allMarkets } from "../live/allMarkets";
import { coinName } from "../tickers";
import { COMPARE_COLORS } from "../theme";
import { HOUR, last, Loading, share, signed, Source } from "./economyParts";
import { FN } from "./functions";
import { allLive } from "./MonitorScreens";
import { pct, priceText, side, Tick, useFeed, useLoad, type ScreenProps } from "./parts";
import { runIn, setPage } from "./store";

const WORDS: Record<string, string> = { CRUDE: "WCESTUS1", CUSHING: "W_EPC0_SAX_YCUOK_MBBL", PETROL: "WGTSTUS1", GASOLINE: "WGTSTUS1", DIESEL: "WDISTUS1", RESERVE: "WCSSTUS1", GAS: "NW2_EPG0_SWO_R48_BCF", PRODUCTION: "WCRFPUS2", IMPORTS: "WCRIMUS2", EXPORTS: "WCREXUS2", REFINERIES: "WCRRIUS2", USE: "WPULEUS3", DEMAND: "WRPUPUS2", PRICE: "RWTC" };
export const wordOf = (id: string): string => Object.entries(WORDS).find(([, v]) => v === id)![0];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((name, k) => ({ name, x: (k * 30.44 + 15) / 365 }));

/** The contracts that follow oil and gas now (D-145): the figures below are weekly, the price is not. */
const NOW: [string, string][] = [["CL", "US crude"], ["BZ", "Brent"], ["NATGAS", "US gas"]];

/** ENRG: stocks, flows and price of US oil and gas. */
export function Energy({ i, page, meta, visible }: ScreenProps) {
  useFeed(visible ? allLive : null, `enrg${visible}`);
  const live = NOW.flatMap(([ticker, name]) => { const s = meta.symbols.find((x) => x.symbol === ticker), r = s?.binance_symbol ? allMarkets().rows.get(s.binance_symbol) : undefined; return s && r ? [{ s, r, name }] : []; });
  const { data, error } = useLoad(visible ? energy : null, "enrg", HOUR), chosen = FLOWS.find((f) => f.id === WORDS[page.arg.trim().toUpperCase()]) ?? FLOWS[0]!;
  const text = (f: Flow, v: number) => grouped(v / f.per, f.digits).replace("-", "−");
  const rows = useMemo(() => (data ? FLOWS.flatMap((f) => { const s = data.weekly[f.id] ?? [], m = movesOf(s), p = last(s); return m && p ? [{ f, s, m, p, season: seasonAt(s, p.time) }] : []; }) : []), [data]);
  const year = useMemo(() => (data ? yearOf(data.weekly[chosen.id] ?? []) : null), [data, chosen]);
  const points = useMemo((): BandPoint[] => (year?.rows ?? []).map((r) => ({ x: r.at, name: `Week to ${dayText(r.time)}`, low: r.season?.low ?? null, high: r.season?.high ?? null, mean: r.season?.mean ?? null, now: r.now, before: r.before })), [year]);
  const crude = rows.find((r) => r.f.id === "WCESTUS1"), old = crude && Date.now() / 1000 - crude.p.time > 16 * DAY, gap = crude ? gapBefore(crude.s) : 0;
  return (
    <div className="term-screen">
      {error && <div className="banner" role="alert">{error}</div>}
      {data?.problem && <div className="banner" role="alert">{data.problem}</div>}
      {old && <div className="banner" role="alert">These figures are old: the newest week ended on {dayText(crude.p.time)}.</div>}
      {live.length > 0 && <div className="term-tools" id={`enrg-live-${i}`}>
        <span className="muted">Price now</span>
        {live.map(({ s, r, name }) => <button key={s.symbol} type="button" className="link" data-market={s.symbol} title={`${coinName(s)}, contract on Binance. Click for its chart`} onClick={() => runIn(i, { symbol: s.symbol, fn: FN("GP"), arg: "1H" })}>
          {name} <Tick value={r.price}>{priceText(r.price, s)}</Tick> <span className={side(r.change)}>{pct(r.change)}</span></button>)}
      </div>}
      <div className="term-scroll">
        {!data && !error && <Loading />}
        {year && <BandChart id={`enrg-chart-${i}`} title={`${chosen.name}, ${chosen.unit}`} points={points} marks={MONTHS} color={COMPARE_COLORS[0]!} other={COMPARE_COLORS[1]!} names={{ now: String(year.year), before: String(year.year - 1), band: "Range of 5 years", mean: "Average of 5 years" }} text={(v) => text(chosen, v)} />}
        {rows.length > 0 && <table className="term-table" id={`enrg-table-${i}`}>
          <thead><tr><th>United States</th><th>Week to</th><th>Now</th><th>Unit</th><th>1 week</th><th>1 year</th><th title="Against the average of the same week in the five years before">Against usual</th><th title="Lowest and highest of the same week in the five years before">5-year range of this week</th><th>The past year</th></tr></thead>
          {(["Stocks", "Flows", "Price"] as const).map((g) => <tbody key={g}><tr className="part"><th colSpan={9}>{g === "Stocks" ? "What is in storage" : g === "Flows" ? "What moves in a week" : "Price"}</th></tr>
            {rows.filter((r) => r.f.group === g).map(({ f, s, m, p, season }) => { const usual = season ? p.value / season.mean - 1 : null, off = season && (p.value < season.low ? "below" : p.value > season.high ? "above" : null); return (
              <tr key={f.id} className={`pick${f.id === chosen.id ? " on" : ""}`} data-flow={f.id} title={f.about} onClick={() => setPage(i, { arg: wordOf(f.id) })}>
                <th scope="row"><button type="button" className="link">{f.name}</button></th><td className="muted">{dayText(p.time).slice(0, -5)}</td><td><b>{text(f, p.value)}</b></td><td className="muted">{f.unit}</td>
                <td className={side(m.week)}>{m.week === null ? "–" : signed(m.week / f.per, f.digits)}</td><td className={side(m.year)}>{m.year === null ? "–" : signed(m.year / f.per, f.digits)}</td>
                <td className={side(usual)}>{share(usual, 1)}</td>
                <td className="range-cell">{season && <><small>{text(f, season.low)}</small><span className="range-bar"><i style={{ left: `${Math.max(0, Math.min(100, (p.value - season.low) / (season.high - season.low || 1) * 100))}%` }} /></span><small>{text(f, season.high)}</small>{off && <small className="off"> {off} it</small>}</>}</td>
                <td><Spark values={s.slice(-53).map((q) => q.value)} title={`${f.name}, one year`} /></td>
              </tr>); })}</tbody>)}
        </table>}
        <p className="muted term-note">{chosen.about} A click on a line shows it above. {gap > 0 && `${gap} week${gap === 1 ? " is" : "s are"} missing before the newest one. `}
          Oil is published on Wednesdays and gas on Thursdays at 10:30 in New York, later in weeks with a holiday. Weekly figures are estimates from surveys; the monthly ones that follow later are more exact.
          Tankers through the straits: <button type="button" className="link" onClick={() => runIn(i, { symbol: null, fn: FN("SHIP"), arg: "" })}>SHIP</button>. Source: <Source href="https://www.eia.gov">US Energy Information Administration</Source>; changes and averages calculated here.</p>
      </div>
    </div>
  );
}
