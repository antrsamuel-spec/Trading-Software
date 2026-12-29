/** A settings box's choices saved under a name, to be applied again (D-181). Kept in this browser. */
import type { Look, Model } from "./look";

export const TEMPLATES_KEY = "templates.v1";
const MOST = 20;
type All = Record<string, Record<string, unknown>>;

/** Boxes with the same parts share their templates: all footprints, all trade lists, each indicator's own. */
export const kindOf = (model: Model): string => model.sections.map((s) => s.id).join("+");

function read(): All {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(TEMPLATES_KEY) ?? "{}");
    return raw && typeof raw === "object" ? raw as All : {};
  } catch {
    return {};
  }
}
const write = (all: All) => { try { localStorage.setItem(TEMPLATES_KEY, JSON.stringify(all)); } catch { /* until the page closes */ } };

export const templatesFor = (model: Model): [string, Look][] => Object.entries(read()[kindOf(model)] ?? {}).map(([name, look]) => [name, model.clean(look)]);

export function saveTemplate(model: Model, name: string, look: Look): void {
  const n = name.trim().slice(0, 40), all = read(), kind = kindOf(model), mine = { ...all[kind] };
  if (!n || (!(n in mine) && Object.keys(mine).length >= MOST)) return;
  mine[n] = model.clean(look);
  write({ ...all, [kind]: mine });
}
export function removeTemplate(model: Model, name: string): void {
  const all = read(), kind = kindOf(model), mine = { ...all[kind] };
  delete mine[name];
  write({ ...all, [kind]: mine });
}
