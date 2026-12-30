/** The data provider the app asks (D-196): another one takes Binance's place without the feeds changing. */
import { afterEach, describe, expect, it } from "vitest";
import { CANDLES_URL, KLINES_URL } from "./live/candleFeed";
import { TRADES_URL } from "./live/feed";
import { market, setMarket } from "./providers";
import { binance } from "./providers/binance";

afterEach(() => setMarket());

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
