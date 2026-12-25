// The world page (D-144): sun, flat map, satellite files, straits, ships, storms.
import { afterEach, describe, expect, it, vi } from "vitest";

import { clocksAt } from "./components/WorldClocks";
import worldMap from "./news/world.json";
import { flatPlace, flatPoint, keepInside, mapX, mapY, NEAREST, placeOf, sunAt, sunHeight, utm, viewOf, windowOf, wrap, zoomAt } from "./world/earth";
import { readQuakes, readStorms, stormClass } from "./world/events";
import lanes from "./world/lanes.json";
import { brighten, globePicture, globeUrl, lookOf, mapUrl, pictureDay, PORTS, readScenes } from "./world/pictures";
import { arrivalOf, readShips } from "./world/ships";
import { dayBefore, smooth, STRAITS, traffic, type DayRow } from "./world/straits";
import { readLevels, readWindow, weightOf } from "./world/tiff";

const at = (iso: string) => Date.parse(iso);
describe("sun and night", () => {
  it("stands where the almanac says", () => {
    expect(sunAt(at("2026-06-21T08:24:00Z")).lat).toBeCloseTo(23.44, 1);
    expect(sunAt(at("2026-12-21T20:50:00Z")).lat).toBeCloseTo(-23.44, 1);
    expect(Math.abs(sunAt(at("2026-03-20T14:46:00Z")).lat)).toBeLessThan(0.02);
    // Early November the sun is 16.4 minutes ahead of the clock: 4.1 degrees.
    expect(sunAt(at("2026-11-03T12:00:00Z")).lon).toBeCloseTo(-4.1, 1);
    expect(sunAt(at("2026-06-21T18:00:00Z")).lon).toBeCloseTo(-89.5, 0);
  });
  it("is highest straight below and below the horizon on the far side", () => {
    const sun = sunAt(at("2026-12-25T03:00:00Z"));
    expect(sunHeight(sun, sun)).toBeCloseTo(1, 9);
    expect(sunHeight({ lon: wrap(sun.lon + 180), lat: -sun.lat }, sun)).toBeCloseTo(-1, 9);
    expect(sunHeight({ lon: 139.7, lat: 35.7 }, sun)).toBeGreaterThan(0.3);    // noon in Tokyo
    expect(sunHeight({ lon: -74, lat: 40.7 }, sun)).toBeLessThan(-0.5);        // ten in the evening in New York
  });
});

describe("world clocks", () => {
  it("shows local time, also across summer time, and where the sun is down", () => {
    const at3 = clocksAt(at("2026-12-25T03:00:00Z")), of = (l: ReturnType<typeof clocksAt>, n: string) => l.find((c) => c.name === n)!;
    expect([of(at3, "New York").time, of(at3, "London").time, of(at3, "Tokyo").time]).toEqual(["22:00", "03:00", "12:00"]);
    expect([of(at3, "New York").sun, of(at3, "London").sun, of(at3, "Tokyo").sun]).toEqual([false, false, true]);
    expect(of(at3, "New York").day).toMatch(/^Thursday,? 24 December$/);
    expect(of(clocksAt(at("2026-07-01T12:00:00Z")), "New York").time).toBe("08:00");
    // Sunrise in London on 21 June is at 03:43 UTC.
    expect([of(clocksAt(at("2026-06-21T03:35:00Z")), "London").sun, of(clocksAt(at("2026-06-21T03:51:00Z")), "London").sun]).toEqual([false, true]);
  });
});

describe("the flat map", () => {
  it("finds places again and keeps the place under the pointer when zooming", () => {
    for (const p of [{ lon: 0, lat: 0 }, { lon: 103.8, lat: 1.3 }, { lon: -74, lat: 40.7 }, { lon: 24.9, lat: 60.2 }]) {
      const back = placeOf(mapX(p.lon), mapY(p.lat));
      expect(back.lon).toBeCloseTo(p.lon, 9); expect(back.lat).toBeCloseTo(p.lat, 9);
    }
    const v = keepInside({ lon: 20, lat: 40, world: 3000 }, 900, 500), under = flatPlace(700, 120, v, 900, 500), z = zoomAt(v, 2, 700, 120, 900, 500), now = flatPoint(under, z, 900, 500);
    expect(z.world).toBeCloseTo(6000, 6);
    expect(now.x).toBeCloseTo(700, 6); expect(now.y).toBeCloseTo(120, 6);
  });
  it("never shows more than the world and never less than 60 metres to a pixel", () => {
    const far = keepInside({ lon: 170, lat: 80, world: 10 }, 1000, 500);
    expect(far.world).toBeGreaterThanOrEqual(1000);
    const w = windowOf(far, 1000, 500, 0);
    expect(w.x0).toBeGreaterThanOrEqual(0); expect(w.x1).toBeLessThanOrEqual(1); expect(w.y0).toBeGreaterThanOrEqual(0);
    expect(zoomAt(far, 1e9, 10, 10, 1000, 500).world).toBe(NEAREST);
    const gulf = viewOf([47, 23, 60, 31], 1000, 500), a = flatPoint({ lon: 47, lat: 31 }, gulf, 1000, 500), b = flatPoint({ lon: 60, lat: 23 }, gulf, 1000, 500);
    expect(Math.min(a.x, a.y)).toBeGreaterThanOrEqual(-1e-6); expect(b.x).toBeLessThanOrEqual(1000 + 1e-6); expect(b.y).toBeLessThanOrEqual(500 + 1e-6);
  });
  it("asks for the right day and the right corner of the world", () => {
    expect(pictureDay(at("2026-12-25T02:15:00Z"))).toBe("2026-12-23");
    expect(pictureDay(at("2026-12-25T09:00:00Z"))).toBe("2026-12-24");
    expect(globeUrl(lookOf("today"), at("2026-12-25T09:00:00Z"), 2048)).toContain("&WIDTH=2048&HEIGHT=1024&TIME=2026-12-24&CRS=EPSG:4326&BBOX=-90,-180,90,180");
    expect(mapUrl(lookOf("clear"), 0, { x0: 0, y0: 0, x1: 0.5, y1: 0.5 }, 100, 100)).toContain("BBOX=-20037508,0,0,20037508");
  });
});

describe("pictures of the whole earth", () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it("are loaded once, the daily one again on the next day, and a failed one is asked for again", async () => {
    const asked: string[] = [];
    let down = true;
    vi.useFakeTimers(); vi.setSystemTime(at("2026-12-25T07:00:00Z"));
    vi.stubGlobal("createImageBitmap", async () => ({ n: asked.length }));
    vi.stubGlobal("fetch", async (u: string) => { asked.push(/TIME=([\d-]+)/.exec(u)?.[1] ?? "always"); if (down) throw new TypeError("Failed to fetch"); return new Response("x", { headers: { "Content-Type": "image/jpeg" } }); });
    await expect(globePicture(lookOf("today"), 64)).rejects.toThrow("could not be reached");
    down = false;
    const first = await globePicture(lookOf("today"), 64), night = await globePicture(lookOf("night"), 64);
    expect(await globePicture(lookOf("today"), 64)).toBe(first);
    vi.setSystemTime(at("2026-12-25T09:00:00Z"));
    expect(await globePicture(lookOf("today"), 64)).not.toBe(first);
    expect(await globePicture(lookOf("night"), 64)).toBe(night);
    expect(asked).toEqual(["2026-12-23", "2026-12-23", "always", "2026-12-24"]);
  });
});

describe("satellite files", () => {
  it("turns places into the metres of the UTM grid", () => {
    // The length of the meridian from the equator to 45 degrees north is 4 984 944.378 m; the grid is 0.04 % smaller.
    expect(utm({ lon: 9, lat: 45 }, 32, false).north).toBeCloseTo(4_984_944.378 * 0.9996, 1);
    expect(utm({ lon: 9, lat: 45 }, 32, false).east).toBeCloseTo(500_000, 6);
    // The edge of every zone at the equator, a textbook number.
    expect(utm({ lon: 12, lat: 0 }, 32, false).east).toBeCloseTo(833_978.557, 1);
    expect(utm({ lon: 118.58, lat: -20.31 }, 50, true).north).toBeGreaterThan(7_700_000);
  });
  it("reads a window out of a tiled picture and leaves empty spots transparent", async () => {
    // A picture of 6 by 6 dots in tiles of 4, packed the way Sentinel-2 files are.
    const size = 6, tile = 4, dot = (x: number, y: number) => (x === 5 && y === 5 ? [0, 0, 0] : [x * 40 + 1, y * 40 + 1, 200]);
    const pack = async (b: Uint8Array<ArrayBuffer>) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
    const parts: Uint8Array[] = [];
    for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
      const raw = new Uint8Array(tile * tile * 3);
      for (let y = 0; y < tile; y++) for (let x = tile - 1; x >= 0; x--) { const c = dot(tx * tile + x, ty * tile + y), b = x ? dot(tx * tile + x - 1, ty * tile + y) : [0, 0, 0]; c.forEach((v, k) => { raw[(y * tile + x) * 3 + k] = (v - b[k]! + 256) & 255; }); }
      parts.push(await pack(raw));
    }
    const tags: [number, number, number[]][] = [[256, 3, [size]], [257, 3, [size]], [258, 3, [8, 8, 8]], [259, 3, [8]], [277, 3, [3]], [317, 3, [2]], [322, 3, [tile]], [323, 3, [tile]], [324, 4, [0, 0, 0, 0]], [325, 4, parts.map((p) => p.length)]];
    const listed = 8 + 2 + tags.length * 12 + 4, extras = 6 + 16 + 16, first = listed + extras;
    let from = first;
    tags[8]![2] = parts.map((p) => { const o = from; from += p.length; return o; });
    const file = new Uint8Array(from), v = new DataView(file.buffer);
    v.setUint16(0, 0x4949); v.setUint16(2, 42, true); v.setUint32(4, 8, true); v.setUint16(8, tags.length, true);
    let extra = listed;
    tags.forEach(([tag, type, values], i) => {
      const p = 10 + i * 12, bytes = type === 3 ? 2 : 4, far = values.length * bytes > 4, o = far ? extra : p + 8;
      v.setUint16(p, tag, true); v.setUint16(p + 2, type, true); v.setUint32(p + 4, values.length, true);
      if (far) { v.setUint32(p + 8, extra, true); extra += values.length * bytes; }
      values.forEach((n, k) => (type === 3 ? v.setUint16(o + k * 2, n, true) : v.setUint32(o + k * 4, n, true)));
    });
    parts.reduce((o, p) => { file.set(p, o); return o + p.length; }, first);
    const asked: number[] = [], range = async (a: number, b: number) => { asked.push(b - a + 1); return file.slice(a, b + 1).buffer; };
    const [level] = await readLevels(range);
    expect(level).toMatchObject({ width: 6, height: 6, tile: 4 });
    const w = await readWindow(range, level!, 3, 3, 4, 4), px = (x: number, y: number) => [...w.data.slice((y * 4 + x) * 4, (y * 4 + x) * 4 + 4)];
    expect(px(0, 0)).toEqual([121, 121, 200, 255]);
    expect(px(1, 0)).toEqual([161, 121, 200, 255]);
    expect(px(2, 2)).toEqual([0, 0, 0, 0]);   // the satellite saw nothing here
    expect(px(3, 0)).toEqual([0, 0, 0, 0]);   // outside the picture
    expect(weightOf(level!, 0, 0, 2, 2)).toBe(parts[0]!.length);
    await expect(readLevels(async () => new ArrayBuffer(64))).rejects.toThrow("format");
  });
  it("makes a dark picture lighter and leaves a bright one alone", () => {
    const dark = new Uint8ClampedArray(400).map((_, i) => (i % 4 === 3 ? 255 : 94)), bright = new Uint8ClampedArray(400).fill(250);
    expect(brighten(dark)).toBeCloseTo(2.2, 6); expect([...dark.slice(0, 4)]).toEqual([207, 207, 207, 255]);
    expect(brighten(bright)).toBe(1); expect(bright[0]).toBe(250);
  });
  it("takes one picture a day and only those that show the whole port", () => {
    const port = PORTS.find((p) => p.word === "SINGAPORE")!;
    const f = (id: string, day: string, left = 300_000) => ({ id, properties: { datetime: `${day}T03:38:02Z`, "proj:epsg": 32648, "eo:cloud_cover": 13.1 }, assets: { visual: { href: "https://sentinel-cogs.s3.us-west-2.amazonaws.com/x/TCI.tif", "proj:transform": [10, 0, left, 0, -10, 200_040], "proj:shape": [10_980, 10_980] } } });
    const list = readScenes({ features: [f("a", "2026-09-03"), f("b", "2026-09-03"), f("c", "2026-08-22", 380_000), f("d", "2026-08-17")] }, port);
    expect(list.map((s) => s.id)).toEqual(["a", "d"]);
    expect(list[0]).toMatchObject({ zone: 48, south: false, cloud: 13.1 });
    expect(new Set(PORTS.map((p) => p.word)).size).toBe(PORTS.length);
  });
});

describe("sea lanes", () => {
  it("run over water, canals apart", () => {
    const rings = worldMap.countries.flatMap((c) => c.rings).map((r) => { const xs = r.filter((_, i) => !(i % 2)), ys = r.filter((_, i) => i % 2); return { r, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; });
    const land = (x: number, y: number) => {
      let inside = false;
      for (const { r, x0, x1, y0, y1 } of rings) {
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1]! > y !== r[j + 1]! > y && x < ((r[j]! - r[i]!) * (y - r[i + 1]!)) / (r[j + 1]! - r[i + 1]!) + r[i]!) inside = !inside;
      }
      return inside;
    };
    const narrow = [[32.4, 30.6], [-79.7, 9.1], [27.5, 40.6], [12.7, 55.8], [103.6, 1.3], [43.3, 12.7], [56.5, 26.2]];
    expect(lanes.lanes.length).toBeGreaterThan(12);
    for (const l of lanes.lanes) for (let i = 0; i < l.points.length; i += 2) {
      const x = l.points[i]!, y = l.points[i + 1]!;
      if (land(x, y)) expect(narrow.some(([a, b]) => Math.hypot(x / 100 - a!, y / 100 - b!) < 2.2), `${l.name} at ${x / 100}, ${y / 100}`).toBe(true);
    }
  });
});

describe("straits", () => {
  const rows: DayRow[] = [];
  // Hormuz: 100 ships a day now, 80 the week before, 50 a year ago; every tenth is a tanker.
  for (let d = 0; d < 190; d++) rows.push({ date: dayBefore("2026-12-20", d), id: "chokepoint6", ships: d < 7 ? 100 : 80, tankers: d < 7 ? 10 : 8 });
  for (let d = 364; d < 378; d++) rows.push({ date: dayBefore("2026-12-20", d), id: "chokepoint6", ships: 50, tankers: 5 });
  it("compares a week with the week before and the same week a year ago", () => {
    const [t] = traffic(rows);
    expect(t).toMatchObject({ until: "2026-12-20", strait: { name: "Strait of Hormuz" }, ships: { now: 100, week: 80, year: 50 }, tankers: { now: 10, week: 8, year: 5 } });
    expect(t!.ships.weeks).toHaveLength(26); expect(t!.ships.weeks.slice(-2)).toEqual([80, 100]);
    expect(traffic(rows.filter((r) => r.date > "2026-12-17"))).toEqual([]);   // three days are not a week
    expect(dayBefore("2026-03-01", 1)).toBe("2026-02-28");
  });
  it("draws seven-day averages and has the 28 places once", () => {
    const s = smooth(rows.slice(0, 190).reverse(), (r) => r.ships);
    expect(s).toHaveLength(184); expect(s[s.length - 1]!.value).toBe(100); expect(s[0]!.value).toBe(80);
    expect(new Set(STRAITS.map((x) => x.id)).size).toBe(28);
  });
});

describe("ships", () => {
  const now = at("2026-12-25T02:10:00Z");
  const where = (mmsi: number, more: object = {}) => ({ mmsi, geometry: { coordinates: [25, 60] as [number, number] }, properties: { sog: 12.3, cog: 200, navStat: 0, heading: 511, timestampExternal: now - 60_000, ...more } });
  const who = (mmsi: number, shipType: number) => ({ mmsi, name: " NORDIC STAR ", shipType, draught: 104, destination: "PRIMORSK", eta: 81_920, referencePointA: 145, referencePointB: 26 });
  it("joins where a ship is with what it is", () => {
    const [s] = readShips({ features: [where(1)] }, [who(1, 80)], now);
    expect(s).toMatchObject({ name: "NORDIC STAR", kind: "tanker", length: 171, draught: 10.4, course: 200, speed: 12.3, moving: true, status: "Under way", arrival: "8 Jan 00:00" });
  });
  it("leaves out yachts, warships, unknown ones and old signals", () => {
    const list = readShips({ features: [where(1), where(2), where(3), where(4), where(5, { timestampExternal: now - 3_600_000 })] }, [who(1, 37), who(2, 35), who(3, 0), who(5, 70)], now);
    expect(list).toEqual([]);
    expect(readShips({ features: [where(1, { sog: 102.3, cog: 360, navStat: 5 })] }, [who(1, 70)], now)[0]).toMatchObject({ speed: null, course: null, moving: false, status: "In port" });
    // A tanker at 80 knots: its navigation was jammed.
    expect(readShips({ features: [where(1, { sog: 80.8 })] }, [who(1, 80)], now)[0]!.speed).toBeNull();
    expect(arrivalOf(0)).toBe("");
  });
});

describe("storms and earthquakes", () => {
  const point = (date: string, knots: number, lon = -148.9) => ({ magnitudeValue: knots, magnitudeUnit: "kts", date, type: "Point", coordinates: [lon, -14.9] as [number, number] });
  it("shows a storm where it was last and drops it after three silent days", () => {
    const now = at("2026-12-25T00:00:00Z"), raw = { events: [{ id: "a", title: "Cyclone A", geometry: [point("2026-12-24T12:00:00Z", 45, -147), point("2026-12-24T18:00:00Z", 100)] }, { id: "b", title: "Old", geometry: [point("2026-12-20T00:00:00Z", 60)] }] };
    const list = readStorms(raw, now);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ lon: -148.9, knots: 100, track: [[-147, -14.9], [-148.9, -14.9]] });
    expect([20, 50, 64, 100, 140, null].map(stormClass)).toEqual(["Weaker than a storm", "Tropical storm", "Hurricane strength, category 1 of 5", "Hurricane strength, category 3 of 5", "Hurricane strength, category 5 of 5", "Strength not given"]);
  });
  it("keeps strong earthquakes, strongest first", () => {
    const f = (id: string, mag: number | null) => ({ id, properties: { mag, place: "Japan", time: 1, url: "https://x" }, geometry: { coordinates: [139, 35, 10] as [number, number, number] } });
    expect(readQuakes({ features: [f("a", 5.1), f("b", 4.9), f("c", 6.4), f("d", null)] }).map((q) => q.id)).toEqual(["c", "a"]);
  });
});
