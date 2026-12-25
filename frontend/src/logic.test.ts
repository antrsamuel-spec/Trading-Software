import type { BarPrice } from "lightweight-charts";
import { describe, expect, it } from "vitest";

import { errorMessage, type FootprintBar } from "./api";
import { buildGrid, cellColor, compact, imbalances, mergeFactor, mergeRows, tight } from "./footprintGrid";
import { rollMarkers } from "./chart/markers";
import { sessionRuns } from "./chart/sessionShade";
import { formatClock, formatFull, formatTick, grouped, money, parseNumberList, percent, pricePrecision, valueFormat, zoneClock } from "./format";
import { palette, rgb } from "./theme";

describe("time formatting", () => {
  it("keeps zones, kinds of text, summer and winter apart", () => {
    const t = Date.UTC(2026, 11, 25, 5, 30, 7) / 1000, zones = ["America/Chicago", "America/New_York", "UTC"] as const, noon = (month: number) => Date.UTC(2026, month, 1, 12) / 1000;
    for (let again = 0; again < 2; again++) {
      expect(zones.map((z) => formatFull(t, z))).toEqual(["2026-12-24 23:30 CST", "2026-12-25 00:30 EST", "2026-12-25 05:30 UTC"]);
      expect(zones.map((z) => [formatClock(t, z), formatClock(t, z, false), formatTick(t, 2, z), formatTick(t, 0, z)].join(" "))).toEqual(["23:30:07 23:30 Dec 24 2026", "00:30:07 00:30 Dec 25 2026", "05:30:07 05:30 Dec 25 2026"]);
      expect([6, 0].map((m) => formatFull(noon(m), "America/Chicago"))).toEqual(["2026-07-01 07:00 CDT", "2026-01-01 06:00 CST"]);
    }
  });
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
  it("names a daily candle after its own day in every zone, and a shorter one after the day of the zone (F-102)", () => {
    expect(formatTick(Date.UTC(2026, 11, 24) / 1000, 2, "America/Chicago")).toBe("Dec 24");
    expect(formatTick(Date.UTC(2026, 11, 24, 6) / 1000, 2, "America/Chicago")).toBe("Dec 24");
    expect(formatTick(Date.UTC(2026, 11, 24, 5) / 1000, 2, "America/Chicago")).toBe("Dec 23");
  });
  it("rounds whole numbers on a chart instead of cutting them off (F-109)", () => {
    const f = valueFormat(0), write = (v: number) => (f.type === "custom" ? f.formatter(v as BarPrice) : "");
    expect([3.7, 48.9, -4652.6, -0.2, 0, 12_000].map(write)).toEqual(["4", "49", "−4653", "0", "0", "12000"]);
    expect(valueFormat(2)).toEqual({ type: "price", precision: 2, minMove: 0.01 });
  });
  it("knows the clock of a zone on both sides of a change", () => {
    const ny = zoneClock("America/New_York"), hours = (y: number, m: number, d: number, h: number) => ny(Date.UTC(y, m, d, h) / 1000) / 3600;
    expect([hours(2026, 2, 8, 6), hours(2026, 2, 8, 7), hours(2026, 10, 1, 5), hours(2026, 10, 1, 6)]).toEqual([-5, -4, -4, -5]);
    expect(zoneClock("UTC")(1_700_000_000)).toBe(0);
  });
});

describe("number formatting", () => {
  it("groups thousands like the browser's own function, with formatters that are made once", () => {
    for (const v of [0, -0.4, 42_793.1, 1e9 + 0.5, 0.0034567, -12_345.678]) for (const d of [0, 1, 2, 5, 7]) {
      expect(grouped(v, d)).toBe(v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
      expect(grouped(v, 0, d)).toBe(v.toLocaleString("en-US", { maximumFractionDigits: d }));
    }
  });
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

  it("has a shorter form for narrow cells (D-139)", () => {
    expect([tight(0.04), tight(0.5), tight(3), tight(3.46), tight(12.34), tight(345.6), tight(1234), tight(0), tight(-12.3)])
      .toEqual([".04", ".5", "3", "3.5", "12", "346", "1.2k", "0", "-12"]);
  });

  it("combines rows only as far as needed to make them tall enough", () => {
    expect([mergeFactor(14, 12), mergeFactor(7, 12), mergeFactor(3, 12), mergeFactor(1, 12), mergeFactor(0.1, 12)]).toEqual([1, 2, 5, 20, 200]);
  });

  const lv = (price: number, bid: number, ask: number) => ({ price, bid, ask, unknown: 0, delta: ask - bid, total: bid + ask });
  const fpBar = { time: 0, open: 100, high: 140, low: 100, close: 130, volume: 0, bid: 0, ask: 0, unknown: 0, delta: 0, cumulative_delta: 0,
    poc: 130, trades: 1, complete: true, exact: true, levels: [lv(130, 1, 9), lv(120, 2, 2), lv(110, 7, 1), lv(100, 1, 1)] } satisfies FootprintBar;

  it("merges rows without losing volume and recomputes the point of control", () => {
    const merged = mergeRows(fpBar, 20);
    expect(merged.levels.map((l) => [l.price, l.bid, l.ask, l.delta, l.total])).toEqual([[120, 3, 11, 8, 14], [100, 8, 2, -6, 10]]);
    expect(merged.poc).toBe(120);
    expect(mergeRows(fpBar, 10).poc).toBe(130);
  });

  it("finds diagonal imbalances like the engine (D-058)", () => {
    // 130: bought 9 vs sold 2 one row lower -> buy; 110: sold 7 vs bought 2 one row higher -> sell.
    expect(imbalances(fpBar.levels, 10)).toEqual([{ buy: true, sell: false }, { buy: false, sell: false }, { buy: false, sell: true }, { buy: false, sell: false }]);
  });
});

describe("error messages", () => {
  it("reads our own errors and FastAPI validation errors", () => {
    expect(errorMessage({ message: "fast must be smaller than slow" }, 400)).toBe("fast must be smaller than slow");
    expect(errorMessage({ detail: [{ loc: ["body", "days"], msg: "too big" }] }, 422)).toBe("days: too big");
    expect(errorMessage(null, 500)).toBe("Request failed (HTTP 500)");
  });
});
