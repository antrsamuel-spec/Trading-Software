import { describe, expect, it } from "vitest";

import { anchoredVwap } from "./chart/anchoredVwap";
import { gripsOf, shapeOf, type ShapeContext } from "./chart/drawShapes";
import { cleanDrawings } from "./chart/drawings";

const bar = (i: number, price: number, volume: number) => ({ time: i * 60, high: price, low: price, close: price, volume });
const bars = [bar(0, 10, 1), bar(1, 100, 1), bar(2, 130, 3), bar(3, 70, 0)];

describe("anchored VWAP", () => {
  it("averages price by volume from the clicked candle on", () => {
    const v = anchoredVwap(bars, 60)!;
    expect(v.map((p) => [p.time, p.mean])).toEqual([[60, 100], [120, 122.5], [180, 122.5]]);
    expect(v[1]!.spread).toBeCloseTo(Math.sqrt((100 ** 2 + 3 * 130 ** 2) / 4 - 122.5 ** 2), 8);
    // A click inside a candle starts with that candle.
    expect(anchoredVwap(bars, 119)![0]!.time).toBe(60);
  });
  it("says nothing when the start is not in the loaded history", () => {
    expect(anchoredVwap(bars, -60)).toBeNull();
    expect(anchoredVwap([], 0)).toBeNull();
  });
  it("is a one-click drawing: a line, with bands if wanted, and its grip on the line", () => {
    const ctx: ShapeContext = { width: 500, height: 300, xy: (p) => [p.time, p.price], price: String, bars: () => null, anchored: (from) => anchoredVwap(bars, from) };
    const d = { id: "1", kind: "avwap" as const, a: { time: 60, price: 5 } };
    const lines = shapeOf(d, ctx).filter((p) => p.t === "line");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ pts: [[60, 100], [120, 122.5], [180, 122.5]] });
    expect(shapeOf({ ...d, kind: "avwapbands" }, ctx).filter((p) => p.t === "line")).toHaveLength(5);
    expect(gripsOf(d, ctx)).toEqual([[60, 100]]);
    expect(cleanDrawings({ BTC: [d] }).BTC).toHaveLength(1);
    // Older than the history: a note where it was placed, no invented line.
    const old = shapeOf({ ...d, a: { time: -600, price: 5 } }, ctx);
    expect(old.filter((p) => p.t === "line")).toHaveLength(0);
    expect(JSON.stringify(old)).toContain("older than");
  });
});
