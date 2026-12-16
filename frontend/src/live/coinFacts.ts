/**
 * How many coins exist (D-125): circulating, total and maximum supply from CoinLore's free public data. An exchange
 * knows its contracts, not the coin, so this needs a second source.
 *
 * Several coins share one ticker. A coin is accepted only if its price there agrees with the exchange's price:
 * a wrong match would show a wrong market value that looks right.
 */
const API = "https://api.coinlore.net/api/v2";
/** Prices of the two sources may differ by this share; they are fetched a minute or two apart. */
export const PRICE_GAP = 0.03;

export interface Supply {
  /** The name CoinLore lists the coin under. */
  name: string;
  circulating: number | null;
  total: number | null;
  /** null: no fixed maximum, or none known */
  max: number | null;
  /** When CoinLore last updated, in seconds. */
  time: number | null;
}

/** Contracts named differently from their coin. */
const ALIAS: Record<string, string> = { LUNA2: "LUNA", BEAMX: "BEAM", DODOX: "DODO", RONIN: "RON", RAYSOL: "RAY" };

/** "1000PEPE" is a contract on 1000 coins; "1INCH" is a coin's name. */
export function coinOf(base: string): { ticker: string; per: number } {
  const m = /^(1000000|1000|1M)(?=[A-Z])(.+)$/.exec(base.toUpperCase());
  const ticker = m ? m[2]! : base.toUpperCase();
  return { ticker: ALIAS[ticker] ?? ticker, per: m ? (m[1] === "1000" ? 1000 : 1_000_000) : 1 };
}

interface Found { id: string; symbol: string }
interface Wire { id: string; name: string; price_usd: string | null; circulating_supply: string | null; total_supply: string | null; max_supply: string | null }
const count = (v: string | null): number | null => { const n = Number(v); return v && Number.isFinite(n) && n > 0 ? n : null; };

/** The coin whose price agrees best with `price` (dollars per coin), if any does. */
export function pickCoin(list: readonly Wire[], price: number): Wire | null {
  const gap = (w: Wire) => Math.abs(Number(w.price_usd) / price - 1);
  const near = list.filter((w) => Number(w.price_usd) > 0 && gap(w) <= PRICE_GAP).sort((a, b) => gap(a) - gap(b));
  // Between two that agree, the one with a known supply is the real listing.
  return near.find((w) => count(w.circulating_supply)) ?? near[0] ?? null;
}

async function get<T>(path: string): Promise<{ data: T; meta?: { synced_at?: string } }> {
  let r: Response;
  try { r = await fetch(`${API}${path}`); } catch { throw new Error("CoinLore could not be reached."); }
  if (r.status === 429) throw new Error("CoinLore asks for a pause. It is tried again later.");
  if (!r.ok) throw new Error(`CoinLore answered with an error (${r.status}).`);
  return await r.json() as { data: T; meta?: { synced_at?: string } };
}

const ids = new Map<string, string[]>();

/** Supply of the coin behind a contract; null if no listed coin has this ticker and this price. */
export async function supplyOf(base: string, contractPrice: number): Promise<Supply | null> {
  const { ticker, per } = coinOf(base);
  let known = ids.get(ticker);
  if (!known) {
    const found = (await get<Found[]>(`/search/?q=${encodeURIComponent(ticker)}`)).data ?? [];
    known = found.filter((f) => f.symbol.toUpperCase() === ticker).slice(0, 10).map((f) => f.id);
    ids.set(ticker, known);
  }
  if (!known.length) return null;
  const got = await get<Wire[]>(`/ticker/?id=${known.join(",")}`), w = pickCoin(got.data ?? [], contractPrice / per);
  if (!w) return null;
  const time = Date.parse(got.meta?.synced_at ?? "");
  const circulating = count(w.circulating_supply), max = count(w.max_supply);
  return { name: w.name, circulating, total: count(w.total_supply), max: max !== null && circulating !== null && max < circulating * 0.999 ? null : max, time: Number.isFinite(time) ? time / 1000 : null };
}
