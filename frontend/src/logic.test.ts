import { describe, expect, it } from "vitest";

import { errorMessage } from "./api";
import { rollMarkers } from "./chart/markers";
import { sessionRuns } from "./chart/sessionShade";
import { formatFull, formatTick, money, parseNumberList, percent, pricePrecision } from "./format";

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

describe("error messages", () => {
  it("reads our own errors and FastAPI validation errors", () => {
    expect(errorMessage({ message: "fast must be smaller than slow" }, 400)).toBe("fast must be smaller than slow");
    expect(errorMessage({ detail: [{ loc: ["body", "days"], msg: "too big" }] }, 422)).toBe("days: too big");
    expect(errorMessage(null, 500)).toBe("Request failed (HTTP 500)");
  });
});
