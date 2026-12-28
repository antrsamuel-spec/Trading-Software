/**
 * A record of the options, written while the app is open (D-144). Deribit gives away no history of open interest, so what is
 * not written down is lost: once an hour every open option near the price, every five minutes the levels that follow from it.
 * Kept in this browser (IndexedDB "options-record"). On your own computer the app also has the hourly record of its server (D-061).
 */
import { atmFor, type Chain } from "./chain";
import { levelsOf, openOf, priceOf, type Open } from "./exposure";
import { optionFeed } from "./feed";

export const HOUR = 3_600_000, STEP = 300_000, DAY = 86_400_000;
/** How far from the price (share) and how far ahead options are written down: about 97 % of all gamma. */
export const REACH = 0.4, AHEAD = 200 * DAY;
const KEEP_BOOKS = 45 * DAY, KEEP_MARKS = 400 * DAY;

/** Every open option near the price at one moment. */
export interface Book { time: number; price: number; options: Open[] }
/** The levels at one moment, dollars per 1 % move. */
export interface Mark {
  time: number; price: number; total: number; flip: number | null; call: number | null; put: number | null;
  /** Volatility for 30 days, 0.6 = 60 %. */
  vol: number | null;
  /** Premium pressure (0 to 100) and hedging (dollars) of the 30 minutes before, if the trades were loaded. */
  score: number | null; hedging: number | null;
}

interface PackedBook { coin: string; time: number; price: number; expiries: number[]; at: Uint8Array; call: Uint8Array; strike: Float64Array; iv: Float32Array; open: Float32Array; basis?: Float32Array }
export function pack(coin: string, b: Book): PackedBook {
  const list = b.options.filter((o) => Math.abs(o.strike / b.price - 1) <= REACH && o.expiry - b.time <= AHEAD), expiries = [...new Set(list.map((o) => o.expiry))].sort((x, y) => x - y);
  return { coin, time: b.time, price: b.price, expiries, at: Uint8Array.from(list, (o) => expiries.indexOf(o.expiry)), call: Uint8Array.from(list, (o) => (o.call ? 1 : 0)),
    strike: Float64Array.from(list, (o) => o.strike), iv: Float32Array.from(list, (o) => o.iv), open: Float32Array.from(list, (o) => o.open), ...(list.some((o) => o.basis !== undefined) ? { basis: Float32Array.from(list, (o) => o.basis ?? 1) } : {}) };
}
export const unpack = (p: PackedBook): Book => ({ time: p.time, price: p.price, options: Array.from(p.strike, (strike, k) => ({ strike, call: p.call[k] === 1, iv: p.iv[k]!, expiry: p.expiries[p.at[k]!]!, open: p.open[k]!, ...(p.basis ? { basis: p.basis[k]! } : {}) })) });

/** Where the record is kept. In tests: memory. */
export interface Store {
  has(kind: "books" | "marks", coin: string, from: number, to: number): Promise<boolean>;
  put(kind: "books" | "marks", value: { coin: string; time: number }): Promise<void>;
  range<T>(kind: "books" | "marks", coin: string, from: number, to: number): Promise<T[]>;
  times(kind: "books" | "marks", coin: string): Promise<number[]>;
  dropBefore(kind: "books" | "marks", coin: string, time: number): Promise<void>;
}
const DB = "options-record";
const done = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error ?? new Error("The browser's storage did not answer.")); });
class BrowserStore implements Store {
  private db: Promise<IDBDatabase> | null = null;
  private open(): Promise<IDBDatabase> {
    return this.db ??= new Promise((ok, no) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { for (const kind of ["books", "marks"]) r.result.createObjectStore(kind, { keyPath: ["coin", "time"] }); };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); this.db = null; }; ok(r.result); };
      r.onerror = () => { this.db = null; no(r.error ?? new Error("The browser's storage could not be opened.")); };
    });
  }
  private async at(kind: string, mode: IDBTransactionMode): Promise<IDBObjectStore> { return (await this.open()).transaction(kind, mode).objectStore(kind); }
  private keys = (coin: string, from: number, to: number) => IDBKeyRange.bound([coin, from], [coin, to]);
  async has(kind: "books" | "marks", coin: string, from: number, to: number): Promise<boolean> { return await done((await this.at(kind, "readonly")).count(this.keys(coin, from, to))) > 0; }
  async put(kind: "books" | "marks", value: { coin: string; time: number }): Promise<void> { await done((await this.at(kind, "readwrite")).put(value)); }
  async range<T>(kind: "books" | "marks", coin: string, from: number, to: number): Promise<T[]> { return await done((await this.at(kind, "readonly")).getAll(this.keys(coin, from, to))) as T[]; }
  async times(kind: "books" | "marks", coin: string): Promise<number[]> { return (await done((await this.at(kind, "readonly")).getAllKeys(this.keys(coin, 0, Number.MAX_SAFE_INTEGER))) as [string, number][]).map((k) => k[1]); }
  async dropBefore(kind: "books" | "marks", coin: string, time: number): Promise<void> { await done((await this.at(kind, "readwrite")).delete(this.keys(coin, 0, time))); }
}
let store: Store | null = typeof indexedDB === "undefined" ? null : new BrowserStore();
/** For tests. */
export const useStore = (s: Store | null): void => { store = s; slots.clear(); };

// ---- writing ----------------------------------------------------------------------------------------

const slots = new Map<string, number>();
export let recordError: string | null = null;
const flows = new Map<string, { at: number; score: number | null; hedging: number }>();
/** The screens that have the trades leave the newest figures here for the next mark. */
export const noteFlow = (coin: string, at: number, score: number | null, hedging: number): void => { flows.set(coin, { at, score, hedging }); };
const SLOTS = [["books", HOUR], ["marks", STEP]] as const, slotOf = (now: number, size: number): number => Math.floor(now / size) * size;
/** Whether this coin's hour or five minutes still have to be written. */
export const due = (coin: string, now: number): boolean => SLOTS.some(([kind, size]) => slots.get(`${kind}:${coin}`) !== slotOf(now, size));
/** Called whenever a chain is on hand: writes what is due. Two open tabs do not write the same hour twice. */
export async function offer(chain: Chain, now: number): Promise<void> {
  // The overview must be fresh: a chain from before a break is not today's.
  if (!store || now - chain.time > 3 * 60_000) return;
  for (const [kind, size] of SLOTS) {
    const slot = slotOf(now, size), key = `${kind}:${chain.coin}`;
    if (slots.get(key) === slot) continue;
    slots.set(key, slot);
    try {
      if (await store.has(kind, chain.coin, slot, slot + size - 1)) continue;
      const list = openOf(chain), price = priceOf(chain);
      if (kind === "books") { await store.put(kind, pack(chain.coin, { time: now, price, options: list })); await store.dropBefore(kind, chain.coin, now - KEEP_BOOKS); } else {
        const l = levelsOf(list, price, now), f = flows.get(chain.coin), known = f && now - f.at < 120_000, mark: Mark & { coin: string } = { coin: chain.coin, time: now, price, total: l.total, flip: l.flip, call: l.calls[0] ?? null, put: l.puts[0] ?? null, vol: atmFor(chain, 30 / 365), score: known ? f.score : null, hedging: known ? f.hedging : null };
        await store.put(kind, mark);
        if (slot % DAY < STEP) await store.dropBefore(kind, chain.coin, now - KEEP_MARKS);
      }
      recordError = null;
    } catch (e) { recordError = e instanceof Error ? e.message : String(e); }
  }
}

export const OPTIONS_KEY = "options.v1";
let keep: string[] | null = null;
const listeners = new Set<() => void>(), running = new Map<string, () => void>();
/** Coins that are recorded on every screen while the app is open, not only while an options screen is. */
export function kept(): string[] {
  if (!keep) { try { const v = JSON.parse(localStorage.getItem(OPTIONS_KEY) ?? "null") as { keep?: unknown } | null; keep = Array.isArray(v?.keep) ? v.keep.filter((c): c is string => typeof c === "string" && /^[A-Z0-9]{2,12}$/.test(c)).slice(0, 7) : []; } catch { keep = []; } }
  return keep;
}
export const subscribeKept = (fn: () => void): (() => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export function toggleKept(coin: string): void {
  const now = kept();
  keep = now.includes(coin) ? now.filter((c) => c !== coin) : [...now, coin];
  try { localStorage.setItem(OPTIONS_KEY, JSON.stringify({ keep })); } catch { /* until the page closes */ }
  runKept();
  for (const fn of listeners) fn();
}
/** Starts and stops the connections of the kept coins. Called once the visitor has agreed to the notice. */
export function runKept(): void {
  for (const [coin, off] of running) if (!kept().includes(coin)) { off(); running.delete(coin); }
  for (const coin of kept()) if (!running.has(coin)) { const feed = optionFeed(coin); running.set(coin, feed.subscribe(() => { const now = Date.now(), c = due(coin, now) ? feed.chain() : null; if (c) void offer(c, now); })); }
}

// ---- reading ----------------------------------------------------------------------------------------

const atHome = (): boolean => typeof location !== "undefined" && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
type Served = { books: { time: number; price: number; options: [number, 0 | 1, number, number, number, number?][] }[] };
const served = new Map<string, { at: number; data: Promise<Book[]> }>();
/** One UTC day of the hourly record that the app's own server keeps on this computer. */
function fromServer(coin: string, day: string): Promise<Book[]> {
  const key = `${coin}:${day}`, have = served.get(key);
  if (have && Date.now() - have.at < 600_000) return have.data;
  const data = fetch(`/feeds/option-books/${coin}/${day}.json`).then(async (r) => (r.ok ? ((await r.json()) as Served).books : [])).then((list) => list.map((b) => ({ time: b.time, price: b.price,
    options: b.options.map(([strike, call, iv, expiry, open, basis]) => ({ strike, call: call === 1, iv, expiry, open, ...(basis ? { basis } : {}) })) }))).catch(() => []);
  served.set(key, { at: Date.now(), data });
  return data;
}
export const dayOf = (time: number): string => new Date(time).toISOString().slice(0, 10);
/** All books between two moments, oldest first; at most one per hour. */
export async function books(coin: string, from: number, to: number): Promise<Book[]> {
  const own = store ? (await store.range<PackedBook>("books", coin, from, to).catch(() => [])).map(unpack) : [], days: string[] = [];
  if (atHome()) for (let d = Math.floor(from / DAY) * DAY; d <= to; d += DAY) days.push(dayOf(d));
  const other = (await Promise.all(days.map((d) => fromServer(coin, d)))).flat().filter((b) => b.time >= from && b.time <= to), by = new Map<number, Book>();
  for (const b of [...own, ...other]) by.set(Math.floor(b.time / HOUR), b);
  return [...by.values()].sort((a, b) => a.time - b.time);
}
export const marks = async (coin: string, from: number, to: number): Promise<Mark[]> => (store ? await store.range<Mark>("marks", coin, from, to).catch(() => []) : []);
/** The UTC days with at least one book, newest first, and how many hours each has. */
export async function recordedDays(coin: string): Promise<{ day: string; hours: number }[]> {
  const by = new Map<string, Set<number>>(), add = (t: number) => { const d = dayOf(t); by.set(d, (by.get(d) ?? new Set()).add(Math.floor(t / HOUR))); };
  for (const t of store ? await store.times("books", coin).catch(() => []) : []) add(t);
  if (atHome()) { const r = await fetch(`/feeds/option-books/${coin}.json`).then(async (x) => (x.ok ? (await x.json()) as { times: number[] } : null)).catch(() => null); for (const t of r?.times ?? []) add(t); }
  return [...by].map(([day, set]) => ({ day, hours: set.size })).sort((a, b) => (a.day < b.day ? 1 : -1));
}
/** The levels of a book, as they would have been written down. */
export function markOf(b: Book): Mark {
  const l = levelsOf(b.options, b.price, b.time);
  return { time: b.time, price: b.price, total: l.total, flip: l.flip, call: l.calls[0] ?? null, put: l.puts[0] ?? null, vol: null, score: null, hedging: null };
}
/** The book that counts at a moment: the newest one not after it, up to three hours old; else the next one within an hour. */
export function bookAt(list: readonly Book[], time: number): Book | null {
  let best: Book | null = null;
  for (const b of list) { if (b.time <= time) { if (time - b.time <= 3 * HOUR) best = b; } else return best ?? (b.time - time <= HOUR ? b : null); }
  return best;
}
/**
 * The options of a moment that nobody wrote down: those of the next record, or of now. What ended in between is missing there
 * (expiries are at 08:00 UTC); then the last record before the moment counts, up to a day old (F-108).
 */
export function openNear(list: readonly Book[], time: number, now: { time: number; options: readonly Open[] }): readonly Open[] {
  const next = list.find((b) => b.time > time), day = (t: number) => Math.floor((t - 8 * HOUR) / DAY);
  const before = day(next?.time ?? now.time) > day(time) ? list.filter((b) => b.time <= time && time - b.time <= DAY).pop() : undefined;
  return (before ?? next)?.options ?? now.options;
}
