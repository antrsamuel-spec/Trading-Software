/** JRNL: trades from an exchange's CSV file, with the columns chosen by hand where the guess is wrong (brief item 26). */
import { useState } from "react";

import type { Meta } from "../api";
import { importDrafts } from "./journal";
import { FIELDS, guessColumns, importTrades, parseCsv, type Columns, type Mode } from "./journalImport";

export function JournalImport({ i, meta }: { i: number; meta: Meta }) {
  const [rows, setRows] = useState<string[][] | null>(null), [mode, setMode] = useState<Mode>("fills"), [utc, setUtc] = useState(true);
  const [columns, setColumns] = useState<Columns>({}), [said, setSaid] = useState("");
  const head = rows?.[0] ?? [];
  const known = (name: string) => meta.symbols.find((s) => s.binance_symbol === name || s.symbol === name)?.symbol ?? null;
  const got = rows && FIELDS[mode].every((f) => !f.needed || columns[f.key] !== undefined) ? importTrades(rows.slice(1), columns, mode, utc, known) : null;
  const read = async (file: File | undefined) => {
    setSaid("");
    if (!file) return;
    if (file.size > 5e6) { setSaid("The file is over 5 MB: export a shorter period."); return; }
    const table = parseCsv(await file.text());
    if (table.length < 2) { setSaid("No rows found under a heading row."); return; }
    setRows(table); setColumns(guessColumns(table[0]!, mode));
  };
  const take = () => {
    if (!got) return;
    const done = importDrafts(got.drafts);
    setSaid(done.full ? "The journal has no room for that many. Save it as a file and delete old trades, or export a shorter period."
      : `${done.added} added${done.already ? `, ${done.already} were already there` : ""}.`);
    if (!done.full) setRows(null);
  };
  return (
    <details className="journal-extra" id={`jrnl-import-${i}`}>
      <summary>Bring in trades from a file (CSV)</summary>
      <p className="muted term-note">Export your trade history from the exchange as CSV. The file is read in this browser and sent to nobody. OBRIUM never asks for an API key and cannot place orders.</p>
      <div className="journal-form">
        <label>File<input id={`jrnl-file-${i}`} type="file" accept=".csv,text/csv" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <label>Each row is<select id={`jrnl-mode-${i}`} value={mode} onChange={(e) => { const m = e.target.value as Mode; setMode(m); setColumns(guessColumns(head, m)); }}>
          <option value="fills">one fill (merged into trades)</option><option value="trades">one whole trade</option></select></label>
        <label title="Used when the file's times do not name a zone">Times are in<select id={`jrnl-zone-${i}`} value={utc ? "utc" : "local"} onChange={(e) => setUtc(e.target.value === "utc")}>
          <option value="utc">UTC</option><option value="local">this computer's time</option></select></label>
        {rows && FIELDS[mode].map((f) => (
          <label key={f.key}>{f.label}{f.needed ? " *" : ""}
            <select data-column={f.key} value={columns[f.key] ?? ""} onChange={(e) => { const next = { ...columns }; if (e.target.value === "") delete next[f.key]; else next[f.key] = Number(e.target.value); setColumns(next); }}>
              <option value="">none</option>{head.map((h, k) => <option key={k} value={k}>{h}</option>)}</select></label>
        ))}
      </div>
      {rows && !got && <p className="warn-text">Choose a column for every field marked *.</p>}
      {got && <>
        <p id={`jrnl-found-${i}`} data-count={got.drafts.length}>{got.drafts.length} {got.drafts.length === 1 ? "trade" : "trades"} found in {rows!.length - 1} rows.
          {got.skipped.length > 0 && ` ${got.skipped.length} rows left out; row ${got.skipped[0]!.line}: ${got.skipped[0]!.why}.`}
          {mode === "fills" && " Fees are taken as money in the quote currency. Funding is not in a fills file: add it to the trade by hand."}</p>
        <button type="button" className="btn ghost" id={`jrnl-take-${i}`} disabled={!got.drafts.length} onClick={take}>Add to the journal</button>
      </>}
      {said && <p id={`jrnl-said-${i}`} role="status">{said}</p>}
    </details>
  );
}
