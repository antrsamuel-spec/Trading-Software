import { describe, expect, it } from "vitest";

import type { BandsHeatmap, BookHeatmap } from "./api";
import { heatCells, heatColor, heatScale, typicalPrice } from "./chart/heatmapLayer";
import { heatmapStart } from "./components/HeatmapPanel";

const base = { symbol: "BTC", interval: "5m", window: { start: "", end: "" }, unit: "USD" as const, warnings: [], notes: [] };

describe("liquidity heatmap (D-096)", () => {
  it("turns book rows into price rectangles, bids negative", () => {
    const r: BookHeatmap = { ...base, source: "book", row_size: 10, cells: { t: [300, 300], k: [5900, 5901], v: [-1000, 500] },
      bar_minutes: { 300: 5 }, recorded: { first: 300, last: 540, minutes: 5, retention_days: 7 } };
    const cells = heatCells(r, []);
    expect(cells).toEqual([
      { t: 300, p0: 59000, p1: 59010, usd: 1000, side: "bid", density: 100 },
      { t: 300, p0: 59010, p1: 59020, usd: 500, side: "ask", density: 50 },
    ]);
  });

  it("places archive bands around each bar's typical price and skips bars it does not have", () => {
    const bars = [{ time: 0, high: 110, low: 90, close: 100 }];
    expect(typicalPrice(bars[0]!)).toBe(100);
    const r: BandsHeatmap = { ...base, source: "bands", pending_days: 0, days_shown: 1,
      cells: { t: [0, 0, 600], lo: [-1, 0.2, 0], hi: [-0.2, 1, 0.2], v: [80, 40, 10] } };
    const cells = heatCells(r, bars);
    expect(cells).toHaveLength(2);
    expect(cells[0]).toMatchObject({ side: "bid", usd: 80 });
    expect(cells[0]!.p0).toBeCloseTo(99);
    expect(cells[0]!.p1).toBeCloseTo(99.8);
    expect(cells[0]!.density).toBeCloseTo(100);
    expect(cells[1]).toMatchObject({ side: "ask" });
    expect(cells[1]!.density).toBeCloseTo(50);
  });

  it("scales colour by a high percentile so one outlier does not wash out the rest", () => {
    const cells = Array.from({ length: 100 }, (_, i) => ({ t: 0, p0: 0, p1: 1, usd: 1, side: "bid" as const, density: i === 99 ? 1e6 : 10 }));
    expect(heatScale(cells)).toBe(10);
    expect(heatScale([])).toBe(1);
  });

  it("colours from faint to strong and clamps", () => {
    expect(heatColor(-1)).toBe(heatColor(0));
    expect(heatColor(2)).toBe(heatColor(1));
    expect(heatColor(0)).toMatch(/0\.04\)$/);
    expect(heatColor(1)).toMatch(/0\.45\)$/);
  });

  it("asks for whole UTC days, so a new bar does not reload the heatmap", () => {
    expect(heatmapStart([])).toBeNull();
    expect(heatmapStart([{ time: 86_400 * 3 + 4000 }])).toBe(new Date(86_400 * 3 * 1000).toISOString());
  });
});
