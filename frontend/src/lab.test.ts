import { describe, expect, it } from "vitest";

import type { Meta } from "./api";
import type { Catalogue, Section } from "./builder";
import { parseHold } from "./components/EventLab";
import { choose, NO_FURTHER } from "./components/LabMarkets";
import { researchModeOf } from "./components/ResearchModes";
import { parseHolds, scanWords } from "./components/ScanLab";
import { casesTable, conditionRule, editable, lengthText, move, odds, onCondition, openCondition, toDefinition, type EventsResponse, type ScanResponse } from "./lab";

const LOW: Section = { mode: "all", rules: [{ left: { kind: "indicator", id: "rsi", output: "value", params: { source: "close", period: 14 } }, op: "cross_below", right: { kind: "value", value: 30 } }] };
const side = { mode: "any" as const, rules: [] };
const CATALOGUE = {
  indicators: [{ id: "price_close", label: "Close", category: "Price", scale: "price", params: [], outputs: ["value"], description: "", orderflow: false }],
  empty: { name: "", description: "", filters: side, long_entry: side, short_entry: side, long_exit: side, short_exit: side, exits: { opposite_signal: true, trailing: { mode: "none", value: 3, atr_period: 14 } }, risk: { max_bars_in_trade: 0 }, limits: { quantity: 1, max_entries_per_day: 0 } },
} as unknown as Catalogue;

describe("numbers in words", () => {
  it("writes basis points as percent", () => {
    expect(move(12.3)).toBe("+0.12%");
    expect(move(-250, 1)).toBe("−2.5%");
    expect(move(-0.2)).toBe("+0.00%");
    expect(move(null)).toBe("–");
  });
  it("says how often chance does it", () => {
    expect(odds(0.23)).toBe("23 of 100");
    expect(odds(0.004)).toBe("1 in 250");
    expect(odds(1 / 6100)).toBe("1 in 6,100");
    expect(odds(null)).toBe("–");
  });
  it("turns candles into time", () => {
    expect(lengthText(12, "5m")).toBe("1 hour");
    expect(lengthText(3, "1m")).toBe("3 minutes");
    expect(lengthText(12, "1h")).toBe("12 hours");
    expect(lengthText(72, "1h")).toBe("3 days");
    expect(lengthText(1, "1d")).toBe("24 hours");
    expect(lengthText(5, "1d")).toBe("5 days");
  });
});

describe("one condition", () => {
  it("is the same rule whether the scan found it or you edited it", () => {
    const a = conditionRule(LOW, 12, ["BTC", "ETH"], "1h");
    expect(conditionRule(editable(LOW), 12, ["ETH", "BTC"], "1h")).toBe(a);
    expect(conditionRule({ ...editable(LOW), mode: "any" }, 12, ["BTC", "ETH"], "1h")).toBe(a);        // one rule: all or any is the same
    expect(conditionRule(LOW, 13, ["BTC", "ETH"], "1h")).not.toBe(a);
    expect(conditionRule(LOW, 12, ["BTC"], "1h")).not.toBe(a);
  });
  it("becomes a strategy that holds exactly as long as it was measured", () => {
    const up = toDefinition(CATALOGUE, editable(LOW), "RSI(14) crosses below 30", "up", 12), down = toDefinition(CATALOGUE, LOW, "x", "down", 1);
    expect(up.long_entry.rules).toHaveLength(1);
    expect(up.short_entry.rules).toHaveLength(0);
    expect(up.risk.max_bars_in_trade).toBe(11);
    expect(up.exits.opposite_signal).toBe(false);
    expect(down.short_entry.rules).toHaveLength(1);
    expect(down.risk.max_bars_in_trade).toBe(0);
    expect(down.short_exit.rules[0]).toMatchObject({ op: "gt", right: { value: 0 } });               // always true: out after one candle
    expect(CATALOGUE.empty.long_entry.rules).toHaveLength(0);
  });
  it("refuses holding times that are none", () => {
    expect(parseHold("12")).toBe(12);
    for (const bad of ["", "0", "1.5", "2000", "x"]) expect(() => parseHold(bad)).toThrow(/whole number/);
    expect(parseHolds("24, 6 6")).toEqual([6, 24]);
    for (const bad of ["", "1,2,3,4", "0"]) expect(() => parseHolds(bad)).toThrow(/one to three/);
  });
  it("can be sent from another page", () => {
    const got: number[] = [], stop = onCondition((s) => got.push(s.hold));
    openCondition({ section: LOW, hold: 3 }); stop(); openCondition({ section: LOW, hold: 4 });
    expect(got).toEqual([3]);
  });
  it("saves its cases as a table", () => {
    const out = { cases: [{ market: "BTC", time: "2026-12-01T00:00:00+00:00", price: 100, move_bps: 50, net_bps: 39.5, best_bps: 80, worst_bps: -10, unseen: true }] } as unknown as EventsResponse;
    expect(casesTable(out).rows).toEqual([["BTC", "2026-12-01T00:00:00+00:00", "100", "0.5000", "0.3950", "0.8000", "-0.1000", "unseen"]]);
  });
});

describe("further markets", () => {
  const s = (symbol: string, home_market: string | null = null) => ({ symbol, binance_symbol: `${symbol}USDT`, asset_class: "crypto_perp", home_market, name: symbol, tags: [] as string[], underlying: home_market ? "EQUITY" : "COIN" });
  const meta = { symbols: [s("BTC"), s("ETH"), s("SOL"), s("NVDA", "us_stocks"), s("KO", "us_stocks"), { ...s("ES"), binance_symbol: null }] } as unknown as Meta, t = (volume: number) => ({ price: 1, change: 0, volume });
  const tickers = new Map([["ETHUSDT", t(5)], ["SOLUSDT", t(9)], ["NVDAUSDT", t(7)], ["KOUSDT", t(1)], ["BTCUSDT", t(99)]]);
  it("are the most traded ones of the group, without the main market", () => {
    expect(choose(meta, "#COINS", "BTC", 10, tickers, [])).toEqual(["SOL", "ETH"]);
    expect(choose(meta, "#COINS", "BTC", 1, tickers, [])).toEqual(["SOL"]);
    expect(choose(meta, "#STOCKS", "KO", 5, tickers, [])).toEqual(["NVDA"]);
    expect(choose(meta, "Mine", "ETH", 5, tickers, [{ name: "Mine", coins: ["ETH", "KO", "GONE", "BTC"] }])).toEqual(["KO", "BTC"]);
    expect(choose(meta, "", "BTC", 5, tickers, [])).toEqual([]);
  });
  it("cost nothing when none are asked for", async () => { expect(await NO_FURTHER.markets(meta, "BTC")).toEqual([]); });
});

describe("many ideas", () => {
  const out = (passed: number, stand_out: number) => ({ tests: 107, found: { passed, stand_out, luck_mean: 5.35, luck_high: 11, low_q: 0 } }) as unknown as ScanResponse;
  it("says in words whether it is more than luck", () => {
    expect(scanWords(out(6, 0))).toMatchObject({ level: "bad", title: expect.stringContaining("Nothing here") });
    expect(scanWords(out(14, 0))).toMatchObject({ level: "warn" });
    expect(scanWords(out(6, 1))).toMatchObject({ level: "good", title: expect.stringContaining("One idea") });
    expect(scanWords(out(14, 3)).title).toContain("3 ideas are stronger");
    expect(scanWords(out(6, 0)).text).toContain("about 5, and in one of twenty worlds of pure luck 11 or more");
  });
  it("knows which part a guided tour points at", () => {
    expect([researchModeOf("#ev-verdict"), researchModeOf("sc-luck"), researchModeOf("rs-verdict")]).toEqual(["condition", "ideas", "measure"]);
  });
});
