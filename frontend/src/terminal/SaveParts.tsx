/** Taking things with you (D-128): the save menu in every panel's title, and SAVE, everything you made as one file. */
import { useEffect, useRef, useState } from "react";

import { api } from "../api";

import { formatFull } from "../format";
import { CREDITS } from "../legal/Notices";
import { BACKUP_KEYS, collect, readBackup, restore, writeBackup, type Backup } from "./backup";
import { download, fileName, panelPicture, tablesOf, toCsv, toTabs } from "./export";
import { pull, push, recorderCall, syncState } from "../sync";
import { FN } from "./functions";
import type { ScreenProps } from "./parts";
import type { Page } from "./store";

const sourceOf = (fn: string): string => {
  const g = FN(fn).group;
  return g === "Options and risk" ? `${CREDITS.binance} ${CREDITS.deribit ?? ""}`.trim() : g === "Economy" ? "Official figures (BIS, ECB, Frankfurter, BLS, US Treasury); see Legal, data sources" : CREDITS.binance ?? "";
};

/** "⤓" in the title bar. What cannot be saved as a table is offered as a picture only. */
export function SaveMenu({ i, page }: { i: number; page: Page }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null), [tables, setTables] = useState(0), [said, setSaid] = useState<string | null>(null), button = useRef<HTMLButtonElement>(null), menu = useRef<HTMLDivElement>(null);
  const panel = () => document.getElementById(`term-panel-${i + 1}`)!, body = () => panel().querySelector(".term-body")!, f = FN(page.fn);
  useEffect(() => {
    if (!at) return;
    const away = (e: Event) => { if (!(e.target instanceof Node && (menu.current?.contains(e.target) || button.current?.contains(e.target)))) setAt(null); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setAt(null); button.current?.focus(); } };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", key);
    menu.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [at]);
  useEffect(() => { if (!said) return; const t = window.setTimeout(() => setSaid(null), 4000); return () => window.clearTimeout(t); }, [said]);
  const names = () => [f.market ? page.symbol : "", page.fn, page.arg.slice(0, 40)], title = () => `${f.market ? `${page.symbol} ` : ""}${f.name}${page.arg ? ` (${page.arg})` : ""}`;
  const run = async (job: () => Promise<string> | string) => { setAt(null); try { setSaid(await job()); } catch (e) { setSaid(e instanceof Error ? e.message : String(e)); } };
  const stamp = (now: Date) => `${now.toISOString().slice(0, 16).replace("T", " ")} UTC`;
  const csv = () => run(() => {
    const now = new Date(), t = tablesOf(i, body());
    download(fileName(names(), now, "csv"), new Blob(["\ufeff", toCsv(t, [title(), `Saved ${stamp(now)}`, sourceOf(page.fn)])], { type: "text/csv;charset=utf-8" }));
    return `Saved ${t.reduce((a, x) => a + x.rows.length, 0)} lines.`;
  });
  const copy = () => run(async () => { const t = tablesOf(i, body()); await navigator.clipboard.writeText(toTabs(t)); return `Copied ${t.reduce((a, x) => a + x.rows.length, 0)} lines.`; });
  const picture = () => run(async () => { const now = new Date(); download(fileName(names(), now, "png"), await panelPicture(panel(), `${title()}, ${stamp(now)}. ${sourceOf(page.fn)}`)); return "Picture saved."; });
  return (
    <span className="term-save">
      <button type="button" ref={button} className="term-key" id={`term-save-${i + 1}`} aria-label="Save" aria-haspopup="menu" aria-expanded={!!at} title="Save what this panel shows" onClick={() => {
        const r = button.current!.getBoundingClientRect();
        setTables(tablesOf(i, body()).length);
        setAt(at ? null : { x: r.right, y: r.bottom + 3 });
      }}>⤓</button>
      {said && <span className="term-said" role="status">{said}</span>}
      {at && <div className="term-menu-pop" role="menu" ref={menu} style={{ right: window.innerWidth - at.x, top: at.y }}>
        <button type="button" role="menuitem" data-save="csv" disabled={!tables} onClick={() => void csv()}>Table as CSV file</button>
        <button type="button" role="menuitem" data-save="copy" disabled={!tables} onClick={() => void copy()}>Copy for a spreadsheet</button>
        <button type="button" role="menuitem" data-save="png" onClick={() => void picture()}>Picture (PNG)</button>
        {!tables && <p className="muted">This panel shows no table.</p>}
      </div>}
    </span>
  );
}

/** The market data kept in this browser, its limit, and clearing it (item 24). */
function Downloaded() {
  const [state, setState] = useState<{ bytes: number; limit_mb: number } | null>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => { api.cache().then(setState).catch(() => setGone(true)); }, []);
  const change = (c: { limit_mb?: number; clear?: boolean }) => void api.changeCache(c).then(setState).catch(() => setGone(true));
  if (gone || !state) return null;
  return (
    <div id="downloaded">
      <h3>Downloaded market data</h3>
      <p>{(state.bytes / 1_000_000).toFixed(1)} MB of candles and trades is kept in this browser, so it is not downloaded again. Beyond the limit, what was downloaded longest ago is removed.</p>
      <p><label>Limit <select id="cache-limit" value={state.limit_mb} onChange={(e) => change({ limit_mb: Number(e.target.value) })}>
        {[...new Set([100, 250, 500, 1000, 2000, state.limit_mb])].sort((a, b) => a - b).map((mb) => <option key={mb} value={mb}>{mb} MB</option>)}
      </select></label> <button type="button" className="btn ghost" id="cache-clear" onClick={() => change({ clear: true })}>Clear downloaded data</button></p>
    </div>
  );
}

/** The same backup, encrypted and kept on your own recorder (item 29). */
function OwnCopy({ busy, run, say, found }: { busy: boolean; run: (job: () => Promise<void>) => Promise<void>; say: (s: string) => void; found: (b: Backup) => void }) {
  const [pass, setPass] = useState(""), [newer, setNewer] = useState<number | null>(null);
  const send = (over?: number) => run(async () => {
    const got = await push(recorderCall, writeBackup(await collect()), pass, Date.now(), over);
    setNewer(got.done ? null : got.rev);
    if (got.done) say(`Sent, encrypted: revision ${got.rev}.`);
  });
  const test = () => run(async () => {
    const { rev, text } = await pull(recorderCall, pass), b = readBackup(text), now = await collect();
    say(`Restore test passed: revision ${rev}, saved ${b.saved.slice(0, 16).replace("T", " ")} UTC, opens and holds ${Object.keys(b.settings).length} settings, ${b.strategies.length} strategies and ${b.portfolios.length} portfolios (this browser now: ${Object.keys(now.settings).length}, ${now.strategies.length}, ${now.portfolios.length}). Nothing was changed.`);
  });
  const get = () => run(async () => { const { rev, text } = await pull(recorderCall, pass); found(readBackup(text)); syncState({ rev }); });
  return (
    <div id="save-sync">
      <h3>A copy on your own recorder</h3>
      <p className="muted">Encrypted in this browser before it is sent. The passphrase is not stored anywhere: without it the copy cannot be opened by anyone, you included.</p>
      <p><label>Passphrase <input id="sync-pass" type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} /></label>{" "}
        <button type="button" className="btn ghost" id="sync-send" disabled={busy || !pass} onClick={() => void send()}>Send a copy</button>{" "}
        <button type="button" className="btn ghost" id="sync-test" disabled={busy || !pass} onClick={() => void test()}>Test the copy</button>{" "}
        <button type="button" className="btn ghost" id="sync-get" disabled={busy || !pass} onClick={() => void get()}>Get it back</button></p>
      {newer !== null && <div className="banner" role="alert" id="sync-conflict">The recorder holds a newer copy (revision {newer}), made on another device or browser. Get it back first, or{" "}
        <button type="button" className="link" onClick={() => void send(newer)}>replace it with what is here</button>.</div>}
    </div>
  );
}

const NAMES: Record<string, string> = { "appearance.v1": "Appearance", "chart.workspace.v1": "Chart layout (before the desktop)", "chart.tabs.v1": "Chart tabs (before the desktop)", "stage.v1": "Start screen", "templates.v1": "Settings templates", "recorder.v1": "Recorder address", "keys.v1": "Keyboard shortcuts", "columns.v1": "Hidden table columns", "zone.v1": "Time zone", "favourites.v1": "Favourite pages", "news.filter.v1": "Muted words and order of the headlines", "symbols.favourite.v1": "Favourite markets", "connections.v1": "Connected data sources", "academy.v1": "Progress in the Academy", "academy.guideSide": "Side of the lesson guide", "research.trials": "Number of signals tested", "trials.v1": "Research log",
  "alerts.v1": "Condition alerts", "news.v1": "News alerts", "chart.drawings.v1": "Drawings", "chart.drawbar.v1": "Drawing bar", "chart.setups.v1": "Chart setups", "alarms.v1": "Price alarms", "terminal.v1": "Desktops, lists and screens", "terminal.backup.v1": "Desktop before it was rebuilt", "risk.v1": "Positions in RISK", "options.v1": "Coins whose options are recorded",
  "notes.v1": "Notes", "news.searches.v1": "News searches", "forward.v1": "Locked tests", "forwardrun.v1": "Forward tests of strategies", "journal.v1": "Trade journal", "prop.v1": "Prop firm rules", "sync.v1": "Copy state" };

/** SAVE: a copy of everything you made, and putting it back. */
export function SaveAll({ zone }: ScreenProps) {
  const [busy, setBusy] = useState(false), [said, setSaid] = useState<string | null>(null), [problem, setProblem] = useState<string | null>(null), [found, setFound] = useState<Backup | null>(null), file = useRef<HTMLInputElement>(null);
  const run = async (job: () => Promise<void>) => { setBusy(true); setProblem(null); setSaid(null); try { await job(); } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); } setBusy(false); };
  const save = () => run(async () => {
    const now = new Date(), b = await collect(now);
    download(fileName(["trading-backup"], now, "json"), new Blob([writeBackup(b)], { type: "application/json" }));
    syncState({ copied: now.getTime() });
    setSaid(`Saved: ${Object.keys(b.settings).length} settings, ${b.strategies.length} strategies and ${b.portfolios.length} portfolios.`);
  });
  const read = (f: File | undefined) => run(async () => { setFound(null); if (f) setFound(readBackup(await f.text())); if (file.current) file.current.value = ""; });
  const put = () => run(async () => {
    const refused = await restore(found!);
    if (refused.length) window.alert(`Put back, except for: ${refused.join(", ")}. The engine did not accept them.`);
    location.reload();
  });
  return (
    <div className="term-screen term-scroll term-help" id="save-all">
      <h3>Keep what you made</h3>
      <p>Your notes, lists, screens, alarms, drawings, positions, progress in the Academy, strategies and portfolios exist only in this browser. If its data is deleted, they are gone. This file is your copy, and it moves everything to another computer.</p>
      <p><button type="button" className="primary" id="save-file" disabled={busy} onClick={() => void save()}>Save everything to a file</button></p>
      {said && <p role="status">{said}</p>}
      <p className="muted">The file is readable text and not encrypted: whoever has it can read your notes and positions. Downloaded market data is not in it. Nothing is sent anywhere.</p>
      <OwnCopy busy={busy} run={run} say={setSaid} found={setFound} />
      <Downloaded />
      <h3>Put it back</h3>
      <p><label className="btn ghost file-button">Choose a file…<input type="file" id="load-file" accept=".json,application/json" onChange={(e) => void read(e.target.files?.[0])} /></label></p>
      {problem && <div className="banner" role="alert">{problem}</div>}
      {found && (
        <div id="load-found">
          <p>Saved {found.saved ? formatFull(Date.parse(found.saved) / 1000, zone) : "at an unknown time"}. It holds:</p>
          <ul>{BACKUP_KEYS.filter((k) => found.settings[k] !== undefined).map((k) => <li key={k}>{NAMES[k] ?? k}</li>)}<li>{found.strategies.length} strategies, {found.portfolios.length} portfolios</li></ul>
          <p><b>This replaces your settings, notes, lists, alarms, drawings and positions of now.</b> Strategies and portfolios with the same name are replaced; others stay. Save the present state first if you want to keep it.</p>
          <p><button type="button" className="primary" id="load-go" disabled={busy} onClick={() => void put()}>Replace and reload</button> <button type="button" className="btn ghost" onClick={() => setFound(null)}>Cancel</button></p>
        </div>
      )}
    </div>
  );
}
