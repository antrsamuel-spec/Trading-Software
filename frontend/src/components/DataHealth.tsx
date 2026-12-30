/** The indicator in the top bar (OBRIUM item 2): is what is on screen current, and if not, since when. */
import { useEffect, useRef, useState } from "react";

import { EDITION } from "../connections";
import { chime } from "../live/alarms";
import { readHealth, reconnectAll, type Health } from "../live/health";
import { OPEN_CONNECTIONS } from "./Connections";

export const HEALTH_KEY = "health.v1";
const soundChoice = (): boolean => { try { return localStorage.getItem(HEALTH_KEY) === "sound"; } catch { return false; } };

export const ageText = (ms: number): string => (ms < 90_000 ? `${Math.round(ms / 1000)} s` : ms < 5_400_000 ? `${Math.round(ms / 60_000)} min` : `${Math.round(ms / 3_600_000)} h`);
const WORD: Record<Health["state"], string> = { ok: "Live", waiting: "Connecting", stale: "Stopped", offline: "Offline", idle: "No live data" };

export function DataHealth() {
  const [health, setHealth] = useState<Health>(() => readHealth(Date.now(), true));
  const [open, setOpen] = useState(false);
  const [sound, setSound] = useState(soundChoice);
  const offlineSince = useRef<number | null>(null), before = useRef<Health["state"]>("idle"), wanted = useRef(sound);
  wanted.current = sound;

  useEffect(() => {
    const look = () => {
      const now = Date.now(), online = navigator.onLine;
      if (online) offlineSince.current = null; else offlineSince.current ??= now;
      const read = readHealth(now, online), next = online ? read : { ...read, age: now - offlineSince.current! };
      const bad = next.state === "stale" || next.state === "offline", was = before.current === "stale" || before.current === "offline";
      if (bad && !was && wanted.current) chime();
      before.current = next.state;
      // The style sheet greys every figure while there is no network.
      document.documentElement.dataset.health = next.state;
      setHealth(next);
    };
    const back = () => { reconnectAll(); look(); };
    const timer = window.setInterval(look, 1000);
    window.addEventListener("offline", look);
    window.addEventListener("online", back);
    look();
    return () => { window.clearInterval(timer); window.removeEventListener("offline", look); window.removeEventListener("online", back); delete document.documentElement.dataset.health; };
  }, []);

  const { state, age, rows, clockOffset } = health, problem = state === "stale" || state === "offline";
  const clock = clockOffset === null ? "not measured yet" : Math.abs(clockOffset) < 1000 ? "agrees with Binance's" : `${ageText(Math.abs(clockOffset))} ${clockOffset > 0 ? "behind" : "ahead of"} Binance's`;
  return (
    <span className="health" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <button type="button" id="data-health" data-state={state} aria-expanded={open} aria-label={`Data: ${WORD[state]}${problem ? ` for ${ageText(age)}` : ""}`} title="Whether the data on screen is current" onClick={() => setOpen(!open)}>
        <i aria-hidden="true" /><span className="health-word">{WORD[state]}</span>{state !== "idle" && <span className="health-age">{ageText(age)}</span>}
      </button>
      {open && (
        <div id="data-health-panel" role="dialog" aria-label="Data health">
          {state === "offline" && <p className="down">This computer has no network. Figures on screen are from before.</p>}
          {rows.length === 0 ? <p className="muted">Nothing live is open on this screen.</p> : (
            <table><thead><tr><th>Feed</th><th>Heard</th><th title="Times messages were missed">Gaps</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.id} className={r.stale || state === "offline" ? "down" : ""}><td>{r.label}</td><td>{r.heard ? `${ageText(r.age)} ago` : "not yet"}</td><td>{r.gaps}</td></tr>)}</tbody></table>
          )}
          <p className="muted">Your computer's clock: {clock}.</p>
          {EDITION === "empty" && <button type="button" className="btn" id="open-connections" onClick={() => { setOpen(false); window.dispatchEvent(new Event(OPEN_CONNECTIONS)); }}>Data connections…</button>}
          <label><input type="checkbox" id="health-sound" checked={sound} onChange={(e) => { setSound(e.target.checked); try { localStorage.setItem(HEALTH_KEY, e.target.checked ? "sound" : "quiet"); } catch { /* until the page closes */ } }} /> Sound when a feed stops</label>
          <p className="muted small">Economic figures, funding history and other downloads are dated on their own screens and are not listed here.</p>
        </div>
      )}
    </span>
  );
}
