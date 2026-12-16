import { describe, expect, it } from "vitest";
import { CandleGlide } from "./chart/glide";

const bar = (time: number, open: number, high: number, low: number, close: number) => ({ time, open, high, low, close });

describe("gliding candles (D-123)", () => {
  it("arrives exactly at the real candle and never passes it", () => {
    const g = new CandleGlide();
    g.to(bar(1, 100, 101, 99, 100));
    expect(g.step(0)).toEqual(bar(1, 100, 101, 99, 100));
    g.to(bar(1, 100, 110, 99, 108));
    let last = 100;
    for (let i = 0; i < 120; i++) {
      const s = g.step(16)!;
      expect(s.close).toBeGreaterThanOrEqual(last);
      expect(s.close).toBeLessThanOrEqual(108);
      expect(s.high).toBeLessThanOrEqual(110);
      expect(s.high).toBeGreaterThanOrEqual(Math.max(s.open, s.close));
      last = s.close;
    }
    expect(g.settled()).toBe(true);
    expect(g.step(16)).toEqual(bar(1, 100, 110, 99, 108));
  });
  it("is nearly there after a quarter of a second, whatever the frame rate", () => {
    for (const dt of [7, 16, 33]) {
      const g = new CandleGlide();
      g.to(bar(1, 100, 100, 100, 100));
      g.to(bar(1, 100, 200, 100, 200));
      for (let t = 0; t < 250; t += dt) g.step(dt);
      expect(g.step(0)!.close).toBeGreaterThan(196);
    }
  });
  it("starts a new candle at its open, and can skip the motion", () => {
    const g = new CandleGlide();
    g.to(bar(1, 100, 101, 99, 100));
    g.to(bar(2, 100, 106, 95, 105));
    expect(g.step(0)).toEqual(bar(2, 100, 100, 100, 100));
    g.to(bar(2, 100, 106, 95, 105), true);
    expect(g.step(0)).toEqual(bar(2, 100, 106, 95, 105));
    expect(g.settled()).toBe(true);
  });
});
