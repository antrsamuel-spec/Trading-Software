// The Volume profile indicator: its ranges, settings and value area (D-161).
import { describe, expect, it } from "vitest";

import { cleanParams, DEF, indicatorTitle, newIndicator } from "./chart/indicators";
import { profileRows, profileOf } from "./chart/volumeProfile";

const H = 3600, MONDAY = Date.UTC(2026, 11, 28) / 1000;   // 28 December 2026 is a Monday
const bar = (time: number, low: number, high: number, volume: number) => ({ time, low, high, volume });
/** One candle a day from the Friday before, then three on Monday. */
const bars = [bar(MONDAY - 3 * 24 * H, 100, 101, 1), bar(MONDAY - H, 110, 111, 2), bar(MONDAY, 120, 121, 4), bar(MONDAY + H, 130, 131, 8), bar(MONDAY + 2 * H, 140, 141, 16)];
const total = (v: number[]) => Math.round(v.reduce((a, b) => a + b, 0) * 1e6) / 1e6;
const of = (range: number, more: Record<string, number> = {}) => profileOf(bars, { ...cleanParams("vp", {}), range, ...more }, { from: 0.6, to: 3.4 });

describe("volume profile", () => {
  it("counts the candles of the chosen range and nothing else", () => {
    expect(total(of(0).profile!.volume)).toBe(2 + 4 + 8);              // on screen: the candles whose middle the view shows
    expect(total(of(1, { candles: 20 }).profile!.volume)).toBe(31);
    expect(total(of(2).profile!.volume)).toBe(4 + 8 + 16);             // today, from midnight UTC
    expect(total(of(3).profile!.volume)).toBe(4 + 8 + 16);             // this week, from Monday
    expect([of(2).used, of(2).partial, of(1, { candles: 20 }).used]).toEqual([3, false, 5]);
  });
  it("says so when the loaded candles do not reach back to the start of the day", () => {
    expect(profileOf(bars.slice(3), { ...cleanParams("vp", {}), range: 2 }, { from: 0, to: 9 }).partial).toBe(true);
  });
  it("takes the value area share it is given", () => {
    const p = { first: 0, step: 1, volume: [1, 2, 10, 2, 1] };
    const inside = (share: number) => profileRows(p, 1, share).filter((r) => r.area).length;
    expect([inside(0.5), inside(0.7), inside(0.95)]).toEqual([1, 2, 5]);
  });
  it("starts on the right, and so does the profile of the high volume nodes", () => {
    expect([newIndicator("vp", []).params.side, cleanParams("hvn", {}).side, cleanParams("hvn", { side: 0 }).side]).toEqual([1, 1, 0]);
    expect(cleanParams("vp", { side: 7, width: 500, area: 1 })).toMatchObject({ side: 1, width: 100, area: 50 });
    expect(indicatorTitle(newIndicator("vp", []))).toBe("Volume profile");
    expect(DEF.vp.params.filter((p) => p.choices).map((p) => p.key)).toEqual(["range", "reach", "split", "developing", "lvn", "side", "numbers", "lines"]);
  });
});
