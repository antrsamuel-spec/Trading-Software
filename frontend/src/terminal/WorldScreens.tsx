/** GLOB (D-144): the world on one page: satellite pictures, day and night, sea lanes, straits, storms, earthquakes, ships. */
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { WorldGlobe } from "../components/WorldGlobe";
import { WorldMap } from "../components/WorldMap";
import { COUNTRIES } from "../economy/countries";
import { dayText } from "../economy/measures";
import { formatFull, type Zone } from "../format";
import { foldStories, type NewsItem } from "../news/classify";
import { countByCountry, countryName, mentions } from "../news/countries";
import { newsFeed } from "../news/feed";
import type { Lane, Mark } from "../world/draw";
import { MARK_COLORS, SHIP_COLORS } from "../world/draw";
import { stormClass, type Quake, type Storm } from "../world/events";
import lanesFile from "../world/lanes.json";
import { BALTIC, inBaltic, quakes, ships, storms, straits } from "../world/load";
import { LOOKS, lookOf, pictureDay, PORTS } from "../world/pictures";
import { KINDS, type Ship } from "../world/ships";
import { STRAITS, wordOf, type Traffic } from "../world/straits";
import { LAYERS, parseWorld, PLACES, worldWords, type LayerId, type WorldView } from "../world/view";
import { WindowTools } from "../components/WindowTools";
import { Choice, share, Source } from "./economyParts";
import { FN } from "./functions";
import { side, useLoad, type ScreenProps } from "./parts";
import { runIn, setPage } from "./store";
import { isMuted, newsFilter, subscribeNewsFilter } from "../news/rank";

const LANES = lanesFile.lanes as Lane[], NO_LANES: Lane[] = [], NO_COUNTS = new Map<string, number>(), MINUTE = 60_000;
const count = (v: number) => (v < 10 ? v.toFixed(1) : v.toFixed(0));
export const than = (now: number, then: number | null): number | null => (then ? now / then - 1 : null);

const strait = (t: Traffic): Mark => ({ id: t.strait.id, kind: "strait", lon: t.strait.lon, lat: t.strait.lat, name: t.strait.name, text: `${count(t.ships.now)} ships a day, ${count(t.tankers.now)} of them tankers`, size: 4 + Math.sqrt(t.tankers.now) * 1.5, ...(t.ships.now >= 40 || (t.ships.year ?? 0) >= 40 ? { label: `${t.strait.name.replace(/^Strait of /, "").replace(/ (Strait|Canal)$/, "")} ${count(t.ships.now)}` } : {}) });
const storm = (s: Storm): Mark => ({ id: s.id.toLowerCase(), kind: "storm", lon: s.lon, lat: s.lat, name: s.name, text: `${s.knots ?? "?"} knots of wind`, size: 7, label: s.name.replace(/^Tropical (Cyclone|Storm) /, ""), track: s.track });
const quake = (q: Quake): Mark => ({ id: q.id.toLowerCase(), kind: "quake", lon: q.lon, lat: q.lat, name: `Magnitude ${q.size.toFixed(1)}`, text: q.name, size: 3 + (q.size - 5) * 5, ...(q.size >= 6 ? { label: q.size.toFixed(1) } : {}) });
const ship = (s: Ship): Mark => ({ id: String(s.mmsi), kind: "ship", lon: s.lon, lat: s.lat, name: s.name, text: `${KINDS[s.kind]}${s.length ? `, ${s.length} m` : ""}, ${s.moving && s.speed !== null ? `${s.speed.toFixed(1)} knots` : s.status.toLowerCase()}${s.destination ? `, to ${s.destination}` : ""}`, size: s.kind === "other" ? 3.5 : 5, course: s.moving ? s.course : null, ship: s.kind });
const port = (p: (typeof PORTS)[number]): Mark => ({ id: p.word.toLowerCase(), kind: "port", lon: p.lon, lat: p.lat, name: p.name, text: "Seen from space", size: 3.5 });

/** GLOB */
export function WorldPage({ i, page, visible, zone }: ScreenProps) {
  const v = useMemo(() => parseWorld(page.arg), [page.arg]), has = (l: LayerId) => v.layers.has(l), fleetOn = v.flat && has("ship");
  const set = (part: Partial<WorldView>) => setPage(i, { arg: worldWords({ ...v, at: null, ...part }) });
  const flows = useLoad(visible && has("strait") ? straits : null, "straits", 60 * MINUTE), storming = useLoad(visible && has("storm") ? storms : null, "storms", 30 * MINUTE);
  const shaking = useLoad(visible && has("quake") ? quakes : null, "quakes", 10 * MINUTE), fleet = useLoad(visible && fleetOn ? ships : null, "ships", MINUTE);
  const [country, setCountry] = useState<string | null>(null), [names, setNames] = useState<string[]>([]), [seen, setSeen] = useState<{ west: number; south: number; east: number; north: number } | null>(null);
  // Headlines per country, counted again when the feed brings something new.
  const [news, setNews] = useState(0), feed = newsFeed(), wantNews = visible && (has("news") || country !== null);
  useEffect(() => (wantNews ? newsFeed().subscribe(() => setNews(newsFeed().items.length)) : undefined), [wantNews]);
  const muted = useSyncExternalStore(subscribeNewsFilter, newsFilter).muted;
  const items = useMemo(() => feed.items.filter((n) => n.level >= 1 && !isMuted(n, muted)).slice(0, 300), [news, wantNews, muted]);
  const counts = useMemo(() => (has("news") && names.length ? countByCountry(names, items) : NO_COUNTS), [items, names, v]);

  const marks = useMemo((): Mark[] => [
    ...(has("strait") ? (flows.data ?? []).map(strait) : []), ...(has("port") ? PORTS.map(port) : []), ...(has("quake") ? (shaking.data ?? []).map(quake) : []),
    ...(has("storm") ? (storming.data ?? []).map(storm) : []), ...(fleetOn ? (fleet.data?.ships ?? []).map(ship) : []),
  ], [v, flows.data, shaking.data, storming.data, fleet.data]);
  const at = marks.find((m) => m.id === v.at) ?? null, place = PLACES.find((p) => p.word === v.place) ?? PLACES[0]!;
  // A chosen place turns the globe; a sign from a link is brought to the middle once its data is there.
  const middle = useMemo(() => (v.place ? { lon: (place.box[0] + place.box[2]) / 2, lat: (place.box[1] + place.box[3]) / 2, zoom: Math.min(4, 90 / (place.box[2] - place.box[0]) + 0.6) } : null), [v.place]);
  const found = at !== null, target = useMemo(() => (at && !v.place ? { lon: at.lon, lat: at.lat, zoom: 1.6 } : middle), [v.at, found, middle]);
  const box = useMemo(() => (at && !v.place ? [at.lon - 7, at.lat - 4, at.lon + 7, at.lat + 4] as const : at?.kind === "ship" && !inside(place.box, at) ? [at.lon - 2, at.lat - 1, at.lon + 2, at.lat + 1] as const : place.box), [v.at, found, place]);
  const onMark = (m: Mark | null) => { setCountry(null); if ((m?.id ?? null) !== v.at) setPage(i, { arg: worldWords({ ...v, at: m?.id ?? null }) }); };
  const choose = (name: string | null) => { if (name) setCountry((c) => (c === name ? null : name)); else setCountry(null); };
  const look = lookOf(v.look), shared = { id: `glob-${i}`, counts, chosen: country, onChoose: choose, look: v.look, sun: has("sun"), marks, lanes: has("lanes") ? LANES : NO_LANES, mark: v.at, onMark };
  const problems = [flows, storming, shaking, ...(fleetOn ? [fleet] : [])].flatMap((l) => (l.error ? [l.error] : []));
  const far = fleetOn && seen && !(seen.west < BALTIC[2] && seen.east > BALTIC[0] && seen.south < BALTIC[3] && seen.north > BALTIC[1]);
  return (
    <div className="term-screen">
      <WindowTools>
        <Choice label="Shape" value={v.flat ? "MAP" : ""} options={[["", "Globe"], ["MAP", "Flat map"]]} onPick={(w) => set({ flat: w === "MAP", at: v.at })} />
        <Choice label="Surface" value={v.look} options={LOOKS.map((l) => [l.id, l.name])} onPick={(l) => set({ look: l as WorldView["look"], at: v.at })} />
        <label className="muted">Go to <select value={v.place} aria-label="Place" onChange={(e) => set({ place: e.target.value })}>{PLACES.map((p) => <option key={p.word} value={p.word}>{p.name}</option>)}</select></label>
      </WindowTools>
      <WindowTools className="layer-row" id={`glob-layers-${i}`} role="group" aria-label="What the map shows">
        {LAYERS.filter((l) => v.flat || l.id !== "ship").map((l) => {
          const on = has(l.id), color = l.id === "sun" || l.id === "news" ? null : MARK_COLORS[l.id === "lanes" ? "lane" : l.id]();
          return <button key={l.id} type="button" className="layer" data-layer={l.id} aria-pressed={on} disabled={l.id === "sun" && v.look === "night"} onClick={() => { const next = new Set(v.layers); if (on) next.delete(l.id); else next.add(l.id); set({ layers: next, at: v.at }); }}>
            {color && <i style={{ background: color }} />}{l.name}</button>;
        })}
      </WindowTools>
      {problems.map((p) => <div key={p} className="banner" role="alert">{p}</div>)}
      <div className="term-scroll">
        <div className="world-view" id={`glob-view-${i}`}>{v.flat ? <WorldMap {...shared} box={box} onView={setSeen} /> : <WorldGlobe {...shared} onCountries={setNames} target={target} />}</div>
        {far && <p className="muted term-note">Live ships are only shown for the Baltic Sea around Finland, whose traffic agency shares them with everyone. For other seas there is no free source that works without an account. <button type="button" className="link" onClick={() => set({ place: "BALTIC" })}>Go to the Baltic Sea</button></p>}
        {fleetOn && !far && fleet.data && <p className="ship-key muted term-note">{fleet.data.ships.filter((s) => inBaltic(s)).length} ships now:{(["tanker", "cargo", "passenger", "other"] as const).map((k) => <span key={k}><i style={{ background: SHIP_COLORS[k]() }} />{KINDS[k]} {fleet.data!.ships.filter((s) => s.kind === k).length}</span>)}An arrow is a moving ship, a dot one that lies still. A ship on dry land means that its satellite navigation was jammed or fooled.</p>}
        {at && <Chosen i={i} m={at} zone={zone} flow={flows.data?.find((t) => t.strait.id === at.id)} storm={storming.data?.find((s) => s.id.toLowerCase() === at.id)} quake={shaking.data?.find((q) => q.id.toLowerCase() === at.id)} ship={fleet.data?.ships.find((s) => String(s.mmsi) === at.id)} />}
        {country && !at && <CountryNews i={i} name={country} items={items} zone={zone} />}
        {(has("storm") || has("quake")) && <div className="term-pair">
          {has("storm") && <table className="term-table" id={`glob-storms-${i}`}>
            <thead><tr><th>Storms now</th><th>Wind</th><th>Strength</th><th>Last report</th></tr></thead>
            <tbody>{(storming.data ?? []).map((s) => <tr key={s.id} className={`pick${v.at === s.id.toLowerCase() ? " on" : ""}`} data-storm={s.id} onClick={() => set({ at: s.id.toLowerCase(), place: "" })}>
              <th scope="row"><button type="button" className="link">{s.name}</button></th><td>{s.knots === null ? "–" : `${Math.round(s.knots * 1.852)} km/h`}</td><td className="muted">{stormClass(s.knots)}</td><td className="muted">{formatFull(s.time / 1000, zone)}</td></tr>)}
              {!storming.ready && <tr><td colSpan={4} className="muted">Loading…</td></tr>}
              {storming.ready && !storming.data?.length && !storming.error && <tr><td colSpan={4} className="muted">No tropical storm is reported right now.</td></tr>}</tbody>
          </table>}
          {has("quake") && <table className="term-table" id={`glob-quakes-${i}`}>
            <thead><tr><th>Strongest earthquakes, 7 days</th><th>Magnitude</th><th>Depth</th><th>When</th></tr></thead>
            <tbody>{(shaking.data ?? []).slice(0, 8).map((q) => <tr key={q.id} className={`pick${v.at === q.id.toLowerCase() ? " on" : ""}`} data-quake={q.id} onClick={() => set({ at: q.id.toLowerCase(), place: "" })}>
              <th scope="row"><button type="button" className="link">{q.name}</button></th><td><b>{q.size.toFixed(1)}</b></td><td>{Math.round(q.depth)} km</td><td className="muted">{formatFull(q.time / 1000, zone)}</td></tr>)}
              {!shaking.ready && <tr><td colSpan={4} className="muted">Loading…</td></tr>}
              {shaking.ready && !shaking.data?.length && !shaking.error && <tr><td colSpan={4} className="muted">None of magnitude 5 or more.</td></tr>}</tbody>
          </table>}
        </div>}
        <p className="muted term-note">{look.about}{look.id === "today" ? ` (${dayText(Date.parse(`${pictureDay(Date.now())}T12:00:00Z`) / 1000)}, world time; where the sun did not rise there is no picture)` : ""}.
          Rings: straits and canals, larger for more tankers; the number beside one is the ships a day. All of them are in <button type="button" className="link" onClick={() => runIn(i, { symbol: null, fn: FN("SHIP"), arg: "" })}>SHIP</button>.
          Sea lanes are our own calculation of the shortest way by water, not measured traffic. Not for navigation. Sources: <Source href="https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api">NASA GIBS</Source> (pictures),{" "}
          <Source href="https://eonet.gsfc.nasa.gov">NASA EONET</Source> (storms), <Source href="https://earthquake.usgs.gov">US Geological Survey</Source> (earthquakes), <Source href="https://portwatch.imf.org">International Monetary Fund, PortWatch</Source> (straits),{" "}
          <Source href="https://www.digitraffic.fi/en/marine-traffic/">Fintraffic / digitraffic.fi</Source>, <Source href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Source> (ships), Natural Earth (map). None of them endorses this app.</p>
      </div>
    </div>
  );
}
const inside = (b: readonly [number, number, number, number], p: { lon: number; lat: number }) => p.lon >= b[0] && p.lon <= b[2] && p.lat >= b[1] && p.lat <= b[3];
const Fact = ({ name, children }: { name: string; children: React.ReactNode }) => <div><dt>{name}</dt><dd>{children}</dd></div>;
const Change = ({ now, then }: { now: number; then: number | null }) => { const c = than(now, then); return <span className={side(c)}>{share(c, 0)}</span>; };

/** What is known about the chosen sign. */
function Chosen({ i, m, zone, flow, storm: s, quake: q, ship: b }: { i: number; m: Mark; zone: Zone; flow?: Traffic; storm?: Storm; quake?: Quake; ship?: Ship }) {
  const about = m.kind === "strait" ? STRAITS.find((x) => x.id === m.id)?.about : m.kind === "port" ? PORTS.find((p) => p.word.toLowerCase() === m.id)?.about : "";
  return (
    <section className="chosen" id={`glob-chosen-${i}`} aria-label={m.name}>
      <h3>{m.name}</h3>
      {about && <p className="muted">{about}</p>}
      <dl className="des-facts">
        {flow && <><Fact name="Ships a day (7 days)">{count(flow.ships.now)}</Fact><Fact name="Against a year ago"><Change now={flow.ships.now} then={flow.ships.year} /></Fact><Fact name="Tankers a day">{count(flow.tankers.now)}</Fact><Fact name="Against a year ago"><Change now={flow.tankers.now} then={flow.tankers.year} /></Fact></>}
        {s && <><Fact name="Wind">{s.knots === null ? "–" : `${s.knots} knots, ${Math.round(s.knots * 1.852)} km/h`}</Fact><Fact name="Strength">{stormClass(s.knots)}</Fact><Fact name="Last report">{formatFull(s.time / 1000, zone)}</Fact></>}
        {q && <><Fact name="Where">{q.name}</Fact><Fact name="Depth">{Math.round(q.depth)} km</Fact><Fact name="When">{formatFull(q.time / 1000, zone)}</Fact></>}
        {b && <><Fact name="Type">{KINDS[b.kind]}</Fact><Fact name="Length">{b.length ? `${b.length} m` : "–"}</Fact><Fact name="Draught">{b.draught ? `${b.draught.toFixed(1)} m` : "–"}</Fact><Fact name="Status">{b.status}</Fact><Fact name="Speed">{b.speed === null ? "–" : `${b.speed.toFixed(1)} knots`}</Fact><Fact name="Heading to">{b.destination || "–"}</Fact><Fact name="Expects to arrive">{b.arrival || "–"}</Fact><Fact name="Seen">{formatFull(b.seen / 1000, zone)}</Fact></>}
      </dl>
      {flow && <button type="button" className="btn ghost" onClick={() => runIn(i, { symbol: null, fn: FN("SHIP"), arg: wordOf(flow.strait) })}>Two years of this strait</button>}
      {m.kind === "port" && <button type="button" className="btn ghost" onClick={() => runIn(i, { symbol: null, fn: FN("SHIP"), arg: `PORTS ${m.id.toUpperCase()}` })}>See it from space</button>}
      {q && <a className="link" href={q.url} target="_blank" rel="noopener noreferrer">Details at the US Geological Survey</a>}
    </section>
  );
}

/** A clicked country: its headlines and the way to its economy. */
function CountryNews({ i, name, items, zone }: { i: number; name: string; items: readonly NewsItem[]; zone: Zone }) {
  const shown = countryName(name), c = COUNTRIES.find((x) => x.name === shown), list = foldStories(items.filter((n) => mentions(name, n))).slice(0, 5);
  return (
    <section className="chosen" id={`glob-country-${i}`} aria-label={shown}>
      <h3>{shown}</h3>
      {list.length ? <ul>{list.map(({ item: n }) => <li key={n.id}><a href={n.url} target="_blank" rel="noopener noreferrer">{n.title}</a> <small className="muted">{n.source}, {formatFull(n.time / 1000, zone)}</small></li>)}</ul> : <p className="muted">No headline about it among the latest posts.</p>}
      {c && <button type="button" className="btn ghost" onClick={() => runIn(i, { symbol: null, fn: FN("COUN"), arg: c.code })}>Economy of {shown}</button>}
    </section>
  );
}
