/** Reads the order book the user's own recorder saved into the heatmap (OBRIUM item 4). */
import { useState } from "react";

import type { LiveFeed } from "../live/feed";
import { KEEP_MS } from "../live/heatStore";
import { addHistory, columnsFrom, fetchRows, recorderUrl } from "../live/recorderHistory";
import { loadRecorder, saveRecorder } from "../live/recorderSettings";
import { formatClock, type Zone } from "../format";

export function RecorderHistory({ feed, symbol, zone, onLoaded }: { feed: LiveFeed | null; symbol: string; zone: Zone; onLoaded: () => void }) {
  const [open, setOpen] = useState(false);
  const [access, setAccess] = useState(loadRecorder);
  const [hours, setHours] = useState(4);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");

  const load = async () => {
    const url = recorderUrl(access.url), store = feed?.store;
    if (!url) { setSaid("Type the recorder's address, like http://127.0.0.1:8787"); return; }
    if (!store) { setSaid("Wait until the live order book has arrived."); return; }
    setBusy(true); setSaid("Reading…");
    saveRecorder({ url, token: access.token });
    try {
      const now = feed.now(), to = store.columns[0]?.t ?? now;
      const columns = columnsFrom(await fetchRows(url, access.token, "book", symbol, now - hours * 3_600_000, to), store.rowSize);
      store.keepMs = Math.max(KEEP_MS, hours * 3_600_000);
      const added = addHistory(store, columns);
      setSaid(added ? `Read ${added} recorded columns, back to ${formatClock(store.columns[0]!.t / 1000, zone)}. Drag the heatmap to look back.` : "The recorder has nothing older for this market.");
      onLoaded();
    } catch (e) {
      setSaid(e instanceof TypeError ? "The recorder could not be reached. Is it running, and started with this site as its allowed origin?" : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="rec">
      <button type="button" className="btn" data-rec="open" aria-expanded={open} title="Show the order book your own recorder saved" onClick={() => setOpen(!open)}>Recorded history…</button>
      {open && (
        <form className="rec-box" onSubmit={(e) => { e.preventDefault(); void load(); }}>
          <label>Recorder address<input type="text" data-rec="url" value={access.url} onChange={(e) => setAccess({ ...access, url: e.target.value })} /></label>
          <label>Token<input type="password" data-rec="token" autoComplete="off" value={access.token} onChange={(e) => setAccess({ ...access, token: e.target.value })} /></label>
          <label>How far back<select data-rec="hours" value={hours} onChange={(e) => setHours(Number(e.target.value))}>{[1, 4, 12, 24].map((h) => <option key={h} value={h}>{h} hour{h > 1 ? "s" : ""}</option>)}</select></label>
          <button type="submit" className="primary" data-rec="load" disabled={busy}>Show</button>
          {said && <p role="status">{said}</p>}
          <small className="muted">Start the recorder with RECORDER_ORIGIN set to {window.location.origin}. The token stays in this browser and is left out of backups. Times without a recording stay empty.</small>
        </form>
      )}
    </span>
  );
}
