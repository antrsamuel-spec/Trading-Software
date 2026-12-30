/** SHIP (D-144): traffic through the world's straits, ports seen from space, and the ships in the Baltic Sea now. */
import { useEffect, useMemo, useRef, useState } from "react";

import { LinesChart } from "../components/LinesChart";
import { Spark } from "../components/Spark";
import { DAY, dayText } from "../economy/measures";
import { formatFull } from "../format";
import { COMPARE_COLORS } from "../theme";
import { SHIP_COLORS } from "../world/draw";
import { ships, straitDays, straits } from "../world/load";
import { PORTS, portPicture, portWeight, scenes, WIDE, type Port } from "../world/pictures";
import { KINDS, type Ship, type ShipKind } from "../world/ships";
import { smooth, STRAITS, wordOf } from "../world/straits";
import { WindowTools } from "../components/WindowTools";
import { Choice, Head, Loading, order, share, Source, type Sort } from "./economyParts";
import { FN } from "./functions";
import { side, useLoad, type ScreenProps } from "./parts";
import { runIn, setPage } from "./store";
import { than } from "./WorldScreens";

const HOUR = 3_600_000, MINUTE = 60_000;
type View = "" | "PORTS" | "NOW";
const VIEWS: [View, string][] = [["", "Straits"], ["PORTS", "Ports from space"], ["NOW", "Ships now"]];

export function Shipping(props: ScreenProps) {
  const { i, page } = props, words = page.arg.trim().toUpperCase().split(/\s+/).filter(Boolean), view: View = words[0] === "PORTS" || words[0] === "PORT" ? "PORTS" : words[0] === "NOW" ? "NOW" : "";
  const tabs = <Choice label="Page" value={view} options={VIEWS} onPick={(v) => setPage(i, { arg: v })} />;
  if (view === "PORTS") return <FromSpace {...props} tabs={tabs} word={words[1] ?? ""} />;
  if (view === "NOW") return <ShipsNow {...props} tabs={tabs} word={words[1] ?? ""} />;
  return <Straits {...props} tabs={tabs} words={words} />;
}
interface Part extends ScreenProps { tabs: React.ReactNode }

// ---- straits --------------------------------------------------------------------------------------

type Key = "ships" | "shipsWeek" | "shipsYear" | "tankers" | "tankersWeek" | "tankersYear";
const per = (v: number) => (v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString("en-US"));

function Straits({ i, visible, zone, tabs, words }: Part & { words: string[] }) {
  const tankers = words.includes("TANKERS"), chosen = STRAITS.find((s) => words.includes(wordOf(s))) ?? STRAITS[0]!;
  const { data, error } = useLoad(visible ? straits : null, "straits", HOUR), days = useLoad(visible ? () => straitDays(chosen.id) : null, chosen.id, HOUR);
  const [sort, set] = useState<Sort<Key>>({ by: "ships", down: true }), head = { sort, set };
  const go = (word: string, only = tankers) => setPage(i, { arg: `${word}${only ? " TANKERS" : ""}` });
  const rows = useMemo(() => (data ?? []).map((t) => {
    const keys: Record<Key, number | null> = { ships: t.ships.now, shipsWeek: than(t.ships.now, t.ships.week), shipsYear: than(t.ships.now, t.ships.year), tankers: t.tankers.now, tankersWeek: than(t.tankers.now, t.tankers.week), tankersYear: than(t.tankers.now, t.tankers.year) };
    return { t, keys };
  }), [data]);
  const sorted = [...rows].sort((a, b) => order(sort, a.keys[sort.by], b.keys[sort.by])), until = (data ?? []).reduce((a, t) => (t.until > a ? t.until : a), ""), old = until && Date.now() - Date.parse(until) > 21 * DAY * 1000;
  // This year and the year before on one calendar: 364 days keep the weekdays in step.
  const lines = useMemo(() => {
    const s = smooth(days.data ?? [], (r) => (tankers ? r.tankers : r.ships)), end = s[s.length - 1]?.time ?? 0, year = 364 * DAY;
    return [{ name: "Last 12 months", color: COMPARE_COLORS[0]!, points: s.filter((p) => p.time > end - year).map((p) => ({ time: p.time + DAY / 2, value: p.value })) },
      { name: "The 12 months before", color: COMPARE_COLORS[1]!, points: s.filter((p) => p.time <= end - year && p.time > end - 2 * year).map((p) => ({ time: p.time + year + DAY / 2, value: p.value })) }];
  }, [days.data, tankers]);
  const now = data?.find((t) => t.strait.id === chosen.id);
  return (
    <div className="term-screen">
      <WindowTools info={<>
        <span className="muted">{until ? `Seven days up to ${dayText(Date.parse(`${until}T12:00:00Z`) / 1000)}` : ""}</span>
      </>}>{tabs}
        <Choice label="Which ships" value={tankers ? "T" : ""} options={[["", "All ships"], ["T", "Tankers"]]} onPick={(v) => go(wordOf(chosen), v === "T")} />
        <button type="button" className="btn ghost" onClick={() => runIn(i, { symbol: null, fn: FN("GLOB"), arg: `@${chosen.id}` })}>On the globe</button>
      </WindowTools>
      {(error ?? days.error) && <div className="banner" role="alert">{error ?? days.error}</div>}
      {old && <div className="banner" role="alert">These numbers are old: the newest day is {dayText(Date.parse(until) / 1000)}.</div>}
      <div className="term-scroll">
        <LinesChart id={`ship-chart-${i}`} title={`${chosen.name}: ${tankers ? "tankers" : "ships"} a day, average of seven days`} lines={lines} zone={zone} precision={0} dates />
        <p className="muted term-note" id={`ship-about-${i}`}>{chosen.about} {now && <><b>{per((tankers ? now.tankers : now.ships).now)}</b> {tankers ? "tankers" : "ships"} a day now{(tankers ? now.tankers : now.ships).year ? <>, <b>{per((tankers ? now.tankers : now.ships).year!)}</b> in the same week a year ago</> : ""}.</>}</p>
        {!data && !error && <Loading />}
        {rows.length > 0 && <table className="term-table" id={`ship-table-${i}`}>
          <thead><tr><th>Strait or canal</th><Head {...head} by="ships" title="Average of the last seven days">Ships a day</Head><Head {...head} by="shipsWeek">1 week</Head><Head {...head} by="shipsYear" title="Against the same week a year ago">1 year</Head>
            <Head {...head} by="tankers" title="Oil, products, gas and chemicals">Tankers a day</Head><Head {...head} by="tankersWeek">1 week</Head><Head {...head} by="tankersYear">1 year</Head><th>{tankers ? "Tankers" : "Ships"}, half a year</th></tr></thead>
          <tbody>{sorted.map(({ t, keys }) => (
            <tr key={t.strait.id} className={`pick${t.strait.id === chosen.id ? " on" : ""}`} data-strait={wordOf(t.strait)} title={t.strait.about} onClick={() => go(wordOf(t.strait))}>
              <th scope="row"><button type="button" className="link">{t.strait.name}</button></th><td><b>{per(t.ships.now)}</b></td><td className={side(keys.shipsWeek)}>{share(keys.shipsWeek, 0)}</td><td className={side(keys.shipsYear)}>{share(keys.shipsYear, 0)}</td>
              <td><b>{per(t.tankers.now)}</b></td><td className={side(keys.tankersWeek)}>{share(keys.tankersWeek, 0)}</td><td className={side(keys.tankersYear)}>{share(keys.tankersYear, 0)}</td><td><Spark values={(tankers ? t.tankers : t.ships).weeks} title={`${t.strait.name}, 26 weeks`} /></td>
            </tr>))}</tbody>
        </table>}
        <p className="muted term-note">Counted from the ships' radio signals. A ship that switches its signal off, or whose signal is jammed, is missing, so near wars the real number is higher. Small numbers make large percentages.
          New days arrive once a week and are corrected later. What the United States has in its tanks: <button type="button" className="link" onClick={() => runIn(i, { symbol: null, fn: FN("ENRG"), arg: "" })}>ENRG</button>. Source: <Source href="https://portwatch.imf.org">International Monetary Fund, PortWatch</Source>; averages and changes are calculated here. Not trading advice.</p>
      </div>
    </div>
  );
}

// ---- ports from space -------------------------------------------------------------------------------

function FromSpace({ i, visible, zone, tabs, word }: Part & { word: string }) {
  const port: Port = PORTS.find((p) => p.word === word) ?? PORTS.find((p) => p.word === "SINGAPORE")!;
  const list = useLoad(visible ? () => scenes(port) : null, port.word), [at, setAt] = useState({ port: "", n: 0 }), n = at.port === port.word ? at.n : 0, scene = list.data?.[n], [sharp, setSharp] = useState(false);
  const shot = useLoad(visible && scene ? () => portPicture(scene, port, sharp) : null, `${scene?.id}-${port.word}-${sharp}`), weight = useLoad(visible && scene && !sharp ? () => portWeight(scene, port, true) : null, `${scene?.id}-${port.word}`);
  const canvas = useRef<HTMLCanvasElement>(null), shown = useRef<string>("");
  useEffect(() => {
    const c = canvas.current, d = shot.data;
    if (!c || !d) return;
    c.width = d.width; c.height = d.height;
    c.getContext("2d")!.putImageData(new ImageData(d.data, d.width, d.height), 0, 0);
    shown.current = port.word;
  }, [shot.data, port.word]);
  const move = (by: number) => setAt({ port: port.word, n: Math.max(0, Math.min((list.data?.length ?? 1) - 1, n + by)) }), error = list.error ?? shot.error, none = list.ready && !list.error && !list.data?.length;
  return (
    <div className="term-screen">
      <WindowTools>{tabs}
        <label className="muted">Port <select id={`ship-port-${i}`} value={port.word} onChange={(e) => setPage(i, { arg: `PORTS ${e.target.value}` })}>{PORTS.map((p) => <option key={p.word} value={p.word}>{p.name}</option>)}</select></label>
        <div className="timeframes" role="group" aria-label="Picture"><button type="button" data-do="older" disabled={!list.data || n >= list.data.length - 1} onClick={() => move(1)}>‹ Older</button><button type="button" data-do="newer" disabled={n === 0} onClick={() => move(-1)}>Newer ›</button></div>
        <button type="button" className="btn ghost" data-do="sharp" aria-pressed={sharp} title="10 metres to a dot instead of 20" onClick={() => setSharp(!sharp)}>{sharp ? "Smaller picture" : `Sharper${weight.data ? ` (loads ${Math.round(weight.data / 1e6)} MB)` : ""}`}</button>
      </WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        <figure className="from-space" id={`ship-space-${i}`} data-state={shot.data ? "ready" : error || none ? "none" : "loading"} data-day={scene ? new Date(scene.time).toISOString().slice(0, 10) : ""}>
          <figcaption><b>{port.name}</b> {scene && <span className="muted">{formatFull(scene.time / 1000, zone)} · clouds over {Math.round(scene.cloud)} % of the whole picture</span>}<br />{port.about}</figcaption>
          <div className="space-box"><canvas ref={canvas} role="img" aria-label={`${port.name} from space`} style={shot.data || shown.current === port.word ? undefined : { visibility: "hidden" }} />
          {!shot.data && <p className="globe-failed muted">{none ? "No clear picture of this place in the last weeks." : error ? "" : "Loading the picture (about 2 MB)…"}</p>}
          {shot.data && <div className="map-scale" aria-hidden="true"><i style={{ width: `${(2000 / WIDE) * 100}%` }} />2 km</div>}</div>
        </figure>
        <p className="muted term-note">Bright dots and dashes on the water are ships, a V behind one is its wake. The satellites pass every few days, so this is not live; pictures full of clouds are left out. The part shown is 16 by 10 kilometres.
          Contains modified <Source href="https://dataspace.copernicus.eu">Copernicus Sentinel</Source> data {scene ? new Date(scene.time).getUTCFullYear() : new Date().getUTCFullYear()}, found through <Source href="https://earth-search.aws.element84.com/v1">Earth Search</Source>.</p>
      </div>
    </div>
  );
}

// ---- ships now --------------------------------------------------------------------------------------

type ShipKey = "length" | "draught" | "speed" | "seen";
const FILTERS: [string, string][] = [["TANKER", "Tankers"], ["CARGO", "Cargo"], ["PASSENGER", "Passenger"], ["ALL", "All"]];

function ShipsNow({ i, visible, tabs, word }: Part & { word: string }) {
  const { data, error } = useLoad(visible ? ships : null, "ships", MINUTE), only = FILTERS.some(([w]) => w === word) ? word : "TANKER", [sort, set] = useState<Sort<ShipKey>>({ by: "length", down: true }), head = { sort, set };
  const list = (data?.ships ?? []).filter((s) => only === "ALL" || s.kind === only.toLowerCase()), sorted = [...list].sort((a, b) => order(sort, a[sort.by], b[sort.by])).slice(0, 200);
  const tally = (f: (s: Ship) => boolean) => list.filter(f).length, late = data && Date.now() - data.at > 5 * MINUTE, now = Date.now();
  return (
    <div className="term-screen">
      <WindowTools info={<>
        {data && <span className="muted" id={`ship-count-${i}`}>{list.length} in the Baltic Sea: {tally((s) => s.moving)} moving, {tally((s) => s.status === "At anchor")} at anchor, {tally((s) => s.status === "In port")} in port</span>}
      </>}>{tabs}
        <Choice label="Which ships" value={only} options={FILTERS} onPick={(v) => setPage(i, { arg: `NOW ${v}` })} />
        <button type="button" className="btn ghost" onClick={() => runIn(i, { symbol: null, fn: FN("GLOB"), arg: "MAP BALTIC" })}>On the map</button>
      </WindowTools>
      {error && <div className="banner" role="alert">{error}</div>}
      {late && <div className="banner" role="alert">These positions are more than five minutes old.</div>}
      <div className="term-scroll">
        {!data && !error && <Loading />}
        {data && <table className="term-table" id={`ship-now-${i}`}>
          <thead><tr><th>Ship</th><th>Type</th><Head {...head} by="length">Length</Head><Head {...head} by="draught" title="How deep it lies in the water: a loaded tanker lies deeper">Draught</Head><th>Status</th><Head {...head} by="speed">Speed</Head><th title="Typed in by the crew, often shortened">Heading to</th><th title="World time (UTC), as the crew entered it">Expects to arrive</th><Head {...head} by="seen">Seen</Head></tr></thead>
          <tbody>{sorted.map((s) => (
            <tr key={s.mmsi} className="pick" data-ship={s.mmsi} onClick={() => runIn(i, { symbol: null, fn: FN("GLOB"), arg: `MAP BALTIC @${s.mmsi}` })}>
              <th scope="row"><button type="button" className="link" title="Show it on the map">{s.name}</button></th><td className="muted"><span className="ship-kind"><i style={{ background: SHIP_COLORS[s.kind as ShipKind]() }} />{KINDS[s.kind]}</span></td><td>{s.length ? `${s.length} m` : "–"}</td><td>{s.draught ? `${s.draught.toFixed(1)} m` : "–"}</td>
              <td className="muted">{s.status}</td><td>{s.speed === null ? "–" : `${s.speed.toFixed(1)} kn`}</td><td>{s.destination || "–"}</td><td className="muted">{s.arrival || "–"}</td><td className="muted">{Math.max(0, Math.round((now - s.seen) / MINUTE))} min ago</td>
            </tr>))}</tbody>
        </table>}
        <p className="muted term-note">Asked for once a minute from the open radio stations of Finland's traffic agency, which hear ships in and around the Baltic Sea, among them the tankers from Russia's Baltic ports. For other seas there is no free source that works without an account. Pleasure craft, the navy and the police are left out.
          What a crew types in (destination, arrival, draught) can be old or wrong. Not for navigation. Source: <Source href="https://www.digitraffic.fi/en/marine-traffic/">Fintraffic / digitraffic.fi</Source>, licence <Source href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Source>.</p>
      </div>
    </div>
  );
}
