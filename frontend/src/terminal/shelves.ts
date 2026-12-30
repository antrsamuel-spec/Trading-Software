/** The order of the list of everything: the owner's favourites, then the main pages, then the rest under Advanced (brief items 35, 43, 47). */
import { FN_GROUPS, FUNCTIONS, type Fn } from "./functions";

export const FAVOURITES_KEY = "favourites.v1";
/** The pages offered first. Everything else is one click further, never gone. */
export const CORE: readonly string[] = ["GP", "FPC", "HEAT", "CVD", "MDM", "W", "MOST", "DES", "FUND", "ALRT", "ECO", "NEWS", "RISK", "JRNL", "BTST"];

export function loadFavourites(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(FAVOURITES_KEY) ?? "[]");
    return Array.isArray(kept) ? kept.filter((c): c is string => typeof c === "string") : [];
  } catch { return []; }
}
export function saveFavourites(codes: string[]): void {
  try { localStorage.setItem(FAVOURITES_KEY, JSON.stringify(codes)); } catch { /* private window: kept for this visit */ }
}

/** Codes that are a shortcut into another page: they can still be typed, and are not listed a second time (brief item 44). */
export const SHORTCUTS: readonly string[] = ["TOP"];

export interface Shelf { name: "Favourites" | "Main" | "Advanced"; items: Fn[] }

/** What the list shows for these words: each function once, empty shelves left out. */
export function shelves(query: string, favourites: readonly string[]): Shelf[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const fits = (f: Fn) => f.code !== "HELP" && !SHORTCUTS.includes(f.code) && words.every((w) => [f.code, f.name, f.group, ...f.also].join(" ").toLowerCase().includes(w));
  const byCode = new Map(FUNCTIONS.filter(fits).map((f) => [f.code, f]));
  const take = (codes: readonly string[]) => codes.flatMap((c) => { const f = byCode.get(c); byCode.delete(c); return f ? [f] : []; });
  const first = take(favourites), main = take(CORE);
  // A code typed in full comes first, so that Enter opens it.
  const exact = (f: Fn) => (words.length === 1 && f.code.toLowerCase() === words[0] ? 0 : 1);
  const rest = [...byCode.values()].sort((a, b) => exact(a) - exact(b) || FN_GROUPS.indexOf(a.group) - FN_GROUPS.indexOf(b.group));
  const all: Shelf[] = [{ name: "Favourites", items: first }, { name: "Main", items: main }, { name: "Advanced", items: rest }];
  return all.filter((s) => s.items.length > 0);
}
