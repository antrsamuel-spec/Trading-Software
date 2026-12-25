/** Satellite pictures (D-144): the whole earth from NASA's open picture service, single ports from Sentinel-2. */
import { ask, kept } from "../economy/sources";
import { EARTH, utm, type Place } from "./earth";
import { readLevels, readWindow, weightOf, type Level } from "./tiff";

export type LookId = "map" | "today" | "clear" | "night";
export interface Look { id: LookId; word: string; name: string; layer: string | null; about: string }
export const LOOKS: Look[] = [
  { id: "map", word: "", name: "Plain map", layer: null, about: "Countries in the app's own colours" },
  { id: "today", word: "SATELLITE", name: "Satellite", layer: "VIIRS_NOAA20_CorrectedReflectance_TrueColor", about: "What the NOAA-20 satellite saw on the last full day, clouds included" },
  { id: "clear", word: "CLEAR", name: "Without clouds", layer: "BlueMarble_ShadedRelief_Bathymetry", about: "NASA's Blue Marble: the earth without clouds, put together from many days" },
  { id: "night", word: "NIGHT", name: "Lights at night", layer: "VIIRS_CityLights_2012", about: "City lights, photographed in 2012" },
];
export const lookOf = (id: string | undefined): Look => LOOKS.find((l) => l.id === id) ?? LOOKS[0]!;

/** The newest day the satellite has gone all the way round and whose pictures are ready. */
export const pictureDay = (now: number): string => new Date(now - 32 * 3_600_000).toISOString().slice(0, 10);

const GIBS = "https://gibs.earthdata.nasa.gov/wms";
const HOUR = 3_600_000;
const common = (look: Look, now: number, width: number, height: number) =>
  `SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${look.layer}&FORMAT=image/jpeg&WIDTH=${width}&HEIGHT=${height}${look.id === "today" ? `&TIME=${pictureDay(now)}` : ""}`;
/** The whole earth, flat: 360 degrees wide and 180 high, for the globe. */
export const globeUrl = (look: Look, now: number, width: number): string => `${GIBS}/epsg4326/best/wms.cgi?${common(look, now, width, width / 2)}&CRS=EPSG:4326&BBOX=-90,-180,90,180`;
/** A part of the flat map, given as corners of the unit square. */
export function mapUrl(look: Look, now: number, box: { x0: number; y0: number; x1: number; y1: number }, width: number, height: number): string {
  const e = (x: number) => ((x - 0.5) * EARTH).toFixed(0), n = (y: number) => ((0.5 - y) * EARTH).toFixed(0);
  return `${GIBS}/epsg3857/best/wms.cgi?${common(look, now, width, height)}&CRS=EPSG:3857&BBOX=${e(box.x0)},${n(box.y1)},${e(box.x1)},${n(box.y0)}`;
}
async function bitmap(url: string): Promise<ImageBitmap> {
  const r = await ask(url, "NASA's picture service");
  // Errors come as a text with status 200.
  if (!(r.headers.get("Content-Type") ?? "").startsWith("image/")) throw new Error("NASA's picture service has no picture for this place right now.");
  return createImageBitmap(await r.blob());
}
const whole = new Map<string, { day: string; data: Promise<ImageBitmap> }>();
/** The day a surface shows, "" for those that are always the same: when it changes, a new picture is due. */
export const dayOfLook = (id: string | undefined, now: number): string => (id === "today" ? pictureDay(now) : "");
/** Pictures of the whole earth are kept for the visit, the daily one until the next day's; parts of the flat map are not. */
export function globePicture(look: Look, width: number): Promise<ImageBitmap> {
  const key = `${look.id}-${width}`, now = Date.now(), day = dayOfLook(look.id, now), have = whole.get(key);
  if (have?.day === day) return have.data;
  const data = bitmap(globeUrl(look, now, width));
  whole.set(key, { day, data });
  data.catch(() => { if (whole.get(key)?.data === data) whole.delete(key); });
  return data;
}
export const mapPicture = (look: Look, box: { x0: number; y0: number; x1: number; y1: number }, width: number, height: number): Promise<ImageBitmap> => bitmap(mapUrl(look, Date.now(), box, width, height));

// ---- ports from space ---------------------------------------------------------------------------

export interface Port extends Place { word: string; name: string; about: string }
/** Places worth a look from above. The middle of each picture is ours. */
export const PORTS: Port[] = [
  { word: "ROTTERDAM", name: "Rotterdam, Netherlands", lon: 4.05, lat: 51.955, about: "Europe's largest port. The round dots are oil tanks." },
  { word: "SINGAPORE", name: "Singapore", lon: 103.75, lat: 1.245, about: "The busiest place in the world for refuelling ships. The dots on the water are ships at anchor." },
  { word: "SHANGHAI", name: "Shanghai Yangshan, China", lon: 122.06, lat: 30.62, about: "A container port on islands in the open sea, joined to the coast by a bridge of 32 km." },
  { word: "NINGBO", name: "Ningbo, China", lon: 121.93, lat: 29.935, about: "Handles more tonnes of goods than any other port." },
  { word: "RASTANURA", name: "Ras Tanura, Saudi Arabia", lon: 50.17, lat: 26.68, about: "One of the largest places in the world for loading crude oil." },
  { word: "KHARG", name: "Kharg Island, Iran", lon: 50.32, lat: 29.24, about: "Most of Iran's crude oil leaves from this island." },
  { word: "FUJAIRAH", name: "Fujairah, United Arab Emirates", lon: 56.42, lat: 25.2, about: "Lies outside the Strait of Hormuz: tankers wait and refuel here." },
  { word: "SUEZ", name: "Suez Canal, southern end, Egypt", lon: 32.55, lat: 29.93, about: "Ships wait here to pass through the canal in convoys." },
  { word: "PANAMA", name: "Panama Canal, Pacific side", lon: -79.55, lat: 8.93, about: "Ships wait in the bay for their turn in the locks." },
  { word: "HOUSTON", name: "Galveston and Houston, United States", lon: -94.77, lat: 29.35, about: "Way in to the largest group of oil refineries in the United States." },
  { word: "LOSANGELES", name: "Los Angeles and Long Beach, United States", lon: -118.22, lat: 33.74, about: "The largest container ports of the United States." },
  { word: "CUSHING", name: "Cushing, United States (oil tanks)", lon: -96.778, lat: 35.95, about: "Not a port: the tanks where US crude oil futures are settled. Every white dot is a tank." },
  { word: "HAMBURG", name: "Hamburg, Germany", lon: 9.92, lat: 53.525, about: "Germany's largest port." },
  { word: "PRIMORSK", name: "Primorsk, Russia", lon: 28.7, lat: 60.33, about: "Russia's largest oil port on the Baltic Sea." },
  { word: "NOVOROSSIYSK", name: "Novorossiysk, Russia", lon: 37.85, lat: 44.68, about: "Russian and Kazakh oil leaves here through the Black Sea." },
  { word: "HEDLAND", name: "Port Hedland, Australia", lon: 118.58, lat: -20.31, about: "The world's largest port for iron ore." },
  { word: "SANTOS", name: "Santos, Brazil", lon: -46.3, lat: -23.98, about: "South America's largest port: soy, sugar and coffee." },
  { word: "BUSAN", name: "Busan New Port, South Korea", lon: 128.81, lat: 35.07, about: "Where many containers change ships on the way across the Pacific." },
];

/** The picture: 16 by 10 kilometres. */
export const WIDE = 16_000, HIGH = 10_000;
export interface Scene { id: string; time: number; cloud: number; url: string; zone: number; south: boolean; left: number; top: number }
interface Found { features?: { id: string; properties: Record<string, unknown>; assets?: { visual?: { href?: string; "proj:transform"?: number[]; "proj:shape"?: number[] } } }[] }

/** Pictures that show the whole window, newest first, one per day. */
export function readScenes(raw: Found, port: Place): Scene[] {
  const days = new Set<string>();
  return (raw.features ?? []).flatMap((f): Scene[] => {
    const a = f.assets?.visual, t = a?.["proj:transform"], s = a?.["proj:shape"], code = Number(f.properties["proj:epsg"] ?? String(f.properties["proj:code"] ?? "").replace("EPSG:", ""));
    const time = Date.parse(String(f.properties.datetime)), zone = code % 100, south = Math.floor(code / 100) === 327;
    if (!a?.href?.startsWith("https://sentinel-cogs.s3.us-west-2.amazonaws.com/") || !t || !s || !Number.isFinite(time) || !(zone >= 1 && zone <= 60)) return [];
    const at = utm(port, zone, south), left = t[2]!, top = t[5]!, right = left + s[1]! * 10, bottom = top - s[0]! * 10, day = new Date(time).toISOString().slice(0, 10);
    if (at.east - WIDE / 2 < left || at.east + WIDE / 2 > right || at.north + HIGH / 2 > top || at.north - HIGH / 2 < bottom || days.has(day)) return [];
    days.add(day);
    return [{ id: f.id, time, cloud: Number(f.properties["eo:cloud_cover"] ?? 0), url: a.href, zone, south, left, top }];
  });
}
export const scenes = (port: Port): Promise<Scene[]> => kept(`scenes-${port.word}`, 6 * HOUR, async () => {
  const d = 0.02, q = encodeURIComponent(JSON.stringify({ "eo:cloud_cover": { lt: 35 }, "s2:nodata_pixel_percentage": { lt: 40 } }));
  const url = `https://earth-search.aws.element84.com/v1/search?collections=sentinel-2-l2a&bbox=${port.lon - d},${port.lat - d},${port.lon + d},${port.lat + d}&limit=24&sortby=-properties.datetime&query=${q}`;
  return readScenes(await (await ask(url, "The picture catalogue")).json() as Found, port);
});

const range = (url: string) => async (from: number, to: number): Promise<ArrayBuffer> => {
  let r: Response;
  // Not through the browser's cache: Chrome refuses a second part of a file while the first is still being stored.
  try { r = await fetch(url, { headers: { Range: `bytes=${from}-${to}` }, cache: "no-store" }); } catch { throw new Error("The picture storage could not be reached."); }
  if (r.status !== 206) throw new Error(`The picture storage answered with an error (${r.status}).`);
  return r.arrayBuffer();
};
export interface Shot { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer>; metres: number }
/** Where the window lies in one size of the file. */
function frame(level: Level, s: Scene, port: Place) {
  const metres = (10 * 10_980) / level.width, at = utm(port, s.zone, s.south);
  return { metres, x: Math.round((at.east - WIDE / 2 - s.left) / metres), y: Math.round((s.top - at.north - HIGH / 2) / metres), w: Math.round(WIDE / metres), h: Math.round(HIGH / metres) };
}
/** Winter pictures are dark: makes all colours lighter by the same factor until the brightest fiftieth is nearly white. */
export function brighten(data: Uint8ClampedArray): number {
  const dots = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]) { dots[Math.max(data[i]!, data[i + 1]!, data[i + 2]!)]!++; n++; }
  let top = 255;
  for (let above = 0; top > 0; top--) { above += dots[top]!; if (above > n / 50) break; }
  const gain = Math.min(2.2, Math.max(1, 235 / Math.max(1, top)));
  if (gain > 1.02) for (let i = 0; i < data.length; i += 4) { data[i] = data[i]! * gain; data[i + 1] = data[i + 1]! * gain; data[i + 2] = data[i + 2]! * gain; }
  return gain;
}
const levels = (s: Scene): Promise<Level[]> => kept(`cog-${s.id}`, 6 * HOUR, () => readLevels(range(s.url)));
/** `sharp`: 10 metres to a pixel instead of 20, about four times as much to load. */
export const portPicture = (s: Scene, port: Port, sharp: boolean): Promise<Shot> => kept(`shot-${s.id}-${port.word}-${sharp}`, 6 * HOUR, async () => {
  const all = await levels(s), level = all[sharp ? 0 : 1] ?? all[0]!, f = frame(level, s, port);
  const shot = await readWindow(range(s.url), level, f.x, f.y, f.w, f.h);
  brighten(shot.data);
  return { ...shot, metres: f.metres };
});
/** Bytes to load for a picture. */
export const portWeight = async (s: Scene, port: Port, sharp: boolean): Promise<number> => { const all = await levels(s), level = all[sharp ? 0 : 1] ?? all[0]!, f = frame(level, s, port); return weightOf(level, f.x, f.y, f.w, f.h); };
