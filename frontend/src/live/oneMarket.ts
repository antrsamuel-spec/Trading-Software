/**
 * Facts about one market for the terminal's pages (D-123): best bid and ask as they change, open interest,
 * funding payments and the share of long accounts. Straight from the exchange's public data, nothing is stored.
 */
import { STREAM_HOST } from "./feed";

const API = "https://fapi.binance.com";

async function get<T>(path: string): Promise<T> {
  let r: Response;
  try { r = await fetch(`${API}${path}`); } catch { throw new Error("Binance could not be reached. Check the connection."); }
  if (r.status === 429 || r.status === 418) throw new Error("Binance asks for a pause (too many requests). It is tried again later.");
  if (!r.ok) throw new Error(`Binance answered with an error (${r.status}).`);
  return await r.json() as T;
}

export interface Quote { bid: number; bidSize: number; ask: number; askSize: number; time: number }
/** Best bid and ask, about 200 changes a second in a busy market; the caller draws as often as it likes. */
export function bookTicker(binance: string, onQuote: (q: Quote | null) => void): () => void {
  let ws: WebSocket | null = null, timer: number | null = null, retries = 0, done = false;
  const open = () => {
    timer = null;
    ws = new WebSocket(`${STREAM_HOST}/public/stream?streams=${binance.toLowerCase()}@bookTicker`);
    ws.onmessage = (m) => {
      const d = (JSON.parse(String(m.data)) as { data?: Record<string, string | number> }).data;
      const bid = Number(d?.b), ask = Number(d?.a);
      if (!(bid > 0) || !(ask > 0)) return;
      retries = 0;
      onQuote({ bid, ask, bidSize: Number(d!.B), askSize: Number(d!.A), time: Number(d!.E) });
    };
    ws.onclose = () => {
      onQuote(null);   // an old quote must not look current
      if (!done) timer = window.setTimeout(open, Math.min(30_000, 1000 * 2 ** retries++));
    };
  };
  open();
  return () => {
    done = true;
    if (timer !== null) window.clearTimeout(timer);
    if (ws) { ws.onmessage = null; ws.onclose = null; ws.close(); }
  };
}

export const openInterest = async (binance: string): Promise<number> =>
  Number((await get<{ openInterest: string }>(`/fapi/v1/openInterest?symbol=${binance}`)).openInterest);

export interface Payment { time: number; rate: number; mark: number | null }
/** Finished funding payments, oldest first. */
export async function fundingHistory(binance: string, limit = 300): Promise<Payment[]> {
  const rows = await get<{ fundingTime: number; fundingRate: string; markPrice?: string }[]>(`/fapi/v1/fundingRate?symbol=${binance}&limit=${limit}`);
  return rows.map((r) => ({ time: Math.round(r.fundingTime / 1000), rate: Number(r.fundingRate), mark: Number(r.markPrice) || null }))
    .filter((r) => Number.isFinite(r.rate)).sort((a, b) => a.time - b.time);
}

/** Average payment, payments per year at the usual distance, and both multiplied (simple, not compounded). */
export function yearly(payments: readonly Payment[]): { average: number; perYear: number; yearly: number } | null {
  if (payments.length < 3) return null;
  const gaps = payments.slice(1).map((p, i) => p.time - payments[i]!.time).sort((a, b) => a - b);
  const gap = gaps[Math.floor(gaps.length / 2)]!;
  if (!(gap > 0)) return null;
  const average = payments.reduce((a, p) => a + p.rate, 0) / payments.length, perYear = 365 * 86_400 / gap;
  return { average, perYear, yearly: average * perYear };
}

export const OI_PERIODS = ["5m", "15m", "30m", "1h", "2h", "4h", "6h", "12h", "1d"];
export interface OiPoint { time: number; contracts: number; usd: number }
export async function openInterestHistory(binance: string, period: string): Promise<OiPoint[]> {
  const rows = await get<{ sumOpenInterest: string; sumOpenInterestValue: string; timestamp: number }[]>(`/futures/data/openInterestHist?symbol=${binance}&period=${period}&limit=500`);
  return rows.map((r) => ({ time: Math.round(r.timestamp / 1000), contracts: Number(r.sumOpenInterest), usd: Number(r.sumOpenInterestValue) })).sort((a, b) => a.time - b.time);
}
/** Share of accounts that are long (accounts, not money). */
export async function longShare(binance: string, period: string): Promise<{ time: number; long: number }[]> {
  const rows = await get<{ longAccount: string; timestamp: number }[]>(`/futures/data/globalLongShortAccountRatio?symbol=${binance}&period=${period}&limit=500`);
  return rows.map((r) => ({ time: Math.round(r.timestamp / 1000), long: Number(r.longAccount) })).sort((a, b) => a.time - b.time);
}
