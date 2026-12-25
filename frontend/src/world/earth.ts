/** Sun and flat map for the world page (D-144). Pure, so it can be tested. */
const RAD = Math.PI / 180;
export interface Place { lon: number; lat: number }

/** Where the sun stands straight overhead at a moment (Astronomical Almanac's short formula, good to about 0.01 degrees). */
export function sunAt(ms: number): Place {
  const n = ms / 86_400_000 + 2440587.5 - 2451545;
  const mean = 280.46 + 0.9856474 * n, g = (357.528 + 0.9856003 * n) * RAD;
  const along = (mean + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, tilt = (23.439 - 4e-7 * n) * RAD;
  const right = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along)) / RAD, turned = (18.697374558 + 24.06570982441908 * n) * 15;
  return { lon: wrap(right - turned), lat: Math.asin(Math.sin(tilt) * Math.sin(along)) / RAD };
}
export const wrap = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180;
/** How high the sun stands over a place: the sine of its angle above the horizon. */
export const sunHeight = (at: Place, sun: Place): number =>
  Math.sin(at.lat * RAD) * Math.sin(sun.lat * RAD) + Math.cos(at.lat * RAD) * Math.cos(sun.lat * RAD) * Math.cos((at.lon - sun.lon) * RAD);

// ---- the flat map (Mercator, like most maps on the web): the whole world is a square from 0 to 1 -----------------
export const TOP = 82;
export const mapX = (lon: number): number => (lon + 180) / 360;
export const mapY = (lat: number): number => { const s = Math.sin(Math.max(-TOP - 3, Math.min(TOP + 3, lat)) * RAD); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
export const placeOf = (x: number, y: number): Place => ({ lon: x * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / RAD });

/** The middle of the view, and how many pixels wide the whole world is. */
export interface FlatView extends Place { world: number }
export const flatPoint = (p: Place, v: FlatView, w: number, h: number) => ({ x: w / 2 + (mapX(p.lon) - mapX(v.lon)) * v.world, y: h / 2 + (mapY(p.lat) - mapY(v.lat)) * v.world });
export const flatPlace = (x: number, y: number, v: FlatView, w: number, h: number): Place => placeOf(mapX(v.lon) + (x - w / 2) / v.world, mapY(v.lat) + (y - h / 2) / v.world);

export const EARTH = 40_075_016.686;
export const metresPerPixel = (v: FlatView): number => (EARTH * Math.cos(v.lat * RAD)) / v.world;
/** Closest view: 60 metres to a pixel at the equator. */
export const NEAREST = EARTH / 60;

/** Keeps the map filling its box. */
export function keepInside(v: FlatView, w: number, h: number): FlatView {
  const top = mapY(TOP), bottom = mapY(-TOP), world = Math.min(NEAREST, Math.max(w, h / (bottom - top), v.world));
  const halfW = w / 2 / world, halfH = h / 2 / world;
  const x = Math.min(1 - halfW, Math.max(halfW, mapX(v.lon))), y = Math.min(bottom - halfH, Math.max(top + halfH, mapY(v.lat)));
  return { ...placeOf(x, y), world };
}
/** Zooms so that the place under the pointer stays under it. */
export function zoomAt(v: FlatView, factor: number, x: number, y: number, w: number, h: number): FlatView {
  const under = flatPlace(x, y, v, w, h), world = Math.min(NEAREST, v.world * factor);
  const mid = placeOf(mapX(under.lon) - (x - w / 2) / world, mapY(under.lat) - (y - h / 2) / world);
  return keepInside({ ...mid, world }, w, h);
}
/** The view that shows a box of places. */
export function viewOf(box: readonly [number, number, number, number], w: number, h: number): FlatView {
  const x0 = mapX(box[0]), x1 = mapX(box[2]), y0 = mapY(box[3]), y1 = mapY(box[1]);
  return keepInside({ ...placeOf((x0 + x1) / 2, (y0 + y1) / 2), world: Math.min(w / (x1 - x0), h / (y1 - y0)) }, w, h);
}
/** The part of the world a view shows, a little more on every side, as corners of the unit square. */
export function windowOf(v: FlatView, w: number, h: number, margin = 0.12): { x0: number; y0: number; x1: number; y1: number } {
  const hw = (w / 2 / v.world) * (1 + margin), hh = (h / 2 / v.world) * (1 + margin), x = mapX(v.lon), y = mapY(v.lat);
  return { x0: Math.max(0, x - hw), y0: Math.max(0, y - hh), x1: Math.min(1, x + hw), y1: Math.min(1, y + hh) };
}

// ---- satellite pictures in UTM, the grid Sentinel-2 uses --------------------------------------------------------
/** Metres east and north in a zone of the UTM grid (WGS 84, Krüger's series: exact to less than a millimetre inside a zone). */
export function utm(p: Place, zone: number, south: boolean): { east: number; north: number } {
  const a = 6_378_137, f = 1 / 298.257223563, n = f / (2 - f), k0 = 0.9996;
  const A = (a / (1 + n)) * (1 + n ** 2 / 4 + n ** 4 / 64), alpha = [n / 2 - (2 / 3) * n ** 2 + (5 / 16) * n ** 3, (13 / 48) * n ** 2 - (3 / 5) * n ** 3, (61 / 240) * n ** 3];
  const lat = p.lat * RAD, away = (p.lon - (zone * 6 - 183)) * RAD, e = (2 * Math.sqrt(n)) / (1 + n);
  const t = Math.sinh(Math.atanh(Math.sin(lat)) - e * Math.atanh(e * Math.sin(lat)));
  const xi = Math.atan2(t, Math.cos(away)), eta = Math.atanh(Math.sin(away) / Math.sqrt(1 + t * t));
  let east = eta, north = xi;
  alpha.forEach((c, i) => { const j = 2 * (i + 1); east += c * Math.cos(j * xi) * Math.sinh(j * eta); north += c * Math.sin(j * xi) * Math.cosh(j * eta); });
  return { east: 500_000 + k0 * A * east, north: k0 * A * north + (south ? 10_000_000 : 0) };
}
