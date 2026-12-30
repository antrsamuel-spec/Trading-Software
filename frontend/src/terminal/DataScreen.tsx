/** DATA (D-144): choose a set of data, look at it, save it as a file for a spreadsheet. */
import { WindowTools } from "../components/WindowTools";
import { useEffect, useRef, useState } from "react";

import { Choice } from "./economyParts";
import { coinFor, DATASETS, MOST, periods, readWish, stamp, windowFor, type Cell, type DataGroup, type Sheet } from "./datasets";
import { download, fileName, setTable, toCsv, type Table } from "./export";
import type { ScreenProps } from "./parts";
import { setPage } from "./store";

/** A column's name and what stands in it. */
export type Column = [name: string, about: string];
const GROUPS: DataGroup[] = ["Prices", "Options", "Economy", "World"];
const span = (d: number) => (d === 1 ? "1 day" : d < 365 ? `${d} days` : d === 365 ? "1 year" : `${Math.round(d / 365)} years`);
const text = (v: Cell): string => (v === null ? "" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v));
const size = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1000))} kB` : `${(bytes / 1e6).toFixed(1)} MB`);

export function DataPage({ i, page, symbol, visible }: ScreenProps) {
  const { set, interval, days } = readWish(page.arg), coin = coinFor(symbol?.base_asset), binance = symbol?.binance_symbol ?? null;
  const key = `${set.word}:${set.market ? binance : set.coin ? coin : ""}:${interval}:${days}`;
  const [got, setGot] = useState<{ key: string; sheet: Sheet; at: number } | null>(null), [busy, setBusy] = useState<{ key: string; share: number } | null>(null), [problem, setProblem] = useState<{ key: string; text: string } | null>(null), [said, setSaid] = useState("");
  const stop = useRef<AbortController | null>(null);
  useEffect(() => { setSaid(""); return () => { stop.current?.abort(); stop.current = null; setBusy(null); }; }, [key]);
  const go = (word: string, step = interval, d = days) => setPage(i, { arg: [word, word === set.word ? step.toUpperCase() : "", word === set.word && d ? String(d) : ""].filter(Boolean).join(" ") });
  const load = async () => {
    stop.current?.abort();
    const c = new AbortController(), now = Date.now(); stop.current = c;
    setBusy({ key, share: 0 }); setProblem(null); setSaid("");
    try {
      const sheet = await set.load({ binance, coin, interval, ...windowFor(days, now) }, { tell: (share) => { if (!c.signal.aborted) setBusy({ key, share }); }, signal: c.signal });
      if (c.signal.aborted) return;
      setGot({ key, sheet, at: now });
    } catch (e) { if (!c.signal.aborted) setProblem({ key, text: e instanceof Error ? e.message : String(e) }); }
    if (stop.current === c) { stop.current = null; setBusy(null); }
  };
  const ready = got?.key === key ? got : null, working = busy?.key === key ? busy : null, wrong = problem?.key === key ? problem.text : null;
  const title = [set.market ? page.symbol : set.coin ? coin : "", set.name, interval, days ? span(days) : ""].filter(Boolean).join(", ");
  const save = () => {
    if (!ready) return;
    const file = new Blob(["\ufeff", toCsv([whole.current()!], [title, `Loaded ${stamp(ready.at)} UTC`, `Source: ${set.source}`])], { type: "text/csv;charset=utf-8" });
    download(fileName([set.market ? page.symbol : set.coin ? coin : "", set.word, interval, days ? `${days}d` : ""], new Date(ready.at), "csv"), file);
    setSaid(`Saved ${ready.sheet.rows.length.toLocaleString("en-US")} lines (${size(file.size)}).`);
  };
  // The ⤓ of the title bar saves the same: every line, not only those shown.
  const whole = useRef<() => Table | null>(() => null);
  whole.current = () => (ready ? { head: ready.sheet.head, rows: ready.sheet.rows.map((r) => r.map(text)) } : null);
  useEffect(() => { setTable(i, () => whole.current()); return () => setTable(i, null); }, [i]);
  const rows = ready?.sheet.rows ?? [], shown = rows.length > 12 ? [...rows.slice(0, 6), null, ...rows.slice(-5)] : rows;
  return (
    <div className="term-screen">
      <WindowTools>
        <label className="muted">Data <select id={`data-set-${i}`} value={set.word} onChange={(e) => go(e.target.value)}>{GROUPS.map((g) => <optgroup key={g} label={g}>{DATASETS.filter((d) => d.group === g).map((d) => <option key={d.word} value={d.word}>{d.name}</option>)}</optgroup>)}</select></label>
        {set.intervals && <Choice label="Time step" value={interval} options={set.intervals.map((x) => [x, x])} onPick={(v) => go(set.word, v)} />}
        {set.days && <div className="timeframes" role="group" aria-label="Period">{periods(set, interval).map((p) => <button key={p.days} type="button" aria-pressed={p.days === days} disabled={!p.fits} title={p.fits ? undefined : `More than ${MOST.toLocaleString("en-US")} lines: choose a longer time step`} onClick={() => go(set.word, interval, p.days)}>{span(p.days)}</button>)}</div>}
        {!ready && <button type="button" className="primary" data-do="load" disabled={!!working || !visible} onClick={() => void load()}>{working ? `Loading…${working.share ? ` ${Math.round(working.share * 100)} %` : ""}` : "Get the data"}</button>}
        {ready && <button type="button" className="primary" data-do="save" disabled={!rows.length} onClick={save}>Save as CSV file</button>}
        {ready && <button type="button" className="btn ghost" data-do="again" onClick={() => void load()}>Load again</button>}
      </WindowTools>
      {wrong && <div className="banner" role="alert">{wrong}</div>}
      <div className="term-scroll">
        <p className="term-note"><b>{title}.</b> <span className="muted">{set.about}</span></p>
        {ready && <p className="term-note" id={`data-count-${i}`} role="status">{rows.length ? `${rows.length.toLocaleString("en-US")} lines, loaded ${stamp(ready.at)} UTC. ` : "Nothing is recorded or published for this period. "}{said}</p>}
        {rows.length > 0 && <table className="term-table" id={`data-rows-${i}`}>
          <thead><tr>{ready!.sheet.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{shown.map((r, n) => (r ? <tr key={n}>{r.map((v, c) => (c ? <td key={c}>{text(v)}</td> : <th key={c} scope="row">{text(v)}</th>))}</tr> : <tr key="gap" className="part"><th colSpan={ready!.sheet.head.length}>… {(rows.length - 11).toLocaleString("en-US")} more lines are in the file …</th></tr>))}</tbody>
        </table>}
        <dl className="data-columns" aria-label="What the columns mean">{set.columns.map(([n, a]) => <div key={n}><dt>{n}</dt><dd>{a}</dd></div>)}</dl>
        <p className="muted term-note">Your browser asks the source itself and builds the file; nothing is kept here. The files open in Excel, LibreOffice and Python; numbers use a point, times are UTC. Source: {set.source}. Mind the source's terms if you pass data on.
          What a single panel shows is saved with the ⤓ in its title bar.</p>
      </div>
    </div>
  );
}
