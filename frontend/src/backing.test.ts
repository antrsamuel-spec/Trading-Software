/** Grid lines stop at volume bars, profiles and footprint cells (D-193). */
import { describe, expect, it } from "vitest";

import { solidOn } from "./chart/backing";
import { drawBars } from "./chart/volumeProfile";

describe("a see-through colour on the chart's background", () => {
  it("becomes the solid colour it looked like", () => {
    expect(solidOn("rgba(200, 100, 0, 0.5)", "#000000")).toBe("#643200");
    expect(solidOn("rgba(255, 255, 255, 0)", "#102030")).toBe("#102030");
  });
  it("is left alone when the background is not a plain colour", () => {
    // Over a moving background the patch is nearly solid: the bar still has to come out solid, or the grid runs through it.
    expect(solidOn("rgba(1, 2, 3, 0.5)", "rgba(0, 0, 0, 0.85)")).toBe("#010102");
    expect(solidOn("rgba(1, 2, 3, 0.5)", "transparent")).toBe("rgba(1, 2, 3, 0.5)");
    expect(solidOn("#ffffff", "#000000")).toBe("#ffffff");
  });
});

describe("volume profile bars", () => {
  const paint = (back?: string) => {
    const fills: [string, number, number, number, number][] = [];
    const ctx = { fillStyle: "", fillRect(x: number, y: number, w: number, h: number) { fills.push([this.fillStyle, x, y, w, h]); } };
    drawBars({ ctx: ctx as unknown as CanvasRenderingContext2D, width: 400, height: 200, hr: 1, vr: 1, ...(back ? { back } : {}) },
      [{ from: 1, to: 2, volume: 10, area: false, tag: "", share: 1 }], (p) => 100 - p * 20, 0.25, () => false, true);
    return fills;
  };
  it("lie on a solid patch of the same shape", () => {
    const fills = paint("#101010");
    expect(fills).toHaveLength(2);
    expect(fills[0]![0]).toBe("#101010");
    // Same place and length; a pixel taller, so that no grid line shows in the gap to the next row.
    const [x, y, w, h] = fills[1]!.slice(1) as number[];
    expect(fills[0]!.slice(1)).toEqual([x, y, w, h! + 1]);
  });
  it("are drawn as before without one", () => expect(paint()).toHaveLength(1));
});
