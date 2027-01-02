/** How far a profile reaches up and down, and the grid lines the chart draws itself (D-200). */
import { describe, expect, it } from "vitest";

import { dashes, spacing } from "./chart/gridLayer";
import { lookOptions } from "./chart/look";
import { AROUND, bandOf, ON_PRICES, profileOf, spreadByPrice } from "./chart/volumeProfile";
import { palette } from "./theme";

const bar = (time: number, low: number, high: number, volume: number) => ({ time, low, high, volume, close: high });
const total = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);

describe("the prices a profile covers", () => {
  // Older candles far above, newer ones near 100.
  const bars = [bar(0, 140, 150, 50), bar(60, 120, 130, 30), bar(120, 98, 102, 10), bar(180, 99, 101, 10)];
  const set = { range: 1, candles: 2, rows: 100, area: 70 };

  it("stops at its candles' prices as before", () => {
    const s = profileOf(bars, set, null);
    expect(s.used).toBe(2);
    expect(total(s.profile!.volume)).toBeCloseTo(20);
  });

  it("fills every price on screen from every loaded candle", () => {
    const s = profileOf(bars, { ...set, reach: ON_PRICES }, null, undefined, 0, undefined, [90, 160]);
    expect(s.used).toBe(4);
    expect(total(s.profile!.volume)).toBeCloseTo(100);
    expect(s.profile!.first * s.profile!.step).toBeLessThanOrEqual(90);
    expect((s.profile!.first + s.profile!.volume.length) * s.profile!.step).toBeGreaterThanOrEqual(160);
  });

  it("counts only the part of a candle that lies inside", () => {
    expect(total(spreadByPrice([bar(0, 100, 110, 10)], 10, undefined, 0, undefined, [105, 120])!.volume)).toBeCloseTo(5);
  });

  it("reaches a chosen distance above and below the latest price", () => {
    expect(bandOf({ reach: AROUND, up: 30, down: 5 }, null, 100)).toEqual([95, 130]);
    const s = profileOf(bars, { ...set, reach: AROUND, up: 30, down: 5 }, null);
    expect(s.used).toBe(3);   // latest price 101: 95.95 to 131.3
    expect(total(s.profile!.volume)).toBeCloseTo(50);
  });

  it("falls back to its candles when the view says nothing", () => {
    expect(bandOf({ reach: ON_PRICES }, null, 100)).toBeUndefined();
    expect(bandOf({}, [1, 2], 100)).toBeUndefined();
  });
});

describe("the grid lines", () => {
  it("are left to the chart library as long as it can draw them", () => {
    const own = lookOptions({}, palette);
    expect([own.chart.grid.vertLines.visible, own.chart.grid.horzLines.visible, own.grid.vert.on, own.grid.horz.on]).toEqual([true, true, false, false]);
  });

  it("are drawn by the chart when a thickness or a spacing was chosen", () => {
    const own = lookOptions({ "grid.horzWidth": 3, "grid.vertEvery": 10 }, palette);
    expect(own.chart.grid.horzLines.visible).toBe(false);
    expect(own.chart.grid.vertLines.visible).toBe(false);
    expect(own.grid.horz).toMatchObject({ on: true, width: 3, every: 0 });
    expect(own.grid.vert).toMatchObject({ on: true, width: 1, every: 10 });
  });

  it("stay off when switched off", () => {
    expect(lookOptions({ "grid.horz": false, "grid.horzWidth": 3 }, palette).grid.horz.on).toBe(false);
  });

  it("keep apart however small the chosen step is", () => {
    expect(spacing(0, 2, 50)).toBe(50);   // chosen by the chart: about 50 px of price
    expect(spacing(100, 2, 50)).toBe(100);
    expect(spacing(1, 0.1, 50) * 0.1).toBeGreaterThanOrEqual(4);
    expect(spacing(5, 0, 50)).toBe(0);
    expect(dashes(0, 2)).toEqual([]);
    expect(dashes(2, 2)).toEqual([4, 4]);
  });
});
