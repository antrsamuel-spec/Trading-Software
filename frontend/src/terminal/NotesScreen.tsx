/** NOTE (D-128): what you want to remember about a market, with the price of that moment. */
import { useState, useSyncExternalStore } from "react";

import { formatFull } from "../format";
import { priceBoard } from "../live/prices";
import { WindowTools } from "../components/WindowTools";
import { LiveState, pct, priceText, side, usePrices, type ScreenProps } from "./parts";
import { addNote, deleteNote, editNote, findNotes, LONGEST, notes, subscribeNotes, type Note } from "./notes";
import { pickSymbol, setPage } from "./store";

const MOST_LIVE = 40;
/** Unsaved text per market, until the page closes: enlarging a panel or loading another coin must not lose it or move it to that coin. */
const drafts = new Map<string, string>();
let changing: { id: string; text: string } | null = null;

export function Notes({ i, page, meta, zone, visible, symbol }: ScreenProps) {
  const all = useSyncExternalStore(subscribeNotes, notes), everything = /^ALL\b/i.test(page.arg), words = page.arg.replace(/^ALL\b\s*/i, "");
  const [, redraw] = useState(0), [general, setGeneral] = useState(false), [problem, setProblem] = useState<string | null>(null), [edit, keepEdit] = useState(changing);
  const about = general ? "" : page.symbol, text = drafts.get(about) ?? "";
  const setText = (t: string) => { if (t) drafts.set(about, t); else drafts.delete(about); redraw((n) => n + 1); };
  const setEdit = (e: typeof changing) => { changing = e; keepEdit(e); };
  const list = findNotes(everything ? all : all.filter((n) => n.symbol === page.symbol), words);
  const info = (s: string | null) => meta.symbols.find((x) => x.symbol === s);
  const live = [...new Set([symbol?.binance_symbol, ...list.map((n) => info(n.symbol)?.binance_symbol)].filter((x): x is string => !!x))].slice(0, MOST_LIVE);
  usePrices(`terminal-note${i}`, live, visible);
  const priceOf = (s: string | null) => { const b = info(s)?.binance_symbol; return b ? priceBoard().quotes.get(b)?.price ?? null : null; };
  const submit = () => { const wrong = addNote(general ? null : page.symbol, text, general ? null : priceOf(page.symbol)); setProblem(wrong); if (!wrong) { setText(""); if (general) setPage(i, { arg: "ALL" }); } };
  const arg = (wide: boolean, w: string) => setPage(i, { arg: `${wide ? "ALL " : ""}${w}`.trim().slice(0, 80) });
  const enter = (done: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); done(); } };
  const card = (n: Note) => {
    const now = priceOf(n.symbol), change = n.price !== null && now !== null ? now / n.price - 1 : null, open = edit?.id === n.id;
    return (
      <article key={n.id} data-note={n.id}>
        <header>
          {n.symbol ? <button type="button" className="link" onClick={() => pickSymbol(i, n.symbol!)}>{n.symbol}</button> : <span>General</span>}
          <time className="muted">{formatFull(n.created / 1000, zone)}{n.edited && `, changed ${formatFull(n.edited / 1000, zone)}`}</time>
          {n.price !== null && <span className="muted">at {priceText(n.price, info(n.symbol))}{change !== null && <>, since then <b className={side(change)}>{pct(change)}</b></>}</span>}
          <span className="grow" />
          {!open && <button type="button" className="btn ghost" data-do="edit" onClick={() => setEdit({ id: n.id, text: n.text })}>Edit</button>}
          <button type="button" className="term-x" aria-label="Delete this note" onClick={() => { if (window.confirm("Delete this note? It cannot be brought back.")) deleteNote(n.id); }}>×</button>
        </header>
        {open ? (
          <form onSubmit={(e) => { e.preventDefault(); const w = editNote(n.id, edit.text); setProblem(w); if (!w) setEdit(null); }}>
            <textarea autoFocus value={edit.text} maxLength={LONGEST} rows={Math.min(12, edit.text.split("\n").length + 1)} aria-label="Change the note" onChange={(e) => setEdit({ id: n.id, text: e.target.value })}
              onKeyDown={enter(() => { const w = editNote(n.id, edit.text); setProblem(w); if (!w) setEdit(null); })} />
            <span><button type="submit" className="btn ghost">Save changes</button> <button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button></span>
          </form>
        ) : <p>{n.text}</p>}
      </article>
    );
  };
  return (
    <div className="term-screen">
      <form className="note-new" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <textarea id={`note-text-${i}`} value={text} maxLength={LONGEST} rows={3} placeholder={general ? "A note about anything" : `A note about ${page.symbol}: what do you see, what do you expect, and what would prove you wrong?`} aria-label="New note" onChange={(e) => { setText(e.target.value); setProblem(null); }} onKeyDown={enter(submit)} />
        <div>
          <button type="submit" className="btn ghost" id={`note-save-${i}`} disabled={!text.trim()} title="Ctrl+Enter">Save note</button>
          <label><input type="checkbox" checked={general} onChange={(e) => setGeneral(e.target.checked)} /> Not about {page.symbol}</label>
          {problem && <span className="down" role="alert">{problem}</span>}
        </div>
      </form>
      <WindowTools info={<>
        <span className="muted">{list.length} {list.length === 1 ? "note" : "notes"}</span>
        {live.length > 0 && <LiveState live={!priceBoard().silent()} what="prices from Binance" />}
      </>}>
        <div className="timeframes" role="group" aria-label="Which notes">
          <button type="button" aria-pressed={!everything} onClick={() => arg(false, words)}>{page.symbol}</button>
          <button type="button" aria-pressed={everything} onClick={() => arg(true, words)}>All notes</button>
        </div>
        <label>Search <input value={words} size={14} placeholder="words" aria-label="Search your notes" onChange={(e) => arg(everything, e.target.value.replace(/^\s+/, ""))} /></label>
      </WindowTools>
      <div className="term-scroll term-notes">
        {list.map(card)}
        {!list.length && <p className="muted term-note">{words ? "No note holds these words." : everything ? "No notes yet." : `No notes about ${page.symbol} yet.`}</p>}
        <p className="muted term-note">Notes stay in this browser and are sent to nobody. Deleting the browser's data deletes them: SAVE keeps a copy as a file.</p>
      </div>
    </div>
  );
}
