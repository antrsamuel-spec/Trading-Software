import { describe, expect, it } from "vitest";
import { shapeOf, type Prim, type ShapeContext } from "./chart/drawShapes";
import { fixedProfile } from "./chart/volumeProfile";
import { TOOL } from "./chart/drawTools";

const bars = [0, 60, 120, 180].map((time, i) => ({ time, low: 100 + i, high: 101 + i, volume: i + 1 }));

describe("fixed range volume profile", () => {
  it("takes the candles between the two clicks, in either order", () => {
    for (const [from, to] of [[60, 120], [120, 60]] as const) {
      const got = fixedProfile(bars, from, to)!;
      expect(got.used).toBe(2);
      expect(got.rows.reduce((a, r) => a + r.volume, 0)).toBeCloseTo(5);
      expect(got.rows.find((r) => r.tag === "POC")!.from).toBeGreaterThanOrEqual(102);
    }
    expect(fixedProfile(bars, 600, 700)).toBeNull();
  });

  it("is a drawing with two clicks that shows bars inside its range", () => {
    expect(TOOL.frvp.clicks).toBe(2);
    const ctx: ShapeContext = { xy: (p) => [p.time, 200 - p.price], width: 400, height: 300, price: String, bars: () => 2, profile: (a, b) => fixedProfile(bars, a, b) };
    const prims: Prim[] = shapeOf({ id: "1", kind: "frvp", a: { time: 0, price: 100 }, b: { time: 180, price: 104 } } as never, ctx);
    expect(prims.filter((p) => p.t === "area").length).toBeGreaterThan(3);
    expect(prims.some((p) => p.t === "text")).toBe(true);
  });
});
