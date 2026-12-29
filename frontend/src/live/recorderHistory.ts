/** The recorder's saved order book, read into the heatmap's columns (OBRIUM item 4). The recorder is the user's own (D-169). */
import { HALF_ROWS, type Column, type HeatStore } from "./heatStore";

export type Row = [number, ...unknown[]];
/** A row stands for the time until the next one, but no longer than this: beyond it the book is unknown. */
const LONGEST_MS = 30_000, USUAL_MS = 10_000, MOST_PAGES = 20;

/** The address of a recorder, without path; null for anything that is not a web address. */
export function recorderUrl(typed: string): string | null {
  try {
    const u = new URL(typed.trim());
    return u.protocol === "http:" || u.protocol === "https:" ? u.origin : null;
  } catch {
    return null;
  }
}

export async function fetchRows(base: string, token: string, kind: "book" | "trades" | "liquidations", symbol: string, from: number, to: number, ask: typeof fetch = globalThis.fetch.bind(globalThis)): Promise<Row[]> {
  const rows: Row[] = [];
  let next = from;
  for (let page = 0; page < MOST_PAGES; page++) {
    const r = await ask(`${base.replace(/\/$/, "")}/history?kind=${kind}&symbol=${encodeURIComponent(symbol)}&from=${next}&to=${to}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(r.status === 401 ? "The recorder did not accept the token." : `The recorder answered ${r.status}.`);
    const body = await r.json() as { rows?: Row[]; more?: boolean };
    const got = Array.isArray(body.rows) ? body.rows : [];
    rows.push(...got);
    if (!body.more || !got.length) break;
    next = Number(got[got.length - 1]![0]) + 1;
  }
  return rows;
}

type Level = [number, number];
const levels = (x: unknown): Level[] | null => (Array.isArray(x) && x.every((l) => Array.isArray(l) && l.length === 2 && l.every((v) => typeof v === "number" && Number.isFinite(v))) ? x as Level[] : null);

/** Book rows [time, step, bids, asks] as columns with price rows of `rowSize`. */
export function columnsFrom(rows: readonly unknown[], rowSize: number): Column[] {
  const good: { t: number; step: number; bids: Level[]; asks: Level[] }[] = [];
  for (const r of rows) {
    if (!Array.isArray(r)) continue;
    const [t, step] = r as number[], bids = levels(r[2]), asks = levels(r[3]);
    if (typeof t === "number" && typeof step === "number" && step > 0 && bids?.length && asks?.length) good.push({ t, step, bids, asks });
  }
  return good.map(({ t, step, bids, asks }, i) => {
    const bid = Math.max(...bids.map((l) => l[0])), ask = Math.min(...asks.map((l) => l[0]));
    // A bid row covers its price and a step above; so does an ask row below its price.
    const spans = [...bids.map(([p, q]) => [p, q] as Level), ...asks.map(([p, q]) => [p, q] as Level)];
    const coverLo = Math.min(...spans.map((l) => l[0])), coverHi = Math.max(...spans.map((l) => l[0])) + step;
    // As many rows around the middle as the live columns keep: orders far off the price are left out.
    const per = Math.max(1, Math.round(step / rowSize)), middle = Math.floor((bid + ask) / 2 / rowSize + 1e-9);
    const lo = Math.max(Math.floor(coverLo / rowSize + 1e-9), middle - HALF_ROWS);
    const qty = new Float32Array(Math.max(0, Math.min(Math.floor(coverHi / rowSize + 1e-9) + per - 1, middle + HALF_ROWS) - lo + 1));
    for (const [price, q] of spans) {
      const first = Math.floor(price / rowSize + 1e-9) - lo;
      for (let k = Math.max(0, -first); k < per && first + k < qty.length; k++) qty[first + k]! += q / per;
    }
    const until = good[i + 1]?.t ?? t + USUAL_MS;
    return { t, dt: until - t > LONGEST_MS ? USUAL_MS : until - t, lo, qty, bid, ask, coverLo: Math.max(coverLo, lo * rowSize), coverHi: Math.min(coverHi, (lo + qty.length) * rowSize), buy: 0, sell: 0, buyPx: 0, sellPx: 0 };
  });
}

/** Puts recorded columns before the ones already there; returns how many. */
export function addHistory(store: HeatStore, columns: readonly Column[]): number {
  const first = store.columns[0]?.t ?? Infinity;
  const older = columns.filter((c) => c.t < first).map((c) => ({ ...c, dt: Math.min(c.dt, first - c.t) }));
  store.columns.splice(0, 0, ...older);
  if (older.length) store.recorded = true;
  return older.length;
}
