/** Storms and earthquakes (D-144): why a port, a pipeline or a chip factory may stand still tomorrow. */
export interface Storm { id: string; name: string; lon: number; lat: number; knots: number | null; time: number; track: [number, number][] }
export interface Quake { id: string; name: string; lon: number; lat: number; size: number; depth: number; time: number; url: string }

interface Eonet { events?: { id: string; title: string; geometry: { magnitudeValue: number | null; magnitudeUnit: string | null; date: string; type: string; coordinates: [number, number] }[] }[] }
/** NASA keeps an event open for a while after the last report: a storm without news for three days is left out. */
export function readStorms(raw: Eonet, now: number): Storm[] {
  return (raw.events ?? []).flatMap((e): Storm[] => {
    const g = e.geometry.filter((p) => p.type === "Point"), end = g[g.length - 1], time = end ? Date.parse(end.date) : 0;
    if (!end || now - time > 3 * 86_400_000) return [];
    return [{ id: e.id, name: e.title, lon: end.coordinates[0], lat: end.coordinates[1], knots: end.magnitudeUnit === "kts" ? end.magnitudeValue : null, time, track: g.map((p) => p.coordinates) }];
  }).sort((a, b) => (b.knots ?? 0) - (a.knots ?? 0));
}
/** The scale most of the world uses: storm from 34 knots, hurricane (or typhoon) from 64, then five steps. */
export function stormClass(knots: number | null): string {
  if (knots === null) return "Strength not given";
  if (knots < 34) return "Weaker than a storm";
  if (knots < 64) return "Tropical storm";
  return `Hurricane strength, category ${[83, 96, 113, 137].filter((k) => knots >= k).length + 1} of 5`;
}

interface Usgs { features?: { id: string; properties: { mag: number | null; place: string | null; time: number; url: string }; geometry: { coordinates: [number, number, number] } }[] }
export function readQuakes(raw: Usgs, from = 5): Quake[] {
  return (raw.features ?? []).flatMap((f): Quake[] => (f.properties.mag !== null && f.properties.mag >= from
    ? [{ id: f.id, name: f.properties.place ?? "Unknown place", lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], depth: f.geometry.coordinates[2], size: f.properties.mag, time: f.properties.time, url: f.properties.url }] : []))
    .sort((a, b) => b.size - a.size);
}
