import { describe, expect, it } from "vitest";
import { CandleGlide, PointGlide, ScaleGlide, Spring } from "./chart/glide";

const bar = (time: number, open: number, high: number, low: number, close: number) => ({ time, open, high, low, close });

describe("fluid live candles (D-123, D-124)", () => {
  it("arrives exactly at the real candle and never shows a price that was not traded", () => {
    const g = new CandleGlide();
    g.to(bar(1, 100, 101, 99, 100));
    expect(g.step(0)).toEqual(bar(1, 100, 101, 99, 100));
    g.to(bar(1, 100, 110, 99, 108));
    for (let i = 0; i < 200; i++) {
      // The price turns around while the candle is still on its way up.
      if (i === 8) g.to(bar(1, 100, 110, 99, 100.5));
      const s = g.step(16)!;
      expect(s.close).toBeGreaterThanOrEqual(99);
      expect(s.close).toBeLessThanOrEqual(110);
      expect(s.high).toBeLessThanOrEqual(110);
      expect(s.high).toBeGreaterThanOrEqual(Math.max(s.open, s.close));
      expect(s.low).toBeLessThanOrEqual(Math.min(s.open, s.close));
    }
    expect(g.settled()).toBe(true);
    expect(g.step(16)).toEqual(bar(1, 100, 110, 99, 100.5));
  });
  it("takes the same path at every frame rate and is there after half a second", () => {
    const after = (dt: number, total: number) => { const s = new Spring(100); s.goal = 200; for (let t = 0; t < total; t += dt) s.step(dt); return s.value; };
    for (const dt of [5, 10, 20]) expect(after(dt, 200)).toBeCloseTo(after(1, 200), 6);
    expect(after(10, 500)).toBeGreaterThan(198);
  });
  it("keeps its speed when the next trade arrives: no jerk", () => {
    const s = new Spring(100);
    let before = 100, speed = 0, jerk = 0;
    for (let i = 0; i < 60; i++) {
      if (i % 8 === 0) s.goal += 1;   // a trade every 130 ms
      const v = s.step(16);
      if (i > 0) jerk = Math.max(jerk, Math.abs(v - before - speed));
      speed = v - before; before = v;
    }
    // A step that started at full speed, as before D-124, changes speed by 0.2 within one frame.
    expect(jerk).toBeLessThan(0.04);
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
  it("moves single points, and starts a new volume bar at zero", () => {
    const p = new PointGlide(), seen: number[] = [], draw = (v: number) => { seen.push(v); };
    p.to("v", 1, 50, draw, 0);
    expect(seen).toEqual([50]);
    p.to("v", 2, 8, draw, 0);
    p.step(16);
    expect(seen[1]).toBeGreaterThan(0);
    expect(seen[1]).toBeLessThan(1);
    for (let i = 0; i < 200; i++) p.step(16);
    expect(seen[seen.length - 1]).toBe(8);
    expect(p.settled()).toBe(true);
  });
  it("opens the price scale gradually, but at once under the person's hand or for another market", () => {
    const s = new ScaleGlide();
    expect(s.range(90, 110, 0, false)).toEqual({ min: 90, max: 110 });
    const soft = s.range(90, 120, 16, false);
    expect(soft.max).toBeGreaterThan(110);
    expect(soft.max).toBeLessThan(112);
    expect(s.range(90, 120, 32, true)).toEqual({ min: 90, max: 120 });
    expect(s.range(1, 2, 48, false)).toEqual({ min: 1, max: 2 });
    expect(s.moving(50)).toBe(false);
    s.range(1, 2.2, 60, false);
    expect(s.moving(70)).toBe(true);
    expect(s.moving(900)).toBe(false);
  });
});
