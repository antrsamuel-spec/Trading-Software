/** Footprint columns, single prints and volume clusters (the workspace wish, W4). */
import { describe, expect, it } from "vitest";

import { footprintModel } from "./chart/footprintSettings";
import { clusters, columns, singlePrints } from "./chart/footprintShapes";

const rows = (...list: [number, number][]) => list.map(([price, total]) => ({ price, total }));

describe("footprint columns", () => {
  it("gives the first column twice the room of each extra one, with a gap between", () => {
    expect(columns(100, 200, 0, 2)).toEqual([{ x: 100, w: 200 }]);
    expect(columns(0, 104, 1, 2)).toEqual([{ x: 0, w: 68 }, { x: 70, w: 34 }]);
    const three = columns(0, 164, 2, 2);
    expect(three.map((c) => c.w)).toEqual([80, 40, 40]);
    expect(three[2]!.x + three[2]!.w).toBe(164);
  });

  it("marks the rows only one candle of the day traded at", () => {
    const day = 86_400;
    const got = singlePrints([
      { time: 0, levels: rows([100, 1], [101, 1]) },
      { time: 300, levels: rows([101, 1], [102, 1], [103, 1]) },
      { time: 600, levels: rows([103, 1]) },
      { time: day, levels: rows([102, 1]) }, // a new day starts again, and one candle alone proves nothing
    ], 1);
    expect([...got.get(0)!]).toEqual([100]);
    expect([...got.get(300)!]).toEqual([102]);
    expect([...got.get(600)!]).toEqual([]);
    expect([...got.get(day)!]).toEqual([]);
  });

  it("finds neighbouring rows far above the candle's average", () => {
    const levels = rows([100, 1], [101, 20], [102, 18], [103, 1], [104, 1], [105, 30], [106, 1], [107, 1], [108, 1], [109, 1]);
    expect(clusters(levels, 1, 2, 2)).toEqual([[1, 2]]);
    expect(clusters(levels, 1, 2, 1)).toEqual([[1, 2], [5, 5]]);
    expect(clusters(rows(), 1, 2, 1)).toEqual([]);
  });

  it("has the settings in the footprint's boxes, all off to begin with", () => {
    for (const [key, value] of [["foot.col2", "off"], ["foot.col3", "off"], ["foot.single", false], ["foot.cluster", false]] as const) expect(footprintModel.value({}, key)).toBe(value);
  });
});
