import { describe, expect, it } from "vitest";

import { intervalLabel } from "./components/DataSelector";
import { START_MINUTES, autoRow, windowFor } from "./live/useFootprint";

describe("timeframes and live windows", () => {
  it("labels the daily timeframe 1D", () => {
    expect(intervalLabel("1d")).toBe("1D");
    expect(intervalLabel("4h")).toBe("4h");
  });
  it("a footprint asks for enough trades to reach the first bar on screen, at most 24 hours (D-131)", () => {
    const now = 1_000_000;
    expect(windowFor(now - 20 * 60, now)).toBe(30);
    expect(windowFor(now - 61 * 60, now)).toBe(120);
    expect(windowFor(now - 90 * 86_400, now)).toBe(1440);
    expect(Object.keys(START_MINUTES)).toEqual(["1m", "3m", "5m", "15m", "30m", "1h", "2h", "4h", "6h", "12h", "1d"]);
  });
  it("picks a row height of 1, 2 or 5 times a power of ten price steps, about ten rows per candle", () => {
    const bars = (range: number) => Array.from({ length: 60 }, () => ({ high: 100 + range, low: 100 }));
    expect(autoRow(bars(60), 0.1)).toBe(10);
    expect(autoRow(bars(2000), 0.1)).toBe(500);
    expect(autoRow(bars(0.0004), 0.0001)).toBe(0.0001);   // never below one price step
    expect(autoRow([], 0.01)).toBe(0.01);
    for (const range of [3, 17, 88, 420]) { const rows = range / autoRow(bars(range), 0.01); expect(rows).toBeGreaterThan(2.5); expect(rows).toBeLessThan(9); }
  });
});
