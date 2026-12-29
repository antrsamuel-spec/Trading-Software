import { describe, expect, it } from "vitest";
import { chunkDays, joinOlder, shifted } from "./chart/older";

const bars = (...t: number[]) => t.map((time) => ({ time }));

describe("older candles", () => {
  it("asks for about two thousand candles at a time, within what one request may", () => {
    expect([chunkDays("1m"), chunkDays("5m"), chunkDays("1h"), chunkDays("1d"), chunkDays("1M"), chunkDays("7m")]).toEqual([2, 7, 84, 730, 730, 10]);
  });

  it("puts older candles in front, each time once", () => {
    expect(joinOlder(bars(1, 2, 3), bars(3, 4)).map((b) => b.time)).toEqual([1, 2, 3, 4]);
    expect(joinOlder(bars(1), bars(3, 4)).map((b) => b.time)).toEqual([1, 3, 4]);
    expect(joinOlder([], bars(3)).map((b) => b.time)).toEqual([3]);
  });

  it("knows how far the picture has to move so that it stays still", () => {
    expect(shifted(3, bars(1, 2, 3, 4))).toBe(2);
    expect(shifted(3, bars(3, 4))).toBe(0);
    expect(shifted(3, bars(5, 6))).toBe(0);
    expect(shifted(undefined, bars(1))).toBe(0);
  });
});
