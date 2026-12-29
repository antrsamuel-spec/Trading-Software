/** Footprint cell shapes, the profile beside a candle and its value area (W4, D-179). */
import { describe, expect, it } from "vitest";

import { footprintModel } from "./chart/footprintSettings";
import { bars, split, valueArea } from "./chart/footprintShapes";

const level = { bid: 2, ask: 8, total: 10, delta: 6 };

describe("footprint shapes", () => {
  it("draws a box over the whole cell, a bar as long as the volume, or two sides facing each other", () => {
    expect(bars("box", level, 20, 20, 100, 60)).toEqual([{ x: 100, w: 60, side: "both" }]);
    expect(bars("histogram", level, 20, 20, 100, 60)).toEqual([{ x: 100, w: 30, side: "both" }]);
    expect(bars("facing", level, 20, 8, 100, 60)).toEqual([{ x: 122.5, w: 7.5, side: "sell" }, { x: 130, w: 30, side: "buy" }]);
    expect(bars("histogram", { ...level, total: 0 }, 20, 20, 0, 60)).toEqual([{ x: 0, w: 0, side: "both" }]);
    expect(bars("histogram", level, 0, 0, 0, 60)[0]!.w).toBe(0);
  });

  it("gives the profile its share of the candle's width on the chosen side", () => {
    expect(split(100, 200, "off", 30)).toEqual({ cells: { x: 100, w: 200 }, profile: null });
    expect(split(100, 200, "left", 25)).toEqual({ cells: { x: 150, w: 150 }, profile: { x: 100, w: 48 } });
    expect(split(100, 200, "right", 25)).toEqual({ cells: { x: 100, w: 150 }, profile: { x: 252, w: 48 } });
  });

  it("finds the rows around the busiest one that hold the chosen share of a candle's volume", () => {
    const rows = [1, 5, 30, 40, 10, 14].map((total) => ({ total }));
    expect(valueArea(rows, 70)).toEqual([2, 3]);       // 70 of 100
    expect(valueArea(rows, 80)).toEqual([2, 4]);       // then the larger neighbour
    expect(valueArea(rows, 100)).toEqual([0, 5]);
    expect(valueArea([], 70)).toBeNull();
  });

  it("starts as before, and the new choices are kept", () => {
    const v = (k: string) => footprintModel.value({}, k);
    expect([v("foot.shape"), v("foot.profile"), v("foot.va")]).toEqual(["box", "off", false]);
    expect(footprintModel.clean({ "foot.shape": "facing", "foot.profileShare": 9999, "foot.profile": "up" })).toEqual({ "foot.shape": "facing", "foot.profileShare": 2000 });
  });
});
