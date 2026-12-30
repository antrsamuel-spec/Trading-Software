/** The window where a user of the empty build connects their own data sources (D-195). */
import { useEffect, useState } from "react";

import { connected, PROVIDERS, saveConnections } from "../connections";

export const OPEN_CONNECTIONS = "obrium:connections";

export function Connections() {
  const [have] = useState(connected);
  const [open, setOpen] = useState(() => have.length === 0);
  const [ids, setIds] = useState(have);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_CONNECTIONS, show);
    return () => window.removeEventListener(OPEN_CONNECTIONS, show);
  }, []);
  if (!open) return null;
  const changed = [...ids].sort().join() !== [...have].sort().join();
  return (
    <div className="lg-modal-backdrop" role="presentation">
      <div className="lg-modal" id="connections" role="dialog" aria-modal="true" aria-labelledby="connections-title">
        <h2 id="connections-title">Connect your data</h2>
        <p>This app comes without data. Choose where yours comes from: your browser then asks that source directly, under your own agreement with it. Nothing passes through this site.</p>
        <ul className="connections">
          {PROVIDERS.map((p) => (
            <li key={p.id}>
              <label><input type="checkbox" data-provider={p.id} checked={ids.includes(p.id)} onChange={(e) => setIds(e.target.checked ? [...ids, p.id] : ids.filter((x) => x !== p.id))} />
                <b>{p.name}</b> <span className="muted">{p.gives}</span></label>
              <a href={p.terms} target="_blank" rel="noreferrer">Their terms</a>
            </li>
          ))}
        </ul>
        <p className="muted small">By connecting a source you confirm that you have read its terms and may use its data the way you intend to.</p>
        <button type="button" className="primary" id="connections-save" disabled={!changed} onClick={() => { saveConnections(ids); location.reload(); }}>Connect and reload</button>
        <button type="button" className="btn ghost" id="connections-later" onClick={() => { setIds(have); setOpen(false); }}>{have.length ? "Close" : "Look around first"}</button>
      </div>
    </div>
  );
}
