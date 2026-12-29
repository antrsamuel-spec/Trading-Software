import { describe, expect, it } from "vitest";
import { nextStart, secondsOf, startOf, typedInterval } from "./chart/intervals";

const at = (iso: string) => Date.parse(iso) / 1000;

describe("typed timeframes", () => {
  it("reads what a person types and writes it one way", () => {
    expect(["7", "7m", "90M ", "8H", "120m", "60", "d", "1d", "w", "1W", "M", "1M", "1440m"].map((x) => typedInterval(x)))
      .toEqual(["7m", "7m", null, "8h", "2h", "1h", "1d", "1d", "1w", "1w", "1M", "1M", "1d"]);
    expect(["", "0", "2d", "25h", "x", "1.5h", "3M"].map((x) => typedInterval(x))).toEqual([null, null, null, null, null, null, null]);
    expect(typedInterval("90m")).toBe("90m");
  });

  it("knows where a candle starts and where the next one does", () => {
    expect(startOf(at("2026-09-10T13:05:00Z"), "1w")).toBe(at("2026-09-07T00:00:00Z"));   // a Thursday: its Monday
    expect(startOf(at("2026-02-28T23:00:00Z"), "1M")).toBe(at("2026-02-01T00:00:00Z"));
    expect(nextStart(at("2026-02-01T00:00:00Z"), "1M")).toBe(at("2026-03-01T00:00:00Z"));
    expect(startOf(at("2026-09-07T23:59:00Z"), "7m")).toBe(at("2026-09-07T23:55:00Z"));
    expect(nextStart(at("2026-09-07T23:55:00Z"), "7m")).toBe(at("2026-09-08T00:00:00Z"));  // a new day starts again
    expect(nextStart(at("2026-09-07T00:00:00Z"), "4h")).toBe(at("2026-09-07T04:00:00Z"));
    expect([secondsOf("7m"), secondsOf("8h"), secondsOf("1w"), secondsOf("1M"), secondsOf("nope")]).toEqual([420, 28800, 604800, 2678400, undefined]);
  });
});
