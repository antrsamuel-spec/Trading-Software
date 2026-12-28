/**
 * Prices and 24-hour change for every market at once (D-108), for the market search. One request to Binance's
 * 24-hour ticker list (all perpetuals), kept for 30 seconds; the search reloads it when it opens again.
 */
import { meteredFetch } from "./budget";
export const TICKERS_24H_URL = "https://fapi.binance.com/fapi/v1/ticker/24hr";
const KEEP_MS = 30_000;

export interface Ticker24h { price: number; change: number; volume: number }

interface Raw { symbol?: string; lastPrice?: string; priceChangePercent?: string; quoteVolume?: string }

export function parseTickers(rows: unknown): Map<string, Ticker24h> {
  const out = new Map<string, Ticker24h>();
  if (!Array.isArray(rows)) return out;
  for (const r of rows as Raw[]) {
    const price = Number(r.lastPrice), change = Number(r.priceChangePercent), volume = Number(r.quoteVolume);
    if (r.symbol && price > 0 && Number.isFinite(change)) out.set(r.symbol, { price, change: change / 100, volume: Number.isFinite(volume) ? volume : 0 });
  }
  return out;
}

let cache: { at: number; data: Map<string, Ticker24h> } | null = null;
let pending: Promise<Map<string, Ticker24h>> | null = null;

/** All tickers; a recent copy is reused, a failed request gives the last copy or an empty map. */
export function loadTickers(fetchFn: typeof fetch = meteredFetch, now = Date.now()): Promise<Map<string, Ticker24h>> {
  if (cache && now - cache.at < KEEP_MS) return Promise.resolve(cache.data);
  pending ??= fetchFn(TICKERS_24H_URL)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((rows) => { const data = parseTickers(rows); cache = { at: now, data }; return data; })
    .catch(() => cache?.data ?? new Map<string, Ticker24h>())
    .finally(() => { pending = null; });
  return pending;
}

export function resetTickerCache(): void { cache = null; pending = null; }
