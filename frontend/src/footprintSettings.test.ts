import { describe, expect, it } from "vitest";

import { footprintChartModel, footprintModel, splitLook } from "./chart/footprintSettings";
import { heatModel, ramp } from "./chart/heatSettings";
import { heatLevel, initialView, LiveHeatmapRenderer } from "./chart/liveHeatmap";
import { cleanFootprint, cleanLive } from "./chart/layouts";
import { cellColor, runs } from "./footprintGrid";

describe("footprint and heatmap settings", () => {
  it("gives every field its own key, inside its own model", () => {
    for (const m of [footprintChartModel, heatModel]) expect(new Set(m.fields.map((f) => f.key)).size).toBe(m.fields.length);
    expect(footprintModel.fields.every((f) => f.key.startsWith("foot."))).toBe(true);
    expect(heatModel.fields.every((f) => f.key.startsWith("heat."))).toBe(true);
  });

  it("splits a footprint chart's boxes into the chart's look and the footprint's", () => {
    expect(splitLook({ "foot.imbRatio": 4, "grid.vert": false })).toEqual({ look: { "grid.vert": false }, foot: { "foot.imbRatio": 4 } });
  });

  it("saves only values that fit, and nothing when everything is as it comes", () => {
    expect(cleanFootprint({ look: { "foot.imbRatio": 99, "foot.content": "nonsense", "grid.vert": false } }).look).toEqual({ "foot.imbRatio": 50 });   // typed values may pass the slider (D-193)
    expect("look" in cleanFootprint({ look: { "foot.imbRatio": 3 } })).toBe(false);
    expect(cleanLive({ look: { "heat.clip": 95, "heat.ramp": "fire" } }).look).toEqual({ "heat.clip": 95, "heat.ramp": "fire" });
    expect("look" in cleanLive({})).toBe(false);
  });

  it("finds neighbouring imbalanced rows", () => {
    const row = (price: number) => ({ price, bid: 1, ask: 1, unknown: 0, delta: 0, total: 2 });
    const levels = [15, 14, 13, 11, 10].map(row);
    expect(runs(levels, 1, [true, true, true, true, false], 3)).toEqual([true, true, true, false, false]);
    expect(runs(levels, 1, [true, true, false, true, true], 2)).toEqual([true, true, false, true, true]);
    expect(runs(levels, 1, [false, false, false, true, true], 2)).toEqual([false, false, false, true, true]);
  });

  it("colours a cell with the chosen colours and limit", () => {
    const cell = { bid: 45, ask: 55, total: 100, delta: 10, isPoc: false }, colours = { up: "#ff0000", down: "#00ff00", neutral: "#0000ff" };
    expect(cellColor(cell, 100, 1, colours)).toContain("255, 0, 0");
    expect(cellColor(cell, 100, 1, colours, 0.2)).toContain("0, 0, 255");
  });

  it("keeps the heatmap as it was until a box says otherwise", () => {
    expect(heatLevel(5, 10)).toBeCloseTo(0.5 ** 0.8);
    expect(initialView(100, 600, 0).pPerPx).toBeCloseTo(0.001);
    expect(LiveHeatmapRenderer.bookWidth(undefined)).toBe(76);
    expect(LiveHeatmapRenderer.bookWidth({ "heat.bookShow": false })).toBe(0);
    expect(ramp({ "heat.ramp": "grey", "heat.background": "#102030" })[0]).toBe("#102030");
  });
});
