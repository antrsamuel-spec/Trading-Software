import { beforeEach, describe, expect, it } from "vitest";

import { addDrawing, cleanDrawings, clearDrawings, drawingsFor, logicalToTime, removeDrawing, resetDrawingStore, timeToLogical } from "./chart/drawings";
import { segmentDistance } from "./chart/drawShapes";
import { BUILT_IN_SETUPS, cleanSetups, loadSetups, saveSetups } from "./chart/setups";
import { addAlarm, alarmState, checkAlarms, cleanAlarms, clearFired, removeAlarm, resetAlarmStore } from "./live/alarms";
import { PriceBoard } from "./live/prices";
import { loadTickers, parseTickers, resetTickerCache } from "./live/tickers24h";

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  };
  resetDrawingStore(); resetAlarmStore(); resetTickerCache();
});

describe("market search prices (D-108)", () => {
  it("reads Binance's 24-hour list and skips broken rows", () => {
    const t = parseTickers([{ symbol: "BTCUSDT", lastPrice: "100000.5", priceChangePercent: "-1.25", quoteVolume: "5" },
      { symbol: "BAD", lastPrice: "0", priceChangePercent: "1" }, { lastPrice: "1" }]);
    expect(t.size).toBe(1);
    expect(t.get("BTCUSDT")).toEqual({ price: 100000.5, change: -0.0125, volume: 5 });
    expect(parseTickers({ code: -1 }).size).toBe(0);
  });

  it("asks once, reuses the copy for 30 seconds, keeps the last copy when a request fails", async () => {
    let calls = 0;
    const ok = (async () => { calls++; return { ok: true, json: async () => [{ symbol: "X", lastPrice: "2", priceChangePercent: "0" }] }; }) as unknown as typeof fetch;
    await loadTickers(ok, 0);
    await loadTickers(ok, 10_000);
    expect(calls).toBe(1);
    const fail = (async () => { throw new Error("offline"); }) as unknown as typeof fetch;
    expect((await loadTickers(fail, 60_000)).get("X")?.price).toBe(2);
  });
});

describe("drawings (D-108)", () => {
  const times = [0, 60, 120, 180];
  it("places a time between bars and back, also beyond the loaded bars", () => {
    expect(timeToLogical(times, 90)).toBe(1.5);
    expect(timeToLogical(times, 300)).toBe(5);
    expect(timeToLogical(times, -60)).toBe(-1);
    for (const t of [-30, 0, 45, 179, 400]) expect(logicalToTime(times, timeToLogical(times, t)!)).toBeCloseTo(t);
    // A 5m line on a 1h chart sits at the same moment.
    expect(timeToLogical([0, 3600, 7200], 1800)).toBe(0.5);
  });

  it("measures the distance to a segment", () => {
    expect(segmentDistance([5, 3], [0, 0], [10, 0])).toBe(3);
    expect(segmentDistance([-4, 3], [0, 0], [10, 0])).toBe(5);
  });

  it("stores drawings per market and survives a reload; broken entries are dropped", () => {
    addDrawing("BTC", { id: "a", kind: "hline", a: { time: 1, price: 100 } });
    addDrawing("BTC", { id: "b", kind: "trend", a: { time: 1, price: 100 }, b: { time: 2, price: 110 } });
    addDrawing("ETH", { id: "c", kind: "box", a: { time: 1, price: 1 }, b: { time: 2, price: 2 } });
    resetDrawingStore();
    expect(drawingsFor("BTC").map((d) => d.id)).toEqual(["a", "b"]);
    removeDrawing("BTC", "a");
    expect(drawingsFor("BTC").map((d) => d.id)).toEqual(["b"]);
    clearDrawings("ETH");
    expect(drawingsFor("ETH")).toEqual([]);
    expect(cleanDrawings({ BTC: [{ id: "x", kind: "trend", a: { time: 1, price: 1 } }, { id: "y", kind: "laser", a: { time: 1, price: 1 } }] })).toEqual({});
  });
});

describe("price alarms (D-108)", () => {
  it("goes off once, from the side the price started on", () => {
    const up = addAlarm("SOL", 180, 170);
    const down = addAlarm("SOL", 160, 170);
    expect(up.above).toBe(true);
    expect(down.above).toBe(false);
    expect(checkAlarms("SOL", 175)).toEqual([]);
    expect(checkAlarms("SOL", 181, 5).map((a) => a.id)).toEqual([up.id]);
    expect(checkAlarms("SOL", 182)).toEqual([]);                 // already reached
    expect(checkAlarms("ETH", 100)).toEqual([]);                 // other market
    expect(checkAlarms("SOL", 160).map((a) => a.id)).toEqual([down.id]);
    resetAlarmStore();
    expect(alarmState().alarms.find((a) => a.id === up.id)?.fired).toBe(5);
    clearFired();
    expect(alarmState().alarms).toEqual([]);
  });

  it("removes alarms and cleans stored ones", () => {
    const a = addAlarm("BTC", 1, 2);
    removeAlarm(a.id);
    expect(alarmState().alarms).toEqual([]);
    expect(cleanAlarms({ alarms: [{ id: "x", symbol: "BTC", price: -1, above: true }], sound: false })).toEqual({ alarms: [], sound: false });
    expect(cleanAlarms(null).sound).toBe(true);
  });
});

describe("chart setups (D-108)", () => {
  it("built-in setups are valid and saved ones round-trip, clamped", () => {
    expect(cleanSetups(BUILT_IN_SETUPS)).toHaveLength(BUILT_IN_SETUPS.length);
    saveSetups([...BUILT_IN_SETUPS, { id: "u1", name: "Mine", interval: "15m", style: BUILT_IN_SETUPS[0]!.style,
      indicators: [{ id: "rsi1", kind: "rsi", params: { length: 9999 } }] }]);
    const own = loadSetups();
    expect(own.map((s) => s.name)).toEqual(["Mine"]);           // built-in ones are not stored
    expect(own[0]!.indicators[0]!.params.length).toBe(200);
  });
});

describe("one price connection for several users (D-108)", () => {
  it("carries the markets of the top bar and of the alarms together", () => {
    const urls: string[] = [];
    class FakeWs { onmessage = null; onclose = null; constructor(u: string) { urls.push(u); } close() {} }
    const board = new PriceBoard({ WebSocket: FakeWs as unknown as typeof WebSocket, fetch: (() => {}) as unknown as typeof fetch, now: () => 0 });
    board.watch(["BTCUSDT"], "strip");
    board.watch(["SOLUSDT"], "alarms");
    expect(urls.at(-1)).toContain("btcusdt@miniTicker/btcusdt@aggTrade/solusdt@miniTicker");
    board.stop("alarms");
    expect(urls.at(-1)).not.toContain("solusdt");
  });
});
