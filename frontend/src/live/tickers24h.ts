/**
 * Prices and 24-hour change for every market at once (D-108), for the market search. One request to Binance's
 * 24-hour ticker list (all perpetuals), kept for 30 seconds; the search reloads it when it opens again.
 */
import { market } from "../providers";
import type { Ticker24h } from "../providers/types";
import { meteredFetch } from "./budget";
export type { Ticker24h };
export const TICKERS_24H_URL = market().rest.tickers();
const KEEP_MS = 30_000;

export const parseTickers = (rows: unknown): Map<string, Ticker24h> => market().rest.readTickers(rows);

let cache: { at: number; data: Map<string, Ticker24h> } | null = null;
let pending: Promise<Map<string, Ticker24h>> | null = null;

/** All tickers; a recent copy is reused, a failed request gives the last copy or an empty map. */
export function loadTickers(fetchFn: typeof fetch = meteredFetch, now = Date.now()): Promise<Map<string, Ticker24h>> {
  if (cache && now - cache.at < KEEP_MS) return Promise.resolve(cache.data);
  pending ??= fetchFn(market().rest.tickers())
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((rows) => { const data = parseTickers(rows); cache = { at: now, data }; return data; })
    .catch(() => cache?.data ?? new Map<string, Ticker24h>())
    .finally(() => { pending = null; });
  return pending;
}

export function resetTickerCache(): void { cache = null; pending = null; }
