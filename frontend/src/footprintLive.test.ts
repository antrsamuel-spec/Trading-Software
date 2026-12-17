import { describe, expect, it } from "vitest";

import type { FootprintBar } from "./api";
import { TradeStream, afterJoin, liveBars, mergeTrades, parseAggTrade, type LiveTrade } from "./live/footprintLive";
import golden from "./live/footprintGolden.json";

// footprintGolden.json: 400 trades across UTC midnight and the footprint that
// src/tradinglab/orderflow/footprint.py built from them (BTC, 5m, row size 10).
const trades = golden.trades as LiveTrade[];
const expected = golden.bars as FootprintBar[];
const spec = { intervalSec: 300, rowSize: 10, tick: golden.tick, qtyStep: golden.qtyStep };

describe("live footprint (D-109)", () => {
  it("builds exactly the server's footprint from the same trades", () => {
    expect(mergeTrades([], trades, spec)).toEqual(expected);
  });

  it("adding trades to the server's bars gives the same as building from all of them", () => {
    for (const cut of [1, 57, 200, 333, 399]) {
      // Server bars from the first trades, as the panel gets them (the newest bar is still forming).
      const server = mergeTrades([], trades.slice(0, cut), spec);
      expect(mergeTrades(server, trades.slice(cut), spec)).toEqual(expected);
    }
  });

  it("merging nothing changes nothing, and the input is left alone", () => {
    const before = JSON.stringify(expected);
    expect(mergeTrades(expected, [], spec)).toEqual(expected);
    mergeTrades(expected, trades.slice(0, 10), spec);
    expect(JSON.stringify(expected)).toBe(before);
  });

  it("counts each trade once at the join: by id when known, else by time", () => {
    const join = { covered_until_ms: trades[100]!.t, last_trade_id: 99 };
    expect(afterJoin(trades, join)[0]!.id).toBe(100);
    expect(afterJoin(trades, { ...join, last_trade_id: null })[0]!.id).toBe(101);
  });

  it("a bar whose older trades are still loading stays out instead of showing only the newest ones (D-131)", () => {
    const start = (t: LiveTrade) => Math.floor(t.t / 300_000) * 300;
    const cut = trades.findIndex((t, i) => i > 150 && start(t) === start(trades[i - 1]!) && t.t > start(t) * 1000);   // in the middle of a bar
    const at = trades[cut]!, join = { covered_until_ms: at.t, last_trade_id: at.id - 1 }, bar = start(at);
    const server = mergeTrades([], trades.slice(0, cut), spec);
    expect(liveBars(server, cut, trades, join, spec).bars).toEqual(expected);
    const without = liveBars(server.filter((b) => b.time !== bar), cut, trades, join, spec).bars;
    expect(without.some((b) => b.time === bar)).toBe(false);
    expect(without.filter((b) => b.time > bar).length).toBe(expected.filter((b) => b.time > bar).length);   // bars that began later are whole
  });

  it("reads Binance's aggregated trades", () => {
    const raw = JSON.stringify({ stream: "btcusdt@aggTrade", data: { e: "aggTrade", a: 5, p: "95000.1", q: "0.012", f: 10, l: 12, T: 1000, m: true } });
    expect(parseAggTrade(raw)).toEqual({ id: 5, t: 1000, p: 95000.1, q: 0.012, sell: true, fills: 3 });
    expect(parseAggTrade(JSON.stringify({ data: { e: "kline" } }))).toBeNull();
  });

  it("notices missed trades and the hole before its first trade", () => {
    const made: string[] = [];
    class FakeWS { onmessage = null; onclose = null; constructor(url: string) { made.push(url); } close() { /* nothing */ } }
    const s = new TradeStream("BTCUSDT", { WebSocket: FakeWS as never, fetch: fetch, now: () => 0 });
    s.start();
    expect(made[0]).toContain("btcusdt@aggTrade");
    const msg = (a: number, T: number) => JSON.stringify({ data: { e: "aggTrade", a, p: "1", q: "1", f: a, l: a, T, m: false } });
    s.onMessage(msg(10, 1000));
    s.onMessage(msg(11, 1001));
    s.onMessage(msg(11, 1001));   // repeated: ignored
    expect(s.trades.map((t) => t.id)).toEqual([10, 11]);
    expect(s.gap).toBe(false);
    expect(s.holeBefore({ covered_until_ms: 999, last_trade_id: 9 })).toBe(false);
    expect(s.holeBefore({ covered_until_ms: 900, last_trade_id: 7 })).toBe(true);
    s.onMessage(msg(14, 1005));
    expect(s.gap).toBe(true);
    s.dropBefore({ covered_until_ms: 1002, last_trade_id: 11 });
    expect(s.trades.map((t) => t.id)).toEqual([14]);
    expect(s.gap).toBe(false);
    s.stop();
    expect(s.state).toBe("stopped");
  });
});
