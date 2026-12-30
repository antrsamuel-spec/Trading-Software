/** Binance's USD-M perpetual futures, as the first provider (D-196): its addresses and its message formats. */
import type { DepthSnapshot } from "../live/orderBook";
import type { Ask, FundingPayment, Kline, MarketProvider, StreamEvent, Ticker24h, Trade } from "./types";

export const BINANCE_STREAM = "wss://fstream.binance.com";
const API = "https://fapi.binance.com/fapi/v1", DATA = "https://fapi.binance.com/futures/data", SPOT = "https://data-api.binance.vision/api/v3";

const low = (s: string) => s.toLowerCase(), up = (s: string) => s.toUpperCase();
/** Sent once a second for every market, whether anybody trades or not: it tells a quiet market from a dead connection (F-114). */
export const heartbeat = (s: string) => `${low(s)}@markPrice@1s`;
/** The `/public` path has no mark price: the top of Bitcoin's book, twice a second, does the same there. */
const BOOK_HEARTBEAT = "btcusdt@depth5@500ms";
const path = (where: "market" | "public", streams: readonly string[]) => `${BINANCE_STREAM}/${where}/stream?streams=${streams.join("/")}`;

type Wire = Record<string, unknown> & { e?: string; s?: string; E?: number };
const num = (v: unknown): number | null => {
  const n = Number(v);
  return v !== undefined && v !== null && v !== "" && Number.isFinite(n) ? n : null;
};

function one(d: Wire, stream: string): StreamEvent {
  const at = Number(d.E), symbol = d.s ?? "", beat: StreamEvent = { kind: "beat", at, symbol };
  if (stream.endsWith(BOOK_HEARTBEAT)) return beat;
  if (d.e === "kline") {
    const k = d.k as { t: number; o: string; h: string; l: string; c: string; v: string; x: boolean } | undefined;
    return k ? { kind: "candle", at, symbol, openMs: k.t, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v, closed: k.x } : beat;
  }
  if (d.e === "aggTrade" || (d.e === undefined && d.a !== undefined && d.p !== undefined && d.T !== undefined)) return { kind: "trade", at, symbol, id: Number(d.a), time: Number(d.T), price: Number(d.p), qty: Number(d.q), sell: d.m === true };
  if (d.e === "markPriceUpdate") return { kind: "mark", at, symbol, price: num(d.p), index: num(d.i), funding: num(d.r), nextFunding: num(d.T) };
  if (d.e === "24hrTicker" || d.e === "24hrMiniTicker") {
    const price = Number(d.c);
    return { kind: "day", at, symbol, price, open: num(d.o), percent: num(d.P), high: num(d.h), low: num(d.l), volume: num(d.q), trades: num(d.n) };
  }
  if (d.e === "forceOrder") {
    const o = d.o as { T?: number; q?: string; ap?: string; S?: string; s?: string } | undefined, usd = Number(o?.q) * Number(o?.ap), time = Number(o?.T);
    return o && usd > 0 && time > 0 ? { kind: "liquidation", at, symbol: o.s ?? symbol, time, usd, long: o.S === "SELL" } : beat;
  }
  // The order book and the best prices are told apart by their shape.
  if (Array.isArray(d.b) && d.U !== undefined) return { kind: "depth", at, symbol, depth: d as never };
  if (typeof d.b === "string" && d.B !== undefined) return { kind: "quote", at, symbol, bid: Number(d.b), ask: Number(d.a), bidSize: Number(d.B), askSize: Number(d.A) };
  return beat;
}

function read(message: unknown): StreamEvent[] {
  const outer = (typeof message === "string" ? JSON.parse(message) : message) as { stream?: string; data?: unknown } | null;
  const data = outer?.data ?? outer;
  if (!data || typeof data !== "object") return [];
  return (Array.isArray(data) ? data : [data]).map((d) => one(d as Wire, outer?.stream ?? ""));
}

interface WirePayment { fundingTime: number; fundingRate: string; markPrice?: string; rateType?: string }
export const readPayment = (r: WirePayment): FundingPayment => ({ time: r.fundingTime, rate: Number(r.fundingRate), mark: Number(r.markPrice) || null, dividend: r.rateType === "Special" });
interface WireTrade { a: number; T: number; p: string; q: string; m: boolean }

export function parseTickers(rows: unknown): Map<string, Ticker24h> {
  const out = new Map<string, Ticker24h>();
  if (!Array.isArray(rows)) return out;
  for (const r of rows as { symbol?: string; lastPrice?: string; priceChangePercent?: string; quoteVolume?: string }[]) {
    const price = Number(r.lastPrice), change = Number(r.priceChangePercent), volume = Number(r.quoteVolume);
    if (r.symbol && price > 0 && Number.isFinite(change)) out.set(r.symbol, { price, change: change / 100, volume: Number.isFinite(volume) ? volume : 0 });
  }
  return out;
}

async function shares(ask: Ask, list: string, symbol: string, period: string): Promise<{ time: number; long: number }[]> {
  const rows = await ask(`${DATA}/${list}?symbol=${up(symbol)}&period=${period}&limit=500`) as { longAccount: string; timestamp: number }[];
  return rows.map((r) => ({ time: r.timestamp, long: Number(r.longAccount) }));
}

export const binance: MarketProvider = {
  id: "binance",
  name: "Binance",
  stream: {
    candles: (s, i) => path("market", [`${low(s)}@kline_${i}`, `${low(s)}@aggTrade`, heartbeat(s)]),
    book: (s) => path("public", [`${low(s)}@depth@100ms`, BOOK_HEARTBEAT]),
    trades: (s) => path("market", [`${low(s)}@aggTrade`, heartbeat(s)]),
    quote: (s) => path("public", [`${low(s)}@bookTicker`]),
    derivatives: (s) => path("market", [heartbeat(s), `${low(s)}@forceOrder`]),
    prices: (list) => path("market", list.flatMap((s) => [`${low(s)}@miniTicker`, `${low(s)}@aggTrade`]).concat(list.slice(0, 1).map(heartbeat))),
    summaries: (list) => path("market", list.map((s) => `${low(s)}@miniTicker`)),
    marks: (list) => path("market", list.flatMap((s) => [heartbeat(s), `${low(s)}@miniTicker`])),
    all: () => path("market", ["!ticker@arr", "!markPrice@arr"]),
    read,
  },
  rest: {
    candles: (s, i, o = {}) => `${API}/klines?symbol=${up(s)}&interval=${i}${o.from === undefined ? "" : `&startTime=${o.from}`}${o.to === undefined ? "" : `&endTime=${o.to}`}${o.limit === undefined ? "" : `&limit=${o.limit}`}`,
    readCandles: (a) => a as Kline[],
    quote: (s) => `${API}/ticker/bookTicker?symbol=${up(s)}`,
    readQuote: (a) => { const q = a as { bidPrice: string; bidQty: string; askPrice: string; askQty: string; time: number }; return { bid: Number(q.bidPrice), ask: Number(q.askPrice), bidSize: Number(q.bidQty), askSize: Number(q.askQty), time: q.time }; },
    bookSnapshot: (s) => `${API}/depth?symbol=${up(s)}&limit=1000`,
    readBookSnapshot: (a) => a as DepthSnapshot,
    recentTrades: (s) => `${API}/aggTrades?symbol=${up(s)}&limit=1000`,
    readTrades: (a) => (a as WireTrade[]).map((t): Trade => ({ id: t.a, time: t.T, price: Number(t.p), qty: Number(t.q), sell: t.m })),
    tickers: () => `${API}/ticker/24hr`,
    readTickers: parseTickers,
    marks: () => `${API}/premiumIndex`,
    markets: () => `${API}/exchangeInfo`,
    openInterest: (s) => `${API}/openInterest?symbol=${up(s)}`,
    readOpenInterest: (a) => { const r = a as { time: number; openInterest: string }; return { time: r.time, value: Number(r.openInterest) }; },
    openInterestDay: (s) => `${DATA}/openInterestHist?symbol=${up(s)}&period=5m&limit=288`,
    readOpenInterestDay: (a) => (a as { timestamp: number; sumOpenInterest: string }[]).map((r) => ({ time: r.timestamp, value: Number(r.sumOpenInterest) })),
    spotCandles: (m, i, limit) => `${SPOT}/klines?symbol=${up(m)}&interval=${i}&limit=${limit}`,
    spotMarkets: () => `${SPOT}/ticker/price`,
    readSpotMarkets: (a) => (a as { symbol: string }[]).map((m) => m.symbol),
  },
  facts: {
    async indexMembers(ask, s) {
      const r = await ask(`${API}/constituents?symbol=${up(s)}`) as { constituents?: { exchange: string; symbol: string; price: string; weight: string }[] };
      return (r.constituents ?? []).map((c) => ({ exchange: c.exchange, market: c.symbol, price: Number(c.price), weight: Number(c.weight) }));
    },
    async premiumHistory(ask, s) {
      const rows = await ask(`${API}/premiumIndexKlines?symbol=${up(s)}&interval=1h&limit=500`) as (string | number)[][];
      return rows.map((r) => ({ time: Number(r[0]) / 1000, value: Number(r[4]) * 100 }));
    },
    async fundingLimits(ask) {
      const rows = await ask(`${API}/fundingInfo`) as { symbol: string; adjustedFundingRateCap: string; adjustedFundingRateFloor: string }[];
      return new Map(rows.map((r) => [r.symbol, { cap: Number(r.adjustedFundingRateCap), floor: Number(r.adjustedFundingRateFloor) }]));
    },
    async fundingPayments(ask, s, o) {
      const rows = await ask(`${API}/fundingRate?symbol=${up(s)}&limit=${o.limit}${o.from === undefined ? "" : `&startTime=${o.from}`}${o.to === undefined ? "" : `&endTime=${o.to}`}`) as WirePayment[];
      return rows.map(readPayment);
    },
    async openInterestHistory(ask, s, period, o) {
      const rows = await ask(`${DATA}/openInterestHist?symbol=${up(s)}&period=${period}&limit=500${o ? `&startTime=${o.from}&endTime=${o.to}` : ""}`) as { sumOpenInterest: string; sumOpenInterestValue: string; timestamp: number }[];
      return rows.map((r) => ({ time: r.timestamp, contracts: Number(r.sumOpenInterest), usd: Number(r.sumOpenInterestValue) }));
    },
    accountsLong: (ask, s, period) => shares(ask, "globalLongShortAccountRatio", s, period),
    topPositionsLong: (ask, s, period) => shares(ask, "topLongShortPositionRatio", s, period),
    async takerVolume(ask, s, period) {
      const rows = await ask(`${DATA}/takerlongshortRatio?symbol=${up(s)}&period=${period}&limit=500`) as { buyVol: string; sellVol: string; timestamp: number }[];
      return rows.map((r) => ({ time: r.timestamp, buy: Number(r.buyVol), sell: Number(r.sellVol) }));
    },
  },
};
