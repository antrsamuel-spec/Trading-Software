/**
 * COT: who holds the futures (D-151). The weekly reports of the US regulator CFTC, loaded and stamped with their
 * publication by the engine, so that this page and a test read the same numbers.
 */
import { useEffect, useState } from "react";

import { api, type CotMarket, type CotReports, type CotRow } from "../api";
import { LinesChart } from "../components/LinesChart";
import { formatDay, type Zone } from "../format";
import { openCondition } from "../lab";
import { COMPARE_COLORS, palette } from "../theme";
import { WindowTools } from "../components/WindowTools";
import { side, useLoad, type ScreenProps } from "./parts";
import { setPage } from "./store";

/** Who is in each group, by kind of report. */
export const GROUPS = {
  financial: { spec: "Hedge funds", inst: "Asset managers", dealer: "Banks and dealers", small: "Small traders" },
  commodity: { spec: "Funds (managed money)", inst: "Swap dealers", dealer: "Producers and merchants", small: "Small traders" },
} as const;
export const UNUSUAL = 1.5;

export const signed = (v: number | null | undefined, digits = 1): string => (v === null || v === undefined ? "–" : `${v > 0 ? "+" : v < 0 && Number(v.toFixed(digits)) !== 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}`);
const published = (row: CotRow) => formatDay(row.published);

/** One sentence about the newest report. */
export function inWords(r: CotReports): string {
  const last = r.rows[r.rows.length - 1];
  if (!last || last.spec === null) return "No report.";
  const who = GROUPS[r.kind].spec, how = last.spec_z === null ? "" : Math.abs(last.spec_z) >= UNUSUAL
    ? ` That is unusually ${last.spec_z > 0 ? "long" : "short"} for them: ${signed(last.spec_z)} deviations from their last twelve months.`
    : ` That is within their usual range of the last twelve months (${signed(last.spec_z)} deviations).`;
  return `${who} held ${Math.abs(last.spec).toFixed(1)}% of all open contracts more ${last.spec >= 0 ? "long than short" : "short than long"} on ${last.report} (${signed(last.spec_chg)} points against the report before; public since ${published(last)}).${how}`;
}

const useWhole = (visible: boolean) => {
  const [done, setDone] = useState(0);
  const got = useLoad(visible ? async () => {
    const { markets } = await api.cotMarkets(), out: { m: CotMarket; r: CotReports | null }[] = [];
    for (const m of markets) { out.push({ m, r: await api.cot(m.name).catch(() => null) }); setDone(out.length); }
    if (out.every((x) => !x.r)) throw new Error("The CFTC's reports could not be loaded. Check the connection.");
    return out;
  } : null, "cot:all");
  return { ...got, done };
};

function Overview({ i, visible }: { i: number; visible: boolean }) {
  const { data, error, done } = useWhole(visible);
  const rows = (data ?? []).flatMap(({ m, r }) => (r && r.rows.length ? [{ m, last: r.rows[r.rows.length - 1]! }] : []))
    .sort((a, b) => Math.abs(b.last.spec_z ?? 0) - Math.abs(a.last.spec_z ?? 0));
  return (
    <div className="term-scroll">
      {error && <div className="banner" role="alert">{error}</div>}
      {!data && !error && <p className="muted term-note">Loading the reports: {done} markets…</p>}
      {rows.length > 0 && <>
        <table className="term-table" id={`cot-all-${i}`}>
          <thead><tr><th>Market</th><th className="wide name-col">What</th><th title="The day the positions were held">Report of</th><th title="Hedge funds or managed money: long minus short, in percent of all open contracts">Funds net %</th><th title="Against the report before">Change</th><th title="In standard deviations of the funds' own last twelve months">How unusual</th><th title="Asset managers, or swap dealers in commodities">Institutions %</th><th title="Banks and dealers, or producers and merchants in commodities">Dealers %</th></tr></thead>
          <tbody>{rows.map(({ m, last }) => (
            <tr key={m.name} data-market={m.name} style={{ cursor: "pointer" }} onClick={() => setPage(i, { arg: m.name })}>
              <th scope="row"><button type="button" className="link">{m.name}</button></th><td className="wide name-col muted">{m.title}</td><td>{last.report}</td>
              <td className={side(last.spec)}>{signed(last.spec)}</td><td className={side(last.spec_chg)}>{signed(last.spec_chg)}</td>
              <td className={Math.abs(last.spec_z ?? 0) >= UNUSUAL ? "clear" : ""}>{signed(last.spec_z)}</td><td>{signed(last.inst)}</td><td>{signed(last.dealer)}</td>
            </tr>))}</tbody>
        </table>
        <p className="muted term-note">Sorted by how unusual the funds' position is for them. Positions are public days after they were held, and everybody can read them. Click a market for its history.</p>
      </>}
    </div>
  );
}

function Detail({ i, name, zone, visible, meta }: { i: number; name: string; zone: Zone; visible: boolean; meta: ScreenProps["meta"] }) {
  const { data, error } = useLoad(visible ? () => api.cot(name) : null, `cot:${name}`, 3_600_000);
  if (error && !data) return <div className="banner" role="alert">{error}</div>;
  if (!data) return <p className="muted term-note">Loading the reports…</p>;
  const groups = GROUPS[data.kind], last = data.rows[data.rows.length - 1], traded = meta.symbols.find((s) => s.symbol === name && s.binance_symbol);
  const line = (key: "spec" | "inst" | "dealer" | "small" | "oi", label: string, color: string) => ({ name: label, color, points: data.rows.flatMap((r) => (r[key] === null ? [] : [{ time: Date.parse(`${r.report}T12:00:00Z`) / 1000, value: r[key]! }])) });
  const test = (op: "gt" | "lt") => openCondition({
    section: { mode: "all", rules: [{ left: { kind: "indicator", id: "cot_spec_z", output: "value", params: { market: name } }, op, right: { kind: "value", value: op === "gt" ? UNUSUAL : -UNUSUAL } }] },
    hold: 5, selection: { symbol: name, interval: "1d", source: "binance", days: 1095 },
  });
  return (
    <div className="term-scroll">
      <p className="term-note" id={`cot-verdict-${i}`} data-spec={last?.spec ?? ""}>{inWords(data)}</p>
      <LinesChart id={`cot-chart-${i}`} title={`${data.title}: long minus short, percent of all open contracts`} zone={zone} dates level={0}
        lines={[line("spec", groups.spec, COMPARE_COLORS[0]!), line("inst", groups.inst, COMPARE_COLORS[1]!), line("dealer", groups.dealer, COMPARE_COLORS[2]!), line("small", groups.small, palette.muted)]} />
      <LinesChart id={`cot-oi-${i}`} title="All open contracts" zone={zone} dates precision={0} lines={[line("oi", "Open contracts", palette.accent)]} />
      {traded
        ? <div className="term-tools" id={`cot-test-${i}`}><span className="muted">What did {name} do afterwards?</span>
            <button type="button" className="btn ghost" data-test="long" onClick={() => test("gt")}>Test “funds unusually long”</button>
            <button type="button" className="btn ghost" data-test="short" onClick={() => test("lt")}>Test “funds unusually short”</button></div>
        : <p className="muted term-note">The app has no prices for {name}. A rule about another market can still use this report: “Futures positioning (CFTC)” in the Builder.</p>}
      <p className="muted small term-note">Source: U.S. Commodity Futures Trading Commission (CFTC), Commitments of Traders, futures only. A test uses each report from the day it was published, not from the day of the positions.</p>
    </div>
  );
}

export function CotScreen({ i, page, meta, symbol, zone, visible }: ScreenProps) {
  const { data: list } = useLoad(visible ? () => api.cotMarkets() : null, "cot:list");
  const word = page.arg.trim().toUpperCase(), names = list?.markets.map((m) => m.name) ?? [];
  const name = word === "ALL" ? null : names.includes(word) ? word : symbol && names.includes(symbol.symbol) ? symbol.symbol : null;
  useEffect(() => { if (word && word !== "ALL" && list && !names.includes(word)) setPage(i, { arg: "ALL" }); }, [word, list]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="term-screen">
      <WindowTools>
        <div className="timeframes" role="group" aria-label="View">
          <button type="button" data-choice="ALL" aria-pressed={!name} onClick={() => setPage(i, { arg: "ALL" })}>All markets</button>
          {names.map((n) => <button key={n} type="button" data-choice={n} aria-pressed={n === name} onClick={() => setPage(i, { arg: n })}>{n}</button>)}
        </div>
      </WindowTools>
      {name ? <Detail i={i} name={name} zone={zone} visible={visible} meta={meta} /> : <Overview i={i} visible={visible} />}
    </div>
  );
}
