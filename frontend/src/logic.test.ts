import { describe, expect, it } from "vitest";

import { errorMessage, type FootprintBar } from "./api";
import { buildGrid, cellColor, compact } from "./footprintGrid";
import { rollMarkers } from "./chart/markers";
import { sessionRuns } from "./chart/sessionShade";
import { formatFull, formatTick, money, parseNumberList, percent, pricePrecision } from "./format";
import { palette, rgb } from "./theme";

describe("time formatting", () => {
  it("shows Chicago winter time as CST", () => {
    // 2026-01-14 15:00 UTC is 09:00 in Chicago (UTC-6).
    expect(formatFull(Date.UTC(2026, 0, 14, 15, 0) / 1000, "America/Chicago")).toBe("2026-01-14 09:00 CST");
  });
  it("shows Chicago summer time as CDT", () => {
    expect(formatFull(Date.UTC(2026, 6, 15, 13, 30) / 1000, "America/Chicago")).toBe("2026-07-15 08:30 CDT");
  });
  it("keeps UTC as UTC", () => {
    expect(formatFull(Date.UTC(2026, 0, 14, 15, 0) / 1000, "UTC")).toBe("2026-01-14 15:00 UTC");
  });
  it("labels the repeated autumn hour distinctly", () => {
    // 2026-11-01: 01:30 CDT (06:30 UTC) and 01:30 CST (07:30 UTC) are different instants.
    const first = formatFull(Date.UTC(2026, 10, 1, 6, 30) / 1000, "America/Chicago");
    const second = formatFull(Date.UTC(2026, 10, 1, 7, 30) / 1000, "America/Chicago");
    expect(first).toBe("2026-11-01 01:30 CDT");
    expect(second).toBe("2026-11-01 01:30 CST");
  });
  it("formats axis ticks by type", () => {
    const t = Date.UTC(2026, 0, 14, 15, 0) / 1000;
    expect(formatTick(t, 0, "UTC")).toBe("2026");
    expect(formatTick(Date.UTC(2026, 11, 1) / 1000, 1, "America/Chicago")).toBe("Dec");
    expect(formatTick(Date.UTC(2027, 0, 1) / 1000, 0, "America/Chicago")).toBe("2027");
    expect(formatTick(t, 3, "America/Chicago")).toBe("09:00");
  });
});

describe("number formatting", () => {
  it("formats money, percent and missing values", () => {
    expect(money(-1234.5)).toBe("-$1,234.50");
    expect(money(null)).toBe("n/a");
    expect(percent(12.345)).toBe("12.3%");
  });
  it("derives price precision from tick size", () => {
    expect(pricePrecision(0.25)).toBe(2);
    expect(pricePrecision(0.1)).toBe(1);
    expect(pricePrecision(1)).toBe(0);
  });
  it("parses parameter lists and rejects junk", () => {
    expect(parseNumberList("3, 5,8 ")).toEqual([3, 5, 8]);
    expect(() => parseNumberList("3, x")).toThrow("Not a number: x");
  });
});

describe("session shading runs", () => {
  it("groups consecutive non-RTH bars", () => {
    const s = (session: string) => ({ session });
    expect(sessionRuns([s("eth"), s("eth"), s("rth"), s("closed"), s("rth"), s("eth")])).toEqual([
      [0, 1],
      [3, 3],
      [5, 5],
    ]);
    expect(sessionRuns([])).toEqual([]);
  });
});

describe("roll markers", () => {
  it("places a Yahoo roll on the first bar at or after it", () => {
    const times = [100, 200, 300];
    const markers = rollMarkers(times, [], [
      {
        provider_symbol: "ES=F",
        first_bar_utc: new Date(150 * 1000).toISOString(),
        from_contract: "ESU26",
        to_contract: "ESZ26",
        approx_gap_points: 67.5,
        evidence: "",
      },
    ]);
    expect(markers).toHaveLength(1);
    expect(markers[0]?.time).toBe(200);
    expect(markers[0]?.text).toContain("NOT a real move");
  });
});

describe("footprint grid", () => {
  const bar = (time: number, poc: number, levels: [number, number, number][]): FootprintBar => ({
    time, open: 0, high: 0, low: 0, close: 0, volume: 0, bid: 0, ask: 0, unknown: 0, delta: 0,
    cumulative_delta: 0, poc, trades: 0, complete: true, exact: true,
    levels: levels.map(([price, bid, ask]) => ({ price, bid, ask, unknown: 0, delta: ask - bid, total: bid + ask })),
  });

  it("puts bars on one shared price axis, highest first, with gaps where a bar didn't trade", () => {
    const grid = buildGrid([bar(1, 100, [[110, 0, 1], [100, 2, 1]]), bar(2, 90, [[100, 1, 0], [90, 3, 3]])]);
    expect(grid.prices).toEqual([110, 100, 90]);
    expect(grid.cells[0]![1]).toBeNull();
    expect(grid.cells[1]![0]).toMatchObject({ bid: 2, ask: 1, delta: -1, isPoc: true });
    expect(grid.maxTotal).toBe(6);
  });

  it("colours buyers green, sellers red, balance grey", () => {
    expect(cellColor({ bid: 0, ask: 5, total: 5, delta: 5, isPoc: false }, 5)).toContain(rgb(palette.up));
    expect(cellColor({ bid: 5, ask: 0, total: 5, delta: -5, isPoc: false }, 5)).toContain(rgb(palette.down));
    expect(cellColor({ bid: 5, ask: 5, total: 10, delta: 0, isPoc: false }, 10)).toContain(rgb(palette.neutral));
  });

  it("formats volumes compactly", () => {
    expect([compact(0.5), compact(12.34), compact(1234), compact(25_000), compact(0)]).toEqual(["0.5", "12.3", "1.2k", "25k", "0"]);
  });
});

describe("error messages", () => {
  it("reads our own errors and FastAPI validation errors", () => {
    expect(errorMessage({ message: "fast must be smaller than slow" }, 400)).toBe("fast must be smaller than slow");
    expect(errorMessage({ detail: [{ loc: ["body", "days"], msg: "too big" }] }, 422)).toBe("days: too big");
    expect(errorMessage(null, 500)).toBe("Request failed (HTTP 500)");
  });
});
