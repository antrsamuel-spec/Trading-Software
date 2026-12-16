/** Your own notes (D-128): about a market or in general, with the price of the moment. Kept in this browser only. */
export const NOTES_KEY = "notes.v1";
export interface Note { id: string; /** null: not about one market */ symbol: string | null; text: string; created: number; edited: number | null; price: number | null }
export const MOST_NOTES = 500, LONGEST = 4000;

export function cleanNotes(raw: unknown): Note[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw as Partial<Note>[] : []).flatMap((n): Note[] => {
    if (!n || typeof n.id !== "string" || seen.has(n.id) || typeof n.text !== "string" || !n.text.trim() || !Number.isFinite(n.created)) return [];
    seen.add(n.id);
    return [{ id: n.id, text: n.text.slice(0, LONGEST), created: n.created!, edited: Number.isFinite(n.edited) ? n.edited! : null,
      symbol: typeof n.symbol === "string" && /^[\p{L}\p{N}_]{1,24}$/u.test(n.symbol) ? n.symbol : null, price: Number.isFinite(n.price) && n.price! > 0 ? n.price! : null }];
  }).sort((a, b) => b.created - a.created).slice(0, MOST_NOTES);
}

let list: Note[] | null = null;
const listeners = new Set<() => void>();
/** Newest first. */
export function notes(): Note[] {
  if (!list) { try { list = cleanNotes(JSON.parse(localStorage.getItem(NOTES_KEY) ?? "[]")); } catch { list = []; } }
  return list;
}
export function subscribeNotes(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
/** Returns false if the browser has no room: then nothing is changed, and the text stays in the box. */
function save(next: Note[]): boolean {
  try { localStorage.setItem(NOTES_KEY, JSON.stringify(next)); } catch { return false; }
  list = next;
  for (const fn of listeners) fn();
  return true;
}
/** Returns what was wrong, or null. An old note is never pushed out by a new one. */
export function addNote(symbol: string | null, text: string, price: number | null, now = Date.now()): string | null {
  const t = text.trim().slice(0, LONGEST);
  if (!t) return "Write something first.";
  if (notes().length >= MOST_NOTES) return `There is room for ${MOST_NOTES} notes. Delete some first.`;
  return save([{ id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, symbol, text: t, created: now, edited: null, price }, ...notes()]) ? null : "The browser has no room left for more notes.";
}
export function editNote(id: string, text: string, now = Date.now()): string | null {
  const t = text.trim().slice(0, LONGEST);
  if (!t) return "Write something first.";
  return save(notes().map((n) => (n.id === id && n.text !== t ? { ...n, text: t, edited: now } : n))) ? null : "The browser has no room left for more notes.";
}
export const deleteNote = (id: string): void => { save(notes().filter((n) => n.id !== id)); };
export function resetNotes(): void { list = null; }
/** Notes that hold every word; a market's ticker counts as a word. */
export function findNotes(all: readonly Note[], words: string): Note[] {
  const w = words.toLowerCase().split(/\s+/).filter(Boolean);
  return all.filter((n) => w.every((x) => `${n.symbol ?? ""} ${n.text}`.toLowerCase().includes(x)));
}
