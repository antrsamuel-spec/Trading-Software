/**
 * Facts about one market for the terminal's pages (D-123): best bid and ask as they change, open interest,
 * funding payments and the share of long accounts. Straight from the exchange's public data, nothing is stored.
 */
import type { Candle } from "../terminal/compare";
import { INTERVAL_S } from "./candleFeed";
import { STREAM_HOST } from "./feed";
import { factorAt, oneScale, type Kline } from "./splits";

const API = "https://fapi.binance.com";

export async function get<T>(path: string): Promise<T> {
  let r: Response;
  try { r = await fetch(`${API}${path}`); } catch { throw new Error("Binance could not be reached. Check the connection."); }
  if (r.status === 429 || r.status === 418) throw new Error("Binance asks for a pause (too many requests). It is tried again later.");
  if (!r.ok) throw new Error(`Binance answered with an error (${r.status}).`);
  return await r.json() as T;
}

export interface Quote { bid: number; bidSize: number; ask: number; askSize: number; time: number }
/** Best bid and ask, about 200 changes a second in a busy market; the caller draws as often as it likes. */
export function bookTicker(binance: string, onQuote: (q: Quote | null) => void): () => void {
  let ws: WebSocket | null = null, timer: number | null = null, retries = 0, done = false, heard = false;
  const open = () => {
    timer = null; heard = false;
    // A quiet market sends nothing until its quote changes: the present one is asked for once (F-114).
    get<{ bidPrice: string; bidQty: string; askPrice: string; askQty: string; time: number }>(`/fapi/v1/ticker/bookTicker?symbol=${binance}`)
      .then((q) => { if (!heard && !done && Number(q.bidPrice) > 0) onQuote({ bid: Number(q.bidPrice), ask: Number(q.askPrice), bidSize: Number(q.bidQty), askSize: Number(q.askQty), time: q.time }); }).catch(() => { /* the stream will bring it */ });
    ws = new WebSocket(`${STREAM_HOST}/public/stream?streams=${binance.toLowerCase()}@bookTicker`);
    ws.onmessage = (m) => {
      const d = (JSON.parse(String(m.data)) as { data?: Record<string, string | number> }).data;
      const bid = Number(d?.b), ask = Number(d?.a);
      if (!(bid > 0) || !(ask > 0)) return;
      retries = 0; heard = true;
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

/** Candles as Binance sends them, but with prices and sizes before a share split converted (D-146). Times in ms. */
export async function klines(binance: string, interval: string, limit: number, from?: number, to?: number): Promise<Kline[]> {
  const ask = (step: string, count: number, a?: number, b?: number) => get<Kline[]>(`/fapi/v1/klines?symbol=${binance}&interval=${step}&limit=${count}${a === undefined ? "" : `&startTime=${a}`}${b === undefined ? "" : `&endTime=${b}`}`);
  return oneScale(binance, (INTERVAL_S[interval] ?? 60) * 1000, await ask(interval, limit, from, to), (step, a, count) => ask(step, count, a));
}
/** Candles, oldest first; the last one is still forming. With `from` (ms): the first ones from that time on. */
export async function candles(binance: string, interval: string, limit: number, from?: number): Promise<Candle[]> {
  return (await klines(binance, interval, limit, from)).map((r) => ({ time: Number(r[0]) / 1000, open: Number(r[1]), high: Number(r[2]), low: Number(r[3]), close: Number(r[4]), volume: Number(r[7]) }));
}

export interface Member { exchange: string; market: string; price: number; weight: number }
/** The spot markets whose prices make up the index price, largest weight first. */
export async function indexMembers(binance: string): Promise<Member[]> {
  const r = await get<{ constituents?: { exchange: string; symbol: string; price: string; weight: string }[] }>(`/fapi/v1/constituents?symbol=${binance}`);
  return (r.constituents ?? []).map((c) => ({ exchange: c.exchange, market: c.symbol, price: Number(c.price), weight: Number(c.weight) })).sort((a, b) => b.weight - a.weight);
}

/** How far the contract's price was above or below the index price, at the end of each hour, in percent. */
export async function premiumHistory(binance: string): Promise<{ time: number; value: number }[]> {
  const rows = await get<(string | number)[][]>(`/fapi/v1/premiumIndexKlines?symbol=${binance}&interval=1h&limit=500`);
  return rows.map((r) => ({ time: Number(r[0]) / 1000, value: Number(r[4]) * 100 })).filter((p) => Number.isFinite(p.value));
}

let limits: Promise<Map<string, { cap: number; floor: number }>> | null = null;
/** The largest payment the exchange allows; null where it publishes none. One list for all markets, asked for once. */
export async function fundingLimit(binance: string): Promise<{ cap: number; floor: number } | null> {
  limits ??= get<{ symbol: string; adjustedFundingRateCap: string; adjustedFundingRateFloor: string }[]>("/fapi/v1/fundingInfo")
    .then((rows) => new Map(rows.map((r) => [r.symbol, { cap: Number(r.adjustedFundingRateCap), floor: Number(r.adjustedFundingRateFloor) }])));
  try { return (await limits).get(binance) ?? null; } catch (e) { limits = null; throw e; }
}

export interface Payment { time: number; rate: number; mark: number | null; /** A dividend of the share, not funding (D-146). */ dividend: boolean }
interface WirePayment { fundingTime: number; fundingRate: string; markPrice?: string; rateType?: string }
export const payment = (r: WirePayment): Payment => ({ time: Math.floor(r.fundingTime / 60_000) * 60, rate: Number(r.fundingRate), mark: Number(r.markPrice) || null, dividend: r.rateType === "Special" });
/** Finished payments, oldest first: funding, and the dividends of shares. */
export async function fundingHistory(binance: string, limit = 300): Promise<Payment[]> {
  const rows = await get<WirePayment[]>(`/fapi/v1/fundingRate?symbol=${binance}&limit=${limit}`);
  return rows.map(payment).filter((r) => Number.isFinite(r.rate)).sort((a, b) => a.time - b.time);
}

const PAGE = 1000, dividendsOf = new Map<string, { day: number; value: Promise<Payment[]> }>();
/** Every dividend since a contract began (ms), oldest first. Asked for once a day: one request holds almost a year. */
export function dividends(binance: string, since: number): Promise<Payment[]> {
  const day = Math.floor(Date.now() / 86_400_000), have = dividendsOf.get(binance);
  if (have?.day === day) return have.value;
  const load = async (): Promise<Payment[]> => {
    const out: Payment[] = [];
    for (let from = since, page = 0; page < 6; page++) {
      const rows = await get<WirePayment[]>(`/fapi/v1/fundingRate?symbol=${binance}&limit=${PAGE}&startTime=${from}`);
      out.push(...rows.map(payment).filter((p) => p.dividend));
      if (rows.length < PAGE) break;
      from = rows.at(-1)!.fundingTime + 1;
    }
    return out;
  };
  const value = load();
  dividendsOf.set(binance, { day, value });
  value.catch(() => dividendsOf.delete(binance));
  return value;
}
/** Where the dividends of a contract start to be looked for: its first day, a year ago at most. */
export const dividendsFrom = (listed: string | null | undefined): number => Math.max(Math.floor(Date.now() / 86_400_000 - 365) * 86_400_000, listed ? Date.parse(listed) : 0);
/** Dollars a share: what one contract received if it was held long. */
export const perShare = (p: Payment): number | null => (p.mark === null ? null : -p.rate * p.mark);

/** Average payment, payments per year at the usual distance, and both multiplied (simple, not compounded). Without dividends. */
export function yearly(all: readonly Payment[]): { average: number; perYear: number; yearly: number } | null {
  const payments = all.filter((p) => !p.dividend);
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
  return rows.map((r) => ({ time: Math.round(r.timestamp / 1000), contracts: Number(r.sumOpenInterest) / factorAt(binance, r.timestamp), usd: Number(r.sumOpenInterestValue) })).sort((a, b) => a.time - b.time);
}
/** Share of accounts that are long (accounts, not money). */
export async function longShare(binance: string, period: string): Promise<{ time: number; long: number }[]> {
  return shares("globalLongShortAccountRatio", binance, period);
}
/** Share of the open positions of the largest fifth of accounts that is long (money, not accounts). */
export const topLongShare = (binance: string, period: string) => shares("topLongShortPositionRatio", binance, period);
async function shares(list: string, binance: string, period: string): Promise<{ time: number; long: number }[]> {
  const rows = await get<{ longAccount: string; timestamp: number }[]>(`/futures/data/${list}?symbol=${binance}&period=${period}&limit=500`);
  return rows.map((r) => ({ time: Math.round(r.timestamp / 1000), long: Number(r.longAccount) })).sort((a, b) => a.time - b.time);
}
/** Share of the traded volume in which the buyer was in a hurry (took the ask). */
export async function takerBuyShare(binance: string, period: string): Promise<{ time: number; value: number }[]> {
  const rows = await get<{ buyVol: string; sellVol: string; timestamp: number }[]>(`/futures/data/takerlongshortRatio?symbol=${binance}&period=${period}&limit=500`);
  return rows.map((r) => { const b = Number(r.buyVol), s = Number(r.sellVol); return { time: Math.round(r.timestamp / 1000), value: b + s > 0 ? (b / (b + s)) * 100 : NaN }; })
    .filter((p) => Number.isFinite(p.value)).sort((a, b) => a.time - b.time);
}
