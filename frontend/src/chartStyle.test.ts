import { describe, expect, it } from "vitest";

import { cleanCell, defaultCell } from "./chart/layouts";
import { cleanStyle, DEFAULT_STYLE, heikinAshi } from "./chart/style";
import { PriceBoard, PRICES_URL } from "./live/prices";

describe("chart style (D-107)", () => {
  it("Heikin-Ashi follows its definition and never hides the real high or low", () => {
    const bars = [{ time: 1, open: 10, high: 14, low: 9, close: 12 }, { time: 2, open: 12, high: 13, low: 8, close: 9 }];
    const [a, b] = heikinAshi(bars);
    expect(a).toEqual({ time: 1, open: 11, high: 14, low: 9, close: 11.25 });
    expect(b!.open).toBe((11 + 11.25) / 2);
    expect(b!.close).toBe(10.5);
    expect(b!.high).toBe(13);
    expect(b!.low).toBe(8);
    // Continuing from a stored candle gives the same result as computing the whole series.
    expect(heikinAshi([bars[1]!], a!)[0]).toEqual(b);
  });
  it("unknown or missing stored values fall back to the defaults", () => {
    expect(cleanStyle(undefined)).toEqual(DEFAULT_STYLE);
    expect(cleanStyle({ candle: "renko", scale: "log", magnet: true, grid: false })).toEqual({ candle: "candles", scale: "log", magnet: true, grid: false });
    const cell = defaultCell({ symbol: "BTC", interval: "5m", source: "binance", days: 20 });
    expect(cleanCell({ ...cell, style: { candle: "heikin" } }, cell).style.candle).toBe("heikin");
    expect(cleanCell({ ...cell, style: undefined }, cell).style).toEqual(DEFAULT_STYLE);
  });
});

class FakeSocket {
  static made: FakeSocket[] = [];
  onmessage: ((m: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  closed = false;
  constructor(public url: string) { FakeSocket.made.push(this); }
  close() { this.closed = true; }
}

describe("live prices (D-107)", () => {
  it("one connection for the markets shown, renewed only when the list changes", () => {
    let now = 1000;
    const board = new PriceBoard({ WebSocket: FakeSocket as unknown as typeof WebSocket, fetch: fetch, now: () => now });
    board.watch(["ETHUSDT", "BTCUSDT"]);
    board.watch(["BTCUSDT", "ETHUSDT", "BTCUSDT"]);
    expect(FakeSocket.made).toHaveLength(1);
    expect(FakeSocket.made[0]!.url).toBe(PRICES_URL(["BTCUSDT", "ETHUSDT"]));
    let calls = 0;
    board.subscribe(() => calls++);
    FakeSocket.made[0]!.onmessage!({ data: JSON.stringify({ data: { e: "24hrMiniTicker", s: "BTCUSDT", c: "60600", o: "60000", E: 5 } }) });
    FakeSocket.made[0]!.onmessage!({ data: JSON.stringify({ data: { e: "24hrMiniTicker", s: "ETHUSDT", c: "0", o: "1" } }) });
    expect(calls).toBe(1);
    expect(board.quotes.get("BTCUSDT")).toEqual({ price: 60600, open24h: 60000, time: 5 });
    const trade = (p: string, T: number) => FakeSocket.made[0]!.onmessage!({ data: JSON.stringify({ data: { e: "aggTrade", s: "BTCUSDT", p, T } }) });
    trade("60610", 9);
    trade("60500", 7);   // late: an older trade never replaces a newer price
    expect(board.quotes.get("BTCUSDT")!.price).toBe(60610);
    FakeSocket.made[0]!.onmessage!({ data: JSON.stringify({ data: { e: "24hrMiniTicker", s: "BTCUSDT", c: "60600", o: "60100", E: 8 } }) });
    expect(board.quotes.get("BTCUSDT")).toEqual({ price: 60610, open24h: 60100, time: 9 });
    expect(board.silent()).toBe(false);
    now += 20_000;
    expect(board.silent()).toBe(true);
    board.watch(["SOLUSDT"]);
    expect(FakeSocket.made[0]!.closed).toBe(true);
    expect(FakeSocket.made).toHaveLength(2);
    board.stop();
    expect(FakeSocket.made[1]!.closed).toBe(true);
  });
});
