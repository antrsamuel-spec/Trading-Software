/** The time zone of every time in the app: shows the zone's short name and city, and finds any zone by typing (brief item 33). */
import { useEffect, useRef, useState } from "react";

import { findZones, QUICK_ZONES, zoneCity, zoneShort, type Zone } from "../format";

const SHOWN = 60;

export function ZonePicker({ zone, onChange }: { zone: Zone; onChange: (zone: Zone) => void }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState(""), box = useRef<HTMLSpanElement>(null);
  const found = !open ? [] : query.trim() ? findZones(query) : [...QUICK_ZONES];
  const pick = (next: Zone) => { onChange(next); setOpen(false); setQuery(""); };
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("pointerdown", outside, true);
    return () => window.removeEventListener("pointerdown", outside, true);
  }, [open]);
  const name = (z: Zone) => (z === "local" ? `This computer (${zoneCity(z)})` : z === "UTC" ? "UTC" : `${zoneCity(z)} (${z.split("/")[0]})`);
  return (
    <span className="zone-picker" ref={box} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <button type="button" id="timezone" data-zone={zone} aria-expanded={open} aria-label={`Time zone: ${name(zone)}`} title="Time zone of every time in the app" onClick={() => { setOpen(!open); setQuery(""); }}>
        {zone === "UTC" ? "UTC" : <>{zoneShort(zone)} <span className="zone-city">{zoneCity(zone)}</span></>}
      </button>
      {open && (
        <div id="zone-panel" role="dialog" aria-label="Time zone">
          <input id="zone-search" autoFocus type="search" aria-label="Search time zones" placeholder="Type a city, for example Berlin" value={query} onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && found[0]) pick(found[0]); }} />
          <ul>
            {found.slice(0, SHOWN).map((z) => (
              <li key={z}><button type="button" data-zone={z} aria-pressed={z === zone} onClick={() => pick(z)}><span>{name(z)}</span><span className="muted">{zoneShort(z)}</span></button></li>
            ))}
          </ul>
          {found.length === 0 && <p className="muted">No zone has that name.</p>}
          {found.length > SHOWN && <p className="muted small">{found.length - SHOWN} more: type more of the name.</p>}
        </div>
      )}
    </span>
  );
}
