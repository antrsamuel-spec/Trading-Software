/** Asks for the world page's data (D-144): this browser itself, from open addresses, only while a page shows it. */
import { ask, kept } from "../economy/sources";
import { readQuakes, readStorms, type Quake, type Storm } from "./events";
import type { Place } from "./earth";
import { readShips, type Ship } from "./ships";
import { dayBefore, traffic, type DayRow, type Traffic } from "./straits";

const MINUTE = 60_000, HOUR = 60 * MINUTE;
const today = () => new Date().toISOString().slice(0, 10);

export const storms = (): Promise<Storm[]> => kept("storms", 30 * MINUTE, async () => readStorms(await (await ask("https://eonet.gsfc.nasa.gov/api/v3/events?category=severeStorms&status=open&limit=60", "NASA's event list")).json(), Date.now()));
export const quakes = (): Promise<Quake[]> => kept("quakes", 10 * MINUTE, async () => readQuakes(await (await ask("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson", "The US Geological Survey")).json()));

const PORTWATCH = "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query";
async function days(where: string, offset = 0): Promise<DayRow[]> {
  const r = await ask(`${PORTWATCH}?where=${encodeURIComponent(where)}&outFields=date,portid,n_tanker,n_total&orderByFields=date,portid&resultRecordCount=10000&resultOffset=${offset}&f=json`, "The IMF's PortWatch");
  const v = await r.json() as { features?: { attributes: { date: string; portid: string; n_tanker: number | null; n_total: number | null } }[]; error?: { message?: string } };
  if (!v.features) throw new Error("The IMF's PortWatch answered with an error. Try again in a few minutes.");
  return v.features.flatMap(({ attributes: a }) => (a.n_total === null ? [] : [{ date: String(a.date).slice(0, 10), id: a.portid, tankers: a.n_tanker ?? 0, ships: a.n_total }]));
}
/** All straits: the last half year, and three weeks around the same time a year ago. */
export const straits = (): Promise<Traffic[]> => kept("straits", 3 * HOUR, async () => {
  const t = today(), rows = await days(`date >= '${dayBefore(t, 206)}' OR (date >= '${dayBefore(t, 364 + 28)}' AND date <= '${dayBefore(t, 364)}')`);
  return traffic(rows);
});
/** Every strait day by day, for a file: 28 lines a day, the service gives 10,000 at a time. */
export async function allStraitDays(from: string): Promise<DayRow[]> {
  const out: DayRow[] = [];
  for (let got = 10_000; got === 10_000;) { const part = await days(`date >= '${from}'`, out.length); got = part.length; out.push(...part); }
  return out;
}
/** One strait day by day for two years. */
export const straitDays = (id: string): Promise<DayRow[]> => kept(`strait-${id}`, 3 * HOUR, () => days(`portid = '${id.replace(/[^a-z0-9]/g, "")}' AND date >= '${dayBefore(today(), 745)}'`));

export interface Fleet { ships: Ship[]; at: number }
const AIS = "https://meri.digitraffic.fi/api/ais/v1", FLEET = "Finland's ship service";
/** Ships in and around the Baltic Sea. What a ship is changes rarely, so that list is asked for less often. */
export const ships = (): Promise<Fleet> => kept("ships", 50_000, async () => {
  const [where, who] = await Promise.all([ask(`${AIS}/locations?from=${Date.now() - 30 * MINUTE}`, FLEET).then((r) => r.json()), kept("vessels", 10 * MINUTE, () => ask(`${AIS}/vessels`, FLEET).then((r) => r.json()))]);
  return { ships: readShips(where as Parameters<typeof readShips>[0], who as Parameters<typeof readShips>[1], Date.now()), at: Date.now() };
});
/** The part of the sea the live ships come from: west, south, east, north. */
export const BALTIC = [9, 53.4, 30.5, 66] as const;
export const inBaltic = (p: Place): boolean => p.lon >= BALTIC[0] && p.lon <= BALTIC[2] && p.lat >= BALTIC[1] && p.lat <= BALTIC[3];
