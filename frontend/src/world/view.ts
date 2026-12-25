/** The words after GLOB (D-144): what the page shows can be typed, kept in a saved view and linked to. */
import { LOOKS, type LookId } from "./pictures";

export const LAYERS = [
  { id: "sun", word: "SUN", name: "Day and night", on: true }, { id: "lanes", word: "LANES", name: "Sea lanes", on: true },
  { id: "strait", word: "STRAITS", name: "Straits", on: true }, { id: "storm", word: "STORMS", name: "Storms", on: true },
  { id: "quake", word: "QUAKES", name: "Earthquakes", on: true }, { id: "port", word: "PORTS", name: "Ports from space", on: false },
  { id: "ship", word: "SHIPS", name: "Ships now", on: false }, { id: "news", word: "NEWS", name: "Headlines", on: false },
] as const;
export type LayerId = (typeof LAYERS)[number]["id"];
/** Places to jump to: west, south, east, north. */
export const PLACES: { word: string; name: string; box: readonly [number, number, number, number] }[] = [
  { word: "", name: "World", box: [-168, -56, 178, 74] },
  { word: "EUROPE", name: "Europe", box: [-12, 35, 34, 62] },
  { word: "BALTIC", name: "Baltic Sea", box: [15.5, 57.4, 31, 63.4] },
  { word: "GULF", name: "The Gulf", box: [46.5, 22.5, 61, 31] },
  { word: "REDSEA", name: "Red Sea and Suez", box: [30, 10.5, 46, 32] },
  { word: "BLACKSEA", name: "Black Sea", box: [22, 38, 42, 47.5] },
  { word: "MALACCA", name: "Malacca and Singapore", box: [94, -3, 108, 8.5] },
  { word: "CHINA", name: "China and Japan", box: [105, 14, 146, 43] },
  { word: "PANAMA", name: "Gulf of Mexico and Panama", box: [-98, 6, -72, 31] },
];
export interface WorldView { flat: boolean; look: LookId; place: string; layers: ReadonlySet<LayerId>; /** A sign to point out. */ at: string | null }

export function parseWorld(arg: string): WorldView {
  const words = arg.trim().toUpperCase().split(/\s+/).filter(Boolean), layers = new Set<LayerId>(LAYERS.filter((l) => l.on).map((l) => l.id));
  const out = { flat: false, look: "map" as LookId, place: "", at: null as string | null };
  for (const w of words) {
    const look = LOOKS.find((l) => l.word && l.word === w), layer = LAYERS.find((l) => l.word === w || `-${l.word}` === w), place = PLACES.find((p) => p.word && p.word === w);
    if (w === "MAP") out.flat = true;
    else if (look) out.look = look.id;
    else if (layer) { if (w.startsWith("-")) layers.delete(layer.id); else layers.add(layer.id); }
    else if (place) out.place = place.word;
    else if (w.startsWith("@")) out.at = w.slice(1).toLowerCase();
  }
  // The live ships come from the Baltic Sea: going there shows them.
  if (out.place === "BALTIC" && !words.includes("-SHIPS")) layers.add("ship");
  return { ...out, layers };
}
export function worldWords(v: WorldView): string {
  const out = [v.flat ? "MAP" : "", LOOKS.find((l) => l.id === v.look)!.word, v.place];
  for (const l of LAYERS) {
    const on = v.layers.has(l.id), usual = l.on || (l.id === "ship" && v.place === "BALTIC");
    if (on !== usual) out.push(on ? l.word : `-${l.word}`);
  }
  if (v.at) out.push(`@${v.at}`);
  return out.filter(Boolean).join(" ");
}
