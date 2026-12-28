/** "Many ideas at once" of the Research tab (D-148): over a hundred known ideas on the same prices, against what luck alone shows. */
import { useMemo, useRef, useState } from "react";

import { ApiError, api, type DataSelection, type Meta } from "../api";
import { conditionRule, lengthText, move, odds, scanTable, side, type Idea, type ScanResponse, type ScanRow } from "../lab";
import { formatIso, percent, type Zone } from "../format";
import { HypotheticalNotice } from "../legal/Notices";
import { download, fileName, toCsv } from "../terminal/export";
import { addRow } from "../trials";
import { DataSelector, defaultSymbol } from "./DataSelector";
import { Step } from "./Forms";
import { LuckChart } from "./LabCharts";
import { FurtherMarkets, loadMarkets, NO_FURTHER, type Further } from "./LabMarkets";
import { LoadBar } from "./RankingBacktest";

interface Props { meta: Meta; zone: Zone; ideas: Idea[]; onLook: (row: ScanRow, selection: DataSelection, further: Further) => void }
const HOLDS = ["1", "3", "6", "12", "24", "48", "96"], FIRST = 30;

/** Up to three whole numbers of candles. */
export function parseHolds(text: string): number[] {
  const all = [...new Set(text.split(/[,\s]+/).filter(Boolean).map(Number))];
  if (!all.length || all.length > 3 || all.some((h) => !Number.isInteger(h) || h < 1 || h > 1000)) throw new Error("Holding times: one to three whole numbers of candles from 1 to 1000, separated by commas.");
  return all.sort((a, b) => a - b);
}
/** The result in one sentence: how much more than luck was found. */
export function scanWords(o: ScanResponse): { level: "good" | "warn" | "bad"; title: string; text: string } {
  const f = o.found, luck = `Of ${o.tests} tests ${f.passed} look good on their own (chance below 1 in 20). With pure luck it would be about ${f.luck_mean.toFixed(0)}, and in one of twenty worlds of pure luck ${f.luck_high.toFixed(0)} or more.`;
  if (f.stand_out) return { level: "good", title: f.stand_out === 1 ? "One idea is stronger than the best one of luck" : `${f.stand_out} ideas are stronger than the best one of luck`, text: `${luck} Look at them one by one: do they hold in the unseen part, after costs, and in other markets?` };
  if (f.passed > f.luck_high) return { level: "warn", title: "More ideas than luck explains, but none stands out", text: `${luck} There is something in these prices, but the test cannot say which idea it is. More data or more markets can.` };
  return { level: "bad", title: "Nothing here that luck does not show as well", text: `${luck} The best idea of a list always looks good; this one is not better than the best of luck.` };
}

export function ScanLab({ meta, zone, ideas, onLook }: Props) {
  const [selection, setSelection] = useState<DataSelection>({ symbol: defaultSymbol(meta), interval: "1h", source: meta.default_source, days: (meta.lookback_options["1h"] ?? []).includes(365) ? 365 : meta.default_lookback_days["1h"] ?? 180 });
  const [further, setFurther] = useState<Further>(NO_FURTHER), [holds, setHolds] = useState("12"), [off, setOff] = useState<string[]>(["Positioning"]), [compare, setCompare] = useState<"any" | "hour">("any");
  const [out, setOut] = useState<ScanResponse | null>(null), [used, setUsed] = useState<{ selection: DataSelection; further: Further } | null>(null), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState<{ text: string; share: number } | null>(null);
  const cancelled = useRef(false), groups = useMemo(() => [...new Set(ideas.map((i) => i.group))], [ideas]);
  const spec = meta.symbols.find((s) => s.symbol === selection.symbol), positioning = !!spec?.has_positioning_data && !further.pick, possible = (g: string) => (g === "Positioning" ? positioning : g === "Home exchange" ? !!spec?.home_market && ["1m", "5m", "15m", "30m", "1h"].includes(selection.interval) : true);
  const chosen = groups.filter((g) => possible(g) && !off.includes(g));
  const run = async () => {
    setError(null);
    cancelled.current = false;
    try {
      const h = parseHolds(holds), others = await further.markets(meta, selection.symbol), at = Date.now();
      if (!chosen.length) throw new Error("Choose at least one group of ideas.");
      if (others.length && !(await loadMarkets([selection.symbol, ...others], selection, (text, share) => setBusy({ text, share }), () => cancelled.current))) return;
      setBusy({ text: "Testing", share: 1 });
      const got = await api.scan({ ...selection, symbols: others, holds: h, groups: chosen, compare, positioning: chosen.includes("Positioning") });
      if (cancelled.current) return;
      setOut(got);
      setUsed({ selection, further });
      // Every idea counts as a rule tried, the good ones and the bad ones.
      addRow("scan", `${got.tests} ideas on ${got.markets.length > 3 ? `${got.markets.length} markets` : got.markets.join(", ")} ${got.interval}: ${got.found.stand_out} stand out`, got.rows.map((r) => conditionRule(r.section, r.hold, got.markets, got.interval)), at);
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : String(e));
    } finally { setBusy(null); }
  };
  return (
    <>
      <Step n={1} title="Market and data" hint="All ideas are tested on the same candles. A year of hourly candles is a good start." id="sc-step-market">
        <div className="param-row"><DataSelector meta={meta} value={selection} onChange={setSelection} idPrefix="sc" /></div>
        <FurtherMarkets id="sc" meta={meta} value={further} onChange={setFurther} />
      </Step>
      <Step n={2} title="Ideas" hint="Known ideas from books and forums, none of them picked because it works. The clock times show what luck looks like." id="sc-step-ideas">
        <div className="param-row" role="group" aria-label="Groups of ideas">{groups.map((g) => (
          <label key={g} className="check" title={possible(g) ? "" : g === "Positioning" ? "For Bitcoin and Ether alone: funding, open interest and long/short figures" : "For stocks, metals and currencies with candles of 1 hour or less"}>
            <input type="checkbox" data-group={g} disabled={!possible(g)} checked={chosen.includes(g)} onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== g) : [...off, g])} /> {g} <span className="muted">{ideas.filter((i) => i.group === g).length}</span></label>))}</div>
      </Step>
      <Step n={3} title="What to measure" hint="Every further holding time adds as many tests again, and more chances for luck." id="sc-step-settings">
        <div className="param-row">
          <label>Holding times (candles, up to 3)<input id="sc-holds" list="sc-hold-list" value={holds} size={12} onChange={(e) => setHolds(e.target.value)} /><datalist id="sc-hold-list">{HOLDS.map((h) => <option key={h} value={h} />)}</datalist></label>
          {selection.interval !== "1d" && <label title="Compared with the same hour, only what the idea adds is left. The clock times then show nothing by design.">Compared with
            <select id="sc-compare" value={compare} onChange={(e) => setCompare(e.target.value as typeof compare)}><option value="any">any moment</option><option value="hour">the same time of day</option></select></label>}
        </div>
      </Step>
      <Step n={4} title="Run" id="sc-step-run">
        <div className="param-row"><button id="sc-run" type="button" className="primary" disabled={!!busy} onClick={() => void run()}>{busy ? "Testing…" : `Test ${ideas.filter((i) => chosen.includes(i.group)).length} ideas`}</button>
          <span className="muted small">Every idea is counted in the research log, so later results have to be better.</span></div>
        {busy && busy.share < 1 && <LoadBar id="sc-load" text={busy.text} share={busy.share} onCancel={() => { cancelled.current = true; setBusy(null); }} />}
        {error && <div id="sc-error" className="banner" role="alert">{error}</div>}
      </Step>
      {out && used && <ScanResults out={out} zone={zone} onLook={(r) => onLook(r, used.selection, used.further)} />}
    </>
  );
}

type Sort = "z" | "unseen_net_bps" | "count" | "q";
export function ScanResults({ out, zone, onLook }: { out: ScanResponse; zone: Zone; onLook: (row: ScanRow) => void }) {
  const [sort, setSort] = useState<Sort>("z"), [group, setGroup] = useState(""), [every, setEvery] = useState(false), [nowOnly, setNowOnly] = useState(false), words = scanWords(out), u = out.unseen, several = out.holds.length > 1;
  const current = out.rows.filter((r) => r.now.length > 0);
  const value = (r: ScanRow) => (sort === "z" ? Math.abs(r.z) : sort === "q" ? -r.q : sort === "count" ? r.count : r.unseen_net_bps ?? -1e9), rows = out.rows.filter((r) => (!group || r.group === group) && (!nowOnly || r.now.length > 0)).sort((a, b) => value(b) - value(a)), listed = every ? rows : rows.slice(0, FIRST);
  const head = (id: Sort, label: string, title: string) => <th title={title} aria-sort={sort === id ? "descending" : undefined}><button type="button" className="th-sort" data-sort={id} onClick={() => setSort(id)}>{label}{sort === id ? " ↓" : ""}</button></th>;
  const save = () => download(fileName(["ideas", ...out.markets.slice(0, 3), out.interval], new Date(), "csv"), new Blob([toCsv([scanTable(out)], ["All ideas tested, the good and the bad ones. Past prices, not a promise."])], { type: "text/csv" }));
  return (
    <section id="sc-results" className="results">
      <h3 className="results-title">{out.tests} tests on {out.markets.length > 3 ? `${out.markets.length} markets` : out.markets.join(", ")}, {out.interval} candles since {formatIso(out.window.start, zone).slice(0, 10)}</h3>
      <HypotheticalNotice />
      <div id="sc-verdict" className={`verdict ${words.level}`}><b>{words.title}.</b> {words.text}</div>
      {out.warnings.length > 0 && <ul className="warnings">{out.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
      <LuckChart id="sc-luck" title="Strength of every idea (z), from the strongest to the weakest" {...out.luck} needed={out.needed_z} names={out.rows.map((r) => `${r.name}${several ? `, ${r.hold} candles` : ""}`)} onPick={(k) => onLook(out.rows[k]!)} />
      <p className="small" id="sc-unseen">In the unseen part <b>{u.kept} of {u.of}</b> ideas kept their direction ({u.of ? percent(u.kept / u.of * 100, 0) : "–"}; without any edge it would be about half).
        {u.good_of > 0 && <> Of those that looked good at first, {u.good_kept} of {u.good_of} kept it, and {u.good_earned} earned their costs there.</>}</p>
      <div className="param-row">
        <label>Group<select id="sc-group" value={group} onChange={(e) => setGroup(e.target.value)}><option value="">All</option>{[...new Set(out.rows.map((r) => r.group))].map((g) => <option key={g} value={g}>{g}</option>)}</select></label>
        <label className="check" title="Ideas whose condition holds at the newest complete candle, each with what followed it before"><input id="sc-now" type="checkbox" checked={nowOnly} onChange={(e) => setNowOnly(e.target.checked)} /> Only what is true right now <span className="muted">{current.length}</span></label>
        <button id="sc-save" type="button" onClick={save}>Save the table as a file</button><span className="muted small">Click an idea to look at it closely.</span>
      </div>
      {nowOnly && <p className="small" id="sc-now-note">{current.length
        ? "These conditions hold at the newest complete candle. The columns say what followed them in the past, which is not what will happen now. Read the luck column first: most of them told nothing."
        : "None of these ideas is true at the newest complete candle."}</p>}
      <div className="table-wrap"><table id="sc-table">
        <thead><tr><th>Idea</th><th title="Whether the condition holds at the newest complete candle">Now</th>{several && <th>Held for</th>}{head("count", "Cases", "In the first part")}<th title="After a case against any moment, first part">Difference</th>{head("z", "z", "Difference in standard deviations of what chance gives. The list starts with the largest, up or down")}<th title="On its own, without counting the other ideas">Chance does it in</th>
          {head("q", "Luck in such a list", "If you took all ideas up to this one, this share of them is expected to be luck (Benjamini and Hochberg)")}<th>Unseen cases</th><th>Difference, unseen</th>{head("unseen_net_bps", "Left after costs, unseen", "Average result per case in the direction found in the first part")}</tr></thead>
        <tbody>{listed.map((r) => <tr key={`${r.id}${r.hold}`} data-idea={r.id} className={r.stands_out ? "selected" : ""} style={{ cursor: "pointer" }} onClick={() => onLook(r)}>
          <th scope="row"><button type="button" className="link" title={`${r.group}. Look at it closely`}>{r.name}</button></th><td data-now={r.now.length > 0 ? "1" : "0"} title={r.now.join(", ")}>{r.now.length === 0 ? "–" : out.markets.length === 1 ? "true" : `${r.now.length} of ${out.markets.length}`}</td>{several && <td>{r.hold}</td>}<td>{r.count}</td><td className={side(r.diff_bps)}>{move(r.diff_bps)}</td><td>{r.z.toFixed(2)}</td><td>{odds(r.p)}</td><td>{percent(r.q * 100, 0)}</td>
          <td>{r.unseen_count}</td><td className={side(r.unseen_diff_bps)}>{move(r.unseen_diff_bps)}{r.kept === false ? " ↺" : ""}</td><td className={side(r.unseen_net_bps)}>{move(r.unseen_net_bps)}</td></tr>)}</tbody></table></div>
      {rows.length > FIRST && !every && <button type="button" className="btn ghost" id="sc-more" onClick={() => setEvery(true)}>Show all {rows.length}</button>}
      <p className="muted small">Held for {out.holds.map((h) => `${h} candles (${lengthText(h, out.interval)})`).join(", ")}. An idea needs |z| ≥ {out.needed_z.toFixed(2)} to beat the best one of {out.worlds.toLocaleString("en-US")} worlds of pure luck, in which the same ideas meet the same prices at the wrong time. ↺: the unseen part went the other way.
        {out.skipped.length > 0 && <> Not judged, too few cases: {out.skipped.slice(0, 12).map((s) => s.name).join("; ")}{out.skipped.length > 12 ? ` and ${out.skipped.length - 12} more` : ""}.</>}</p>
    </section>
  );
}
