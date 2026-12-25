import type { Mutable, TimeScalePoint, UTCTimestamp } from "lightweight-charts";
import { describe, expect, it } from "vitest";

import { ZoneTime } from "./chart/zoneTime";
import type { Zone } from "./format";

const HOUR = 3600, DAY_MARK = 50, MONTH_MARK = 60, YEAR_MARK = 70;
/** The points of a chart with one candle every `step` seconds. */
function points(scale: ZoneTime, from: number, count: number, step: number): Mutable<TimeScalePoint>[] {
  return Array.from({ length: count }, (_, k) => ({ time: scale.convertHorzItemToInternal((from + k * step) as UTCTimestamp), originalTime: from + k * step, timeWeight: 0 as TimeScalePoint["timeWeight"] }));
}
/** When days begin on an hourly chart, in world time. */
function days(zone: Zone, from: number, count: number, step = HOUR): string[] {
  const scale = new ZoneTime(zone), p = points(scale, from, count, step);
  scale.fillWeightsForPoints(p, 0);
  return p.filter((x) => x.timeWeight >= DAY_MARK).map((x) => new Date((x.originalTime as number) * 1000).toISOString().slice(0, 16));
}

describe("days of a time zone on the charts (F-102)", () => {
  const start = Date.UTC(2026, 11, 23, 1) / 1000;
  it("begin at midnight there", () => {
    expect(days("UTC", start, 48)).toEqual(["2026-12-24T00:00", "2026-12-25T00:00"]);
    expect(days("America/Chicago", start, 48)).toEqual(["2026-12-23T06:00", "2026-12-24T06:00"]);
    expect(days("America/New_York", start, 48)).toEqual(["2026-12-23T05:00", "2026-12-24T05:00"]);
  });
  it("follow the clocks when they change", () => {
    expect(days("America/New_York", Date.UTC(2026, 2, 7, 12) / 1000, 60)).toEqual(["2026-03-08T05:00", "2026-03-09T04:00"]);
  });
  it("begin with the first candle after midnight when none starts at midnight", () => {
    expect(days("America/Chicago", start - HOUR, 12, 4 * HOUR)).toEqual(["2026-12-23T08:00", "2026-12-24T08:00"]);
  });
  it("months and years too; daily candles stay days in world time", () => {
    const scale = new ZoneTime("America/Chicago"), hourly = points(scale, Date.UTC(2026, 11, 31, 1) / 1000, 48, HOUR);
    scale.fillWeightsForPoints(hourly, 0);
    expect(hourly.filter((x) => x.timeWeight === YEAR_MARK).map((x) => x.originalTime)).toEqual([Date.UTC(2027, 0, 1, 6) / 1000]);
    const daily = points(scale, Date.UTC(2026, 10, 28) / 1000, 6, 24 * HOUR);
    scale.fillWeightsForPoints(daily, 0);
    expect(daily.map((x) => x.timeWeight)).toEqual([DAY_MARK, DAY_MARK, DAY_MARK, MONTH_MARK, DAY_MARK, DAY_MARK]);
  });
  it("gives a new candle the same weight as counting everything again", () => {
    const scale = new ZoneTime("America/Chicago"), all = points(scale, start, 30, HOUR), live = points(scale, start, 29, HOUR);
    scale.fillWeightsForPoints(all, 0);
    scale.fillWeightsForPoints(live, 0);
    live.push(points(scale, start + 29 * HOUR, 1, HOUR)[0]!);
    scale.fillWeightsForPoints(live, 29);
    expect(live.map((x) => x.timeWeight)).toEqual(all.map((x) => x.timeWeight));
  });
});
