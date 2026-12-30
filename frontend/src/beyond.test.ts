/** Typed numbers may go past a slider's end, and the footprint profile can be made much wider (D-193). */
import { describe, expect, it } from "vitest";

import { footprintModel } from "./chart/footprintSettings";
import { split } from "./chart/footprintShapes";
import { cleanParams } from "./chart/indicators";
import { beyond } from "./chart/look";
import { exact } from "./footprintGrid";

describe("how far a typed number may go", () => {
  it("is well past the slider", () => {
    expect(beyond({ label: "Rows in a row", max: 6 })).toBe(30);
    expect(cleanParams("sma", { length: 900 }).length).toBe(900);
    expect(footprintModel.value(footprintModel.clean({ "foot.profileShare": 800 }), "foot.profileShare")).toBe(800);
  });
  it("stops where a larger number would mean nothing", () => {
    expect(beyond({ label: "Strength %", max: 100 })).toBe(100);
    expect(beyond({ label: "Value area %", max: 95 })).toBe(100);
    expect(beyond({ label: "Ends, hour", max: 24 })).toBe(24);
    expect(beyond({ label: "Show", max: 1 })).toBe(1);
    expect(beyond({ label: "Width", max: 60, over: 2000 })).toBe(2000);
  });
});

describe("the footprint's profile", () => {
  it("reaches past the candle once it is wider than three fifths of it", () => {
    const left = split(100, 200, "left", 150), right = split(100, 200, "right", 150);
    expect(left.cells).toEqual({ x: 220, w: 80 });
    expect(left.profile!.x).toBeLessThan(100);
    expect(left.profile!.w).toBe(298);
    expect(right.cells).toEqual({ x: 100, w: 80 });
    expect(right.profile!.x + right.profile!.w).toBeGreaterThan(300);
  });
  it("leaves room for its numbers on the side that was chosen", () => {
    const atLeft = split(100, 200, "right", 25, 30, "left"), atRight = split(100, 200, "right", 25, 30, "right");
    expect(atLeft.numbers!.x + atLeft.numbers!.w).toBe(atLeft.profile!.x);
    expect(atRight.numbers!.x).toBe(atRight.profile!.x + atRight.profile!.w);
    expect(atLeft.cells).toEqual({ x: 100, w: 120 });
    expect(split(100, 200, "left", 25).numbers).toBeUndefined();
  });
  it("can write its numbers in full", () => {
    expect(exact(12345.6)).toBe("12,346");
    expect(exact(3.48213)).toBe("3.482");
    expect(exact(-2)).toBe("-2");
  });
});
