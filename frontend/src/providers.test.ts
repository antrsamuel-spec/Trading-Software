/** The data provider the app asks (D-196): another one takes Binance's place without the feeds changing. */
import { afterEach, describe, expect, it } from "vitest";
import { CANDLES_URL, KLINES_URL } from "./live/candleFeed";
import { TRADES_URL } from "./live/feed";
import type { SymbolInfo } from "./api";
import { market, setMarket } from "./providers";
import { binance } from "./providers/binance";
import { coinName, suggest } from "./tickers";

afterEach(() => setMarket());

describe("dated futures (D-196)", () => {
  const coin = (symbol: string, expires: string | null): SymbolInfo => ({ symbol, base_asset: "BTC", expires, tags: [], underlying: "COIN" }) as unknown as SymbolInfo;

  it("say when they end, and come after the perpetual of the same coin", () => {
    expect(coinName(coin("BTC_261225", "2026-12-25"))).toBe("Bitcoin, ends 25 Dec 2026");
    expect(suggest([coin("BTC_261225", "2026-12-25"), coin("BTC", null)], "btc").matches.map((s) => s.symbol)).toEqual(["BTC", "BTC_261225"]);
  });
});

describe("data providers", () => {
  it("feeds ask whichever provider is chosen", () => {
    setMarket({ ...binance, stream: { ...binance.stream, candles: () => "wss://other/candles", trades: () => "wss://other/trades" }, rest: { ...binance.rest, candles: () => "https://other/candles" } });
    expect([CANDLES_URL("x", "1m"), TRADES_URL("x"), KLINES_URL("x", "1m", 1)]).toEqual(["wss://other/candles", "wss://other/trades", "https://other/candles"]);
  });

  it("reads Binance's messages into one shape, and passes over what it does not know", () => {
    const read = market().stream.read;
    expect(read('{"data":{"e":"aggTrade","E":5,"s":"BTCUSDT","a":1,"T":4,"p":"2","q":"3","m":true}}'))
      .toEqual([{ kind: "trade", at: 5, symbol: "BTCUSDT", id: 1, time: 4, price: 2, qty: 3, sell: true }]);
    expect(read('{"data":{"e":"somethingNew","E":5,"s":"BTCUSDT"}}')).toEqual([{ kind: "beat", at: 5, symbol: "BTCUSDT" }]);
    expect(read("null")).toEqual([]);
  });
});
