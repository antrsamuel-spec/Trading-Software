/** Local time in the large trading cities (D-144), bright by day and faint once the sun is down there. A click opens the globe. */
import { useEffect, useState } from "react";

import { sunAt, sunHeight } from "../world/earth";

export const CITIES = [
  { name: "New York", zone: "America/New_York", lon: -74.01, lat: 40.71 }, { name: "London", zone: "Europe/London", lon: -0.09, lat: 51.51 }, { name: "Tokyo", zone: "Asia/Tokyo", lon: 139.77, lat: 35.68 },
  { name: "Hong Kong", zone: "Asia/Hong_Kong", lon: 114.16, lat: 22.28 }, { name: "Dubai", zone: "Asia/Dubai", lon: 55.28, lat: 25.21 },
] as const;
const clock = CITIES.map((c) => new Intl.DateTimeFormat("en-GB", { timeZone: c.zone, hour: "2-digit", minute: "2-digit" })), day = CITIES.map((c) => new Intl.DateTimeFormat("en-GB", { timeZone: c.zone, weekday: "long", day: "numeric", month: "long" }));
/** The time in each city, and whether the sun is above the horizon (its upper edge, bent by the air: 0.83 degrees). */
export function clocksAt(now: number): { name: string; time: string; day: string; sun: boolean }[] {
  const sun = sunAt(now), edge = Math.sin((-0.833 * Math.PI) / 180);
  return CITIES.map((c, k) => ({ name: c.name, time: clock[k]!.format(now), day: day[k]!.format(now), sun: sunHeight(c, sun) > edge }));
}

export function WorldClocks({ onOpen }: { onOpen: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  // Wakes up when the next minute begins, not every second.
  useEffect(() => { const t = window.setTimeout(() => setNow(Date.now()), 60_050 - (Date.now() % 60_000)); return () => window.clearTimeout(t); }, [now]);
  return (
    <button type="button" className="clocks" id="term-clocks" aria-label="World clocks: open the globe" onClick={onOpen}>
      {clocksAt(now).map((c) => <span key={c.name} data-city={c.name} data-sun={c.sun ? "up" : "down"} title={`${c.name}: ${c.day}, ${c.sun ? "daylight" : "the sun is down"}`}>{c.name} <b>{c.time}</b></span>)}
    </button>
  );
}
