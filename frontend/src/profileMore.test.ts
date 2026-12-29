import { describe, expect, it } from "vitest";
import { developingPoc, lowRows, profileOf, profileRows, spreadByPrice } from "./chart/volumeProfile";

const bar = (time: number, low: number, high: number, volume: number) => ({ time, low, high, volume });
const DAY = 86_400;

describe("volume profile: the rest of item 20", () => {
  it("adds up several days into one composite", () => {
    const bars = [bar(0, 10, 11, 1), bar(DAY, 10, 11, 2), bar(2 * DAY, 10, 11, 4), bar(2 * DAY + 60, 10, 11, 8)];
    const set = { range: 4, days: 2, rows: 20, area: 70 };
    expect(profileOf(bars, set, null).used).toBe(3);
  });

  it("splits each row into bought and sold where every candle says how much was bought", () => {
    const bars = [bar(0, 10, 12, 8), bar(60, 12, 14, 4)];
    const bought = new Map([[0, 0.75], [60, 0]]);
    const p = spreadByPrice(bars, 4, undefined, 0, (t) => bought.get(t))!;
    expect(p.buy!.reduce((a, b) => a + b, 0)).toBeCloseTo(6);
    expect(p.volume.reduce((a, b) => a + b, 0)).toBeCloseTo(12);
    expect(spreadByPrice(bars, 4, undefined, 0, (t) => (t === 0 ? 0.5 : undefined))!.buy).toBeUndefined();   // never a guess
    const rows = profileRows(p, 1);
    expect(rows.reduce((a, r) => a + (r.buy ?? 0), 0)).toBeCloseTo(6);
  });

  it("finds the thin places between busy prices", () => {
    const rows = profileRows({ first: 0, step: 1, volume: [1, 20, 22, 2, 19, 21, 1] }, 1);
    expect(lowRows(rows).map((r) => r.from)).toEqual([3]);
  });

  it("follows the busiest price as the day goes on, and starts again with each day", () => {
    const bars = [bar(0, 100, 100.04, 5), bar(60, 101, 101.04, 3), bar(120, 101, 101.04, 3), bar(DAY, 99, 99.04, 1)];
    const line = developingPoc(bars, "day");
    expect(line.map((v) => Math.round(v!))).toEqual([100, 100, 101, 99]);
  });
});
