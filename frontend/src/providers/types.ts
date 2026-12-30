/**
 * What the app asks of a market-data provider (D-196). Screens and feeds use only this; one adapter per provider
 * turns its addresses and messages into these shapes.
 */
import type { DepthSnapshot, DepthEvent } from "../live/orderBook";
import type { Kline } from "../live/splits";

export type { Kline };

/** One thing a live message said. `at` is the exchange's time of the message (ms); NaN when it has none. */
export type StreamEvent = { at: number; symbol: string } & (
  | { kind: "candle"; openMs: number; open: number; high: number; low: number; close: number; volume: number; closed: boolean }
  | { kind: "trade"; id: number; time: number; price: number; qty: number; sell: boolean }
  | { kind: "depth"; depth: DepthEvent }
  | { kind: "quote"; bid: number; ask: number; bidSize: number; askSize: number }
  /** Funding as a share (0.0001 = 0.01 %). */
  | { kind: "mark"; price: number | null; index: number | null; funding: number | null; nextFunding: number | null }
  /** The last 24 hours. `percent` 1 = 1 %; a short summary has only price and open. */
  | { kind: "day"; price: number; open: number | null; percent: number | null; high: number | null; low: number | null; volume: number | null; trades: number | null }
  | { kind: "liquidation"; time: number; usd: number; long: boolean }
  /** Anything else: proof that the connection is alive. */
  | { kind: "beat" }
);

/** Asks one address and gives back what it answered; fails on an error answer. */
export type Ask = (url: string) => Promise<unknown>;
export interface Quote { bid: number; bidSize: number; ask: number; askSize: number; time: number }
export interface Member { exchange: string; market: string; price: number; weight: number }
/** A finished payment. Times in ms. */
export interface FundingPayment { time: number; rate: number; mark: number | null; dividend: boolean }
/** Times in ms. */
export interface OpenInterestRow { time: number; contracts: number; usd: number }
export interface Trade { id: number; time: number; price: number; qty: number; sell: boolean }
export interface Ticker24h { price: number; change: number; volume: number }

export interface MarketProvider {
  id: string;
  name: string;
  /** Addresses of live connections. */
  stream: {
    candles(symbol: string, interval: string): string;
    book(symbol: string): string;
    trades(symbol: string): string;
    quote(symbol: string): string;
    derivatives(symbol: string): string;
    /** Newest price and the 24-hour summary of a few markets. */
    prices(symbols: readonly string[]): string;
    /** Only the 24-hour summaries of a few markets. */
    summaries(symbols: readonly string[]): string;
    /** Funding and 24-hour summaries of a few markets. */
    marks(symbols: readonly string[]): string;
    /** Every market at once. */
    all(): string;
    read(message: unknown): StreamEvent[];
  };
  /** Addresses of single questions, and how to read the answers. */
  rest: {
    candles(symbol: string, interval: string, o?: { limit?: number; from?: number; to?: number }): string;
    readCandles(answer: unknown): Kline[];
    quote(symbol: string): string;
    readQuote(answer: unknown): Quote;
    bookSnapshot(symbol: string): string;
    readBookSnapshot(answer: unknown): DepthSnapshot;
    recentTrades(symbol: string): string;
    readTrades(answer: unknown): Trade[];
    tickers(): string;
    readTickers(answer: unknown): Map<string, Ticker24h>;
    marks(): string;
    markets(): string;
    openInterest(symbol: string): string;
    readOpenInterest(answer: unknown): { time: number; value: number };
    openInterestDay(symbol: string): string;
    readOpenInterestDay(answer: unknown): { time: number; value: number }[];
    spotCandles(market: string, interval: string, limit: number): string;
    spotMarkets(): string;
    readSpotMarkets(answer: unknown): string[];
  };
  /**
   * Figures only some markets have. A provider that lacks one rejects with a sentence saying so: the screen that
   * asked shows it, as it shows any failed load.
   */
  facts: {
    indexMembers(ask: Ask, symbol: string): Promise<Member[]>;
    premiumHistory(ask: Ask, symbol: string): Promise<{ time: number; value: number }[]>;
    fundingLimits(ask: Ask): Promise<Map<string, { cap: number; floor: number }>>;
    fundingPayments(ask: Ask, symbol: string, o: { limit: number; from?: number; to?: number }): Promise<FundingPayment[]>;
    openInterestHistory(ask: Ask, symbol: string, period: string, o?: { from: number; to: number }): Promise<OpenInterestRow[]>;
    accountsLong(ask: Ask, symbol: string, period: string): Promise<{ time: number; long: number }[]>;
    topPositionsLong(ask: Ask, symbol: string, period: string): Promise<{ time: number; long: number }[]>;
    takerVolume(ask: Ask, symbol: string, period: string): Promise<{ time: number; buy: number; sell: number }[]>;
  };
}
