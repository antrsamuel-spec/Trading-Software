/**
 * Facts about one market for the terminal's pages (D-123): best bid and ask as they change, open interest,
 * funding payments and the share of long accounts. Straight from the exchange's public data, nothing is stored.
 */
import { secondsOf } from "../chart/intervals";
import { market } from "../providers";
import type { FundingPayment, Member, Quote } from "../providers/types";
import type { Candle } from "../terminal/compare";
import { budget, meteredFetch } from "./budget";
import { factorAt, oneScale, type Kline } from "./splits";

export type { Member, Quote };

export async function get(url: string): Promise<unknown> {
  let r: Response;
  try { r = await meteredFetch(url); } catch { budget.check(); throw new Error(`${market().name} could not be reached. Check the connection.`); }
  if (!r.ok) throw new Error(`${market().name} answered with an error (${r.status}).`);
  return await r.json() as unknown;
}

/** Best bid and ask, about 200 changes a second in a busy market; the caller draws as often as it likes. */
export function bookTicker(binance: string, onQuote: (q: Quote | null) => void): () => void {
  let ws: WebSocket | null = null, timer: number | null = null, retries = 0, done = false, heard = false;
  const open = () => {
    timer = null; heard = false;
    // A quiet market sends nothing until its quote changes: the present one is asked for once (F-114).
    get(market().rest.quote(binance))
      .then((a) => { const q = market().rest.readQuote(a); if (!heard && !done && q.bid > 0) onQuote(q); }).catch(() => { /* the stream will bring it */ });
    ws = new WebSocket(market().stream.quote(binance));
    ws.onmessage = (m) => {
      for (const e of market().stream.read(String(m.data))) {
        if (e.kind !== "quote" || !(e.bid > 0) || !(e.ask > 0)) continue;
        retries = 0; heard = true;
        onQuote({ bid: e.bid, ask: e.ask, bidSize: e.bidSize, askSize: e.askSize, time: e.at });
      }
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
  market().rest.readOpenInterest(await get(market().rest.openInterest(binance))).value;

/** Candles as Binance sends them, but with prices and sizes before a share split converted (D-146). Times in ms. */
export async function klines(binance: string, interval: string, limit: number, from?: number, to?: number): Promise<Kline[]> {
  const ask = async (step: string, count: number, a?: number, b?: number) => market().rest.readCandles(await get(market().rest.candles(binance, step,
    { limit: count, ...(a === undefined ? {} : { from: a }), ...(b === undefined ? {} : { to: b }) })));
  return oneScale(binance, (secondsOf(interval) ?? 60) * 1000, await ask(interval, limit, from, to), (step, a, count) => ask(step, count, a));
}
/** Candles, oldest first; the last one is still forming. With `from` (ms): the first ones from that time on. */
export async function candles(binance: string, interval: string, limit: number, from?: number): Promise<Candle[]> {
  return (await klines(binance, interval, limit, from)).map((r) => ({ time: Number(r[0]) / 1000, open: Number(r[1]), high: Number(r[2]), low: Number(r[3]), close: Number(r[4]), volume: Number(r[7]) }));
}

/** The spot markets whose prices make up the index price, largest weight first. */
export async function indexMembers(binance: string): Promise<Member[]> {
  return (await market().facts.indexMembers(get, binance)).sort((a, b) => b.weight - a.weight);
}

/** How far the contract's price was above or below the index price, at the end of each hour, in percent. */
export async function premiumHistory(binance: string): Promise<{ time: number; value: number }[]> {
  return (await market().facts.premiumHistory(get, binance)).filter((p) => Number.isFinite(p.value));
}

let limits: Promise<Map<string, { cap: number; floor: number }>> | null = null;
/** The largest payment the exchange allows; null where it publishes none. One list for all markets, asked for once. */
export async function fundingLimit(binance: string): Promise<{ cap: number; floor: number } | null> {
  limits ??= market().facts.fundingLimits(get);
  try { return (await limits).get(binance) ?? null; } catch (e) { limits = null; throw e; }
}

/** `dividend`: a dividend of the share, not funding (D-146). `time` in seconds. */
export type Payment = FundingPayment;
export const payment = (r: FundingPayment): Payment => ({ ...r, time: Math.floor(r.time / 60_000) * 60 });
/** Finished payments, oldest first: funding, and the dividends of shares. */
export async function fundingHistory(binance: string, limit = 300): Promise<Payment[]> {
  const rows = await market().facts.fundingPayments(get, binance, { limit });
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
      const rows = await market().facts.fundingPayments(get, binance, { limit: PAGE, from });
      out.push(...rows.map(payment).filter((p) => p.dividend));
      if (rows.length < PAGE) break;
      from = rows.at(-1)!.time + 1;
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
  const rows = await market().facts.openInterestHistory(get, binance, period);
  return rows.map((r) => ({ time: Math.round(r.time / 1000), contracts: r.contracts / factorAt(binance, r.time), usd: r.usd })).sort((a, b) => a.time - b.time);
}
const seconds = (rows: { time: number; long: number }[]) => rows.map((r) => ({ time: Math.round(r.time / 1000), long: r.long })).sort((a, b) => a.time - b.time);
/** Share of accounts that are long (accounts, not money). */
export async function longShare(binance: string, period: string): Promise<{ time: number; long: number }[]> {
  return seconds(await market().facts.accountsLong(get, binance, period));
}
/** Share of the open positions of the largest fifth of accounts that is long (money, not accounts). */
export const topLongShare = async (binance: string, period: string) => seconds(await market().facts.topPositionsLong(get, binance, period));
/** Share of the traded volume in which the buyer was in a hurry (took the ask). */
export async function takerBuyShare(binance: string, period: string): Promise<{ time: number; value: number }[]> {
  const rows = await market().facts.takerVolume(get, binance, period);
  return rows.map((r) => ({ time: Math.round(r.time / 1000), value: r.buy + r.sell > 0 ? (r.buy / (r.buy + r.sell)) * 100 : NaN }))
    .filter((p) => Number.isFinite(p.value)).sort((a, b) => a.time - b.time);
}
