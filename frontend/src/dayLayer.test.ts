import { describe, expect, it } from "vitest";

import { DAY, dayRanges, quartersOf } from "./chart/dayLayer";

const at = (iso: string) => Date.parse(iso) / 1000;
/** Four candles of six hours for every day. */
const bars = (from: string, closes: number[]) => closes.map((close, k) => ({ time: at(from) + k * 21_600, open: k ? closes[k - 1]! : 100, close }));

describe("the range that options expected (D-144)", () => {
  const list = bars("2026-12-01T00:00:00Z", [101, 102, 101, 103, 104, 100, 90, 95, 96]), vol = new Map([[at("2026-11-30T00:00:00Z"), 38.21], [at("2026-12-01T00:00:00Z"), 76.42]]);
  it("uses the volatility known when the day began, never the one of the day itself", () => {
    const r = dayRanges(list, vol);
    expect(r.map((x) => [x.from, x.open])).toEqual([[at("2026-12-01T00:00:00Z"), 100], [at("2026-12-02T00:00:00Z"), 103]]);
    // 38.21 % a year is 2 % a day.
    expect(r[0]!.move).toBeCloseTo(0.02, 5);
    expect(r[1]!.move).toBeCloseTo(0.04, 5);
  });
  it("counts a day as inside only once it is over", () => {
    // Day 1 closed at 103 (3 %, more than 2 %), day 2 at 95 (8 %). The third day has no volatility.
    expect(dayRanges(list, vol).map((x) => x.inside)).toEqual([false, false]);
    expect(dayRanges(list.slice(0, 6), vol).map((x) => x.inside)).toEqual([false, null]);
    expect(dayRanges(bars("2026-12-01T00:00:00Z", [101, 102, 101, 101, 101]), vol)[0]!.inside).toBe(true);
  });
  it("leaves out a day whose first candle is missing", () => {
    expect(dayRanges(list.slice(1), vol).map((x) => x.from)).toEqual([at("2026-12-02T00:00:00Z")]);
    expect(dayRanges([], vol)).toEqual([]);
  });
});

describe("time quarters (D-144)", () => {
  it("cuts a UTC day into four times six hours and sixteen times 90 minutes", () => {
    const from = at("2026-12-02T00:00:00Z"), q = quartersOf(from, from + DAY, false), of = (l: number) => q.filter((x) => x.level === l);
    expect([of(0).length, of(1).length, of(2).length]).toEqual([1, 4, 16]);
    // A Wednesday is the third quarter of the week.
    expect([of(0)[0]!.name, of(0)[0]!.n]).toEqual(["Wed", 3]);
    expect(of(2)[5]).toEqual({ level: 2, name: "Q2", n: 2, from: from + 5 * 5400, to: from + 6 * 5400 });
    expect(of(2).every((x, k) => k === 0 || x.from === of(2)[k - 1]!.to)).toBe(true);
  });
  it("begins the New York day at 18:00 there, in winter and in summer", () => {
    const start = (iso: string) => new Date(quartersOf(at(iso), at(iso) + 60, true).find((x) => x.level === 0)!.from * 1000).toISOString();
    expect(start("2026-12-02T12:00:00Z")).toBe("2026-12-01T23:00:00.000Z");
    expect(start("2026-07-02T12:00:00Z")).toBe("2026-07-01T22:00:00.000Z");
    expect(quartersOf(at("2026-12-02T12:00:00Z"), at("2026-12-02T12:01:00Z"), true).map((x) => x.name)).toEqual(["Wed", "Q3", "Q1"]);
  });
  it("has no gap when the clock is changed", () => {
    const days = quartersOf(at("2026-10-30T12:00:00Z"), at("2026-11-03T12:00:00Z"), true).filter((x) => x.level === 0);
    expect(days.map((x) => (x.to - x.from) / 3600)).toEqual([24, 24, 25, 24, 24]);
    expect(days.every((x, k) => k === 0 || x.from === days[k - 1]!.to)).toBe(true);
    expect(days.map((x) => x.n)).toEqual([0, 0, 0, 1, 2]);
  });
});
