/**
 * Whether the data on screen is current (OBRIUM item 2). Every live connection says here that it is expected, each time it
 * is heard from, and when it is closed on purpose. One indicator reads this; nothing here talks to a network.
 */
export type FeedKind = "prices" | "candles" | "trades" | "book" | "options" | "news";
/** Silence after which a feed of this kind counts as stopped. Headlines come rarely; prices every second. */
export const LIMIT_MS: Record<FeedKind, number> = { prices: 10_000, candles: 10_000, trades: 15_000, book: 10_000, options: 15_000, news: 180_000 };

interface Feed { kind: FeedKind; label: string; since: number; last: number | null; gaps: number; reconnect?: () => void }
const feeds = new Map<string, Feed>();
let offset: number | null = null;

export function expectFeed(id: string, kind: FeedKind, label: string, reconnect?: () => void, now = Date.now()): void {
  const had = feeds.get(id);
  feeds.set(id, { kind, label, reconnect, since: had?.since ?? now, last: had?.last ?? null, gaps: had?.gaps ?? 0 });
}
/** A message arrived. `exchangeTime`: the time the exchange stamped on it, where it has one. */
export function beat(id: string, now = Date.now(), exchangeTime?: number): void {
  const f = feeds.get(id);
  if (f) f.last = now;
  // Delay only makes the stamp look older: the least delayed message of late is the best measure.
  if (exchangeTime !== undefined && Number.isFinite(exchangeTime)) offset = offset === null ? exchangeTime - now : Math.max(exchangeTime - now, offset - 5);
}
export function gap(id: string): void { const f = feeds.get(id); if (f) f.gaps += 1; }
export function quit(id: string): void { feeds.delete(id); }
export function forgetAll(): void { feeds.clear(); offset = null; }
/** The network is back: every feed starts again, and fills in what it missed. */
export function reconnectAll(): void { for (const f of [...feeds.values()]) f.reconnect?.(); }

export interface FeedReading { id: string; label: string; age: number; heard: boolean; stale: boolean; gaps: number }
export interface Health {
  state: "idle" | "waiting" | "ok" | "stale" | "offline";
  /** The longest silence: of the stopped feeds if there are any, else of those that are heard from every second. */
  age: number;
  /** Exchange clock minus this computer's, ms; null before any stamped message. */
  clockOffset: number | null;
  rows: FeedReading[];
}

export function readHealth(now: number, online: boolean): Health {
  const rows = [...feeds].map(([id, f]): FeedReading => {
    const age = Math.max(0, now - (f.last ?? f.since));
    return { id, label: f.label, age, heard: f.last !== null, stale: age > LIMIT_MS[f.kind], gaps: f.gaps };
  });
  const stopped = rows.filter((r) => r.stale), often = rows.filter((r) => feeds.get(r.id)!.kind !== "news");
  const age = Math.max(0, ...(stopped.length ? stopped : often.length ? often : rows).map((r) => r.age));
  const state = !online ? "offline" : !rows.length ? "idle" : stopped.length ? "stale" : rows.every((r) => !r.heard) ? "waiting" : "ok";
  return { state, age, clockOffset: offset, rows };
}
