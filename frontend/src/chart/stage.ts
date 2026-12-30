/**
 * The empty start screen of Charts and Terminal (W1, D-177): what it shows, set in boxes like a chart's, and the user's
 * own picture or video, which stays in this browser.
 */
import { makeModel, type Field, type Look, type Section } from "./look";
import { SKIES } from "./sky";

export const STAGE_KEY = "stage.v1";
const DB = "obrium.media", STORE = "media", MOST = 200 * 1024 * 1024;

const color = (key: string, label: string): Field => ({ key, label, type: "color", def: "" });
const toggle = (key: string, label: string, def = true): Field => ({ key, label, type: "toggle", def });
const number = (key: string, label: string, def: number, min: number, max: number, step = 1): Field => ({ key, label, type: "number", def, min, max, step });
const select = (key: string, label: string, def: string, options: [string, string][]): Field => ({ key, label, type: "select", def, options });
const text = (key: string, label: string, def: string, max: number): Field => ({ key, label, type: "text", def, max });
const PLACES: [string, string][] = [["start", "Top or left"], ["center", "Middle"], ["end", "Bottom or right"]];

export const STAGE: Section[] = [
  { id: "stage.words", title: "Text", fields: [toggle("stage.textShow", "Show"), text("stage.text", "Text", "OBRIUM", 40), color("stage.textColor", "Colour"),
    number("stage.textOpacity", "Strength %", 90, 1, 100), number("stage.size", "Size", 120, 12, 300, 2), number("stage.spacing", "Letter spacing %", 4, -5, 60),
    select("stage.weight", "Weight", "700", [["300", "Light"], ["500", "Normal"], ["700", "Bold"]]),
    select("stage.across", "Across", "center", PLACES), select("stage.down", "Height", "center", PLACES)] },
  { id: "stage.second", title: "Second line and clock", fields: [text("stage.line", "Second line", "", 80), number("stage.lineSize", "Size", 16, 10, 60),
    toggle("stage.clock", "Show the time", false), toggle("stage.cities", "Show the time in the trading cities", false), color("stage.lineColor", "Colour")] },
  { id: "stage.back", title: "Background", fields: [color("stage.color", "Colour"),
    select("stage.sky", "Moving background", "none", SKIES.map((s) => [s.id, s.label] as [string, string])),
    select("stage.media", "Your file", "none", [["none", "Not shown"], ["own", "Picture or video you uploaded"]])] },
  { id: "stage.file", title: "How your file is shown", fields: [select("stage.fit", "Size", "cover", [["cover", "Fill the screen"], ["contain", "Whole, with bars"]]),
    number("stage.strength", "Strength %", 100, 5, 100, 5), number("stage.blur", "Blur", 0, 0, 30), number("stage.speed", "Video speed", 1, 0.25, 2, 0.25)] },
];

export const stageModel = makeModel(STAGE);
export const cleanStage = (raw: unknown): Look => stageModel.clean(raw);

export function loadStage(): Look {
  try { return cleanStage(JSON.parse(localStorage.getItem(STAGE_KEY) ?? "{}")); } catch { return {}; }
}
export function saveStage(look: Look): void {
  try { localStorage.setItem(STAGE_KEY, JSON.stringify(look)); } catch { /* until the page closes */ }
}

/** A picture or video a browser can show, small enough to keep. SVG is left out: it can carry code. */
export function mediaKind(file: { type: string; size: number }): "image" | "video" | null {
  if (file.size > MOST) return null;
  if (/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) return "image";
  return /^video\/(mp4|webm|ogg)$/.test(file.type) ? "video" : null;
}

function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(STORE); };
    // "Delete everything" must not be held up by this connection.
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
    r.onerror = () => no(r.error);
  });
}
async function run<T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, no) => {
      const t = db.transaction(STORE, mode), r = act(t.objectStore(STORE));
      t.oncomplete = () => ok(r.result);
      t.onabort = t.onerror = () => no(t.error);
    });
  } finally { db.close(); }
}

const listeners = new Set<() => void>();
export const onMedia = (fn: () => void): (() => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const loadMedia = (): Promise<Blob | undefined> => run<Blob | undefined>("readonly", (s) => s.get("stage") as IDBRequest<Blob | undefined>);
export async function saveMedia(file: Blob | null): Promise<void> {
  await run<unknown>("readwrite", (s) => (file ? s.put(file, "stage") : s.delete("stage")) as IDBRequest<unknown>);
  for (const fn of listeners) fn();
}
