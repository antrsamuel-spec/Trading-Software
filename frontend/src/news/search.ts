/** Searching headlines (D-128): words, "exact phrases", OR, -without, from:newsroom, from:official. And searches that alert. */
import type { NewsItem } from "./classify";
import { OFFICIAL } from "./feed";

interface Term { text: string; exact: boolean; not: boolean }
export interface NewsQuery { /** Every group must fit; a group fits if one of its terms does. */ all: Term[][]; not: Term[]; from: string[] }

/** Short names people type for a newsroom. */
const SHORT: Record<string, string> = { ap: "associatedpress", wsj: "wallstreetjournal", ft: "financialtimes", nyt: "newyorktimes", fed: "federalreserve", nbc: "nbcnews", ecb: "europeancentralbank", iea: "internationalenergyagency", nyfed: "newyorkfed" };
const plain = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”„]/g, '"');

export function parseNews(text: string): NewsQuery {
  const q: NewsQuery = { all: [], not: [], from: [] };
  let or = false;
  for (const m of plain(text).matchAll(/(-?)(?:"([^"]*)"?|(\S+))/g)) {
    const word = m[3] ?? "", not = m[1] === "-", phrase = m[2]?.trim();
    if (!not && word === "or") { or = q.all.length > 0; continue; }
    if (!not && word.startsWith("from:")) { const f = word.slice(5).replace(/[^a-z0-9]/g, ""); if (f) q.from.push(SHORT[f] ?? f); continue; }
    const t: Term = { text: phrase ?? word.replace(/^[,;]+|[,;]+$/g, ""), exact: phrase !== undefined, not };
    if (!t.text) continue;
    if (not) q.not.push(t);
    else if (or) q.all[q.all.length - 1]!.push(t);
    else q.all.push([t]);
    or = false;
  }
  return q;
}
export const emptyQuery = (q: NewsQuery): boolean => !q.all.length && !q.not.length && !q.from.length;

/** A word may be part of a longer one ("bank" finds "banking"); a phrase in quotes stands alone. */
function has(text: string, t: Term): boolean {
  if (!t.exact) return text.includes(t.text);
  for (let at = text.indexOf(t.text); at >= 0; at = text.indexOf(t.text, at + 1)) {
    if (!/[\p{L}\p{N}]/u.test(text[at - 1] ?? " ") && !/[\p{L}\p{N}]/u.test(text[at + t.text.length] ?? " ")) return true;
  }
  return false;
}
export function matchesNews(q: NewsQuery, n: Pick<NewsItem, "title" | "summary" | "source">): boolean {
  const text = plain(`${n.title} ${n.summary}`), source = n.source.toLowerCase().replace(/[^a-z0-9]/g, "");
  // The newsroom's name counts as a word too, as it always did.
  return (!q.from.length || q.from.some((f) => (f === "official" ? OFFICIAL.has(n.source) : source.includes(f)))) && q.all.every((g) => g.some((t) => has(`${text} ${n.source.toLowerCase()}`, t))) && !q.not.some((t) => has(text, t));
}

export const SEARCHES_KEY = "news.searches.v1";
const MOST = 12;
export const cleanSearches = (raw: unknown): string[] => [...new Set((Array.isArray(raw) ? raw : []).filter((x): x is string => typeof x === "string" && !!x.trim() && x.length <= 80).map((x) => x.trim()))].slice(0, MOST);
let list: string[] | null = null;
const listeners = new Set<() => void>();
export function searches(): string[] {
  if (!list) { try { list = cleanSearches(JSON.parse(localStorage.getItem(SEARCHES_KEY) ?? "[]")); } catch { list = []; } }
  return list;
}
export function toggleSearch(text: string): void {
  const t = text.trim(), have = searches();
  list = cleanSearches(have.includes(t) ? have.filter((x) => x !== t) : [t, ...have]);
  try { localStorage.setItem(SEARCHES_KEY, JSON.stringify(list)); } catch { /* kept until the page closes */ }
  for (const fn of listeners) fn();
}
export function subscribeSearches(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function resetSearches(): void { list = null; }
/** The saved search this headline belongs to, if any. */
export const searchFor = (n: NewsItem): string | null => searches().find((s) => { const q = parseNews(s); return !emptyQuery(q) && matchesNews(q, n); }) ?? null;
