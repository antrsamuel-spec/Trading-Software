/** The order of the headlines and the words the owner does not want to see (brief item 39). Rules, not a judgement. */
import type { NewsItem } from "./classify";

export const FILTER_KEY = "news.filter.v1";
/** Older than this, a headline about the chosen market or a big one stands with the rest. */
const FRESH = 24 * 3_600_000;

export interface NewsFilter { muted: string[]; /** Leave the headlines in order of time. */ newest: boolean }

export function cleanFilter(raw: unknown): NewsFilter {
  const r = (raw && typeof raw === "object" ? raw : {}) as { muted?: unknown; newest?: unknown };
  const muted = (Array.isArray(r.muted) ? r.muted : []).filter((w): w is string => typeof w === "string")
    .map((w) => w.trim().toLowerCase()).filter((w) => w.length > 0 && w.length <= 40);
  return { muted: [...new Set(muted)].slice(0, 50), newest: r.newest === true };
}

export function isMuted(n: Pick<NewsItem, "title" | "summary" | "source">, muted: readonly string[]): boolean {
  if (!muted.length) return false;
  const text = `${n.title} ${n.summary} ${n.source}`.toLowerCase();
  return muted.some((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`).test(text));
}

/** The chosen market first, then the big news (breaking, or something that happened), then everything else; newest first in each. */
export function rankNews<T extends NewsItem>(items: readonly T[], names: readonly string[], now: number, newest = false): T[] {
  const tier = (n: T) => (newest || now - n.time > FRESH ? 2 : n.affects.some((a) => names.includes(a)) ? 0 : n.level === 2 || n.event ? 1 : 2);
  return [...items].sort((a, b) => tier(a) - tier(b) || b.time - a.time);
}

let filter: NewsFilter | null = null;
const listeners = new Set<() => void>();

export function newsFilter(): NewsFilter {
  if (filter) return filter;
  try { filter = cleanFilter(JSON.parse(localStorage.getItem(FILTER_KEY) ?? "null")); } catch { filter = cleanFilter(null); }
  return filter;
}
export function setNewsFilter(next: Partial<NewsFilter>): void {
  filter = cleanFilter({ ...newsFilter(), ...next });
  try { localStorage.setItem(FILTER_KEY, JSON.stringify(filter)); } catch { /* private window: kept for this visit */ }
  listeners.forEach((fn) => fn());
}
export function subscribeNewsFilter(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
