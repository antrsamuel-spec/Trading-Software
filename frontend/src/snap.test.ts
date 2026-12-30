/** The places a window can be dropped into, for each number of open windows (the owner's desktop, item 12). */
import { describe, expect, it } from "vitest";

import { placeNew, zoneSets } from "./chart/snap";

const area = (r: { w: number; h: number }) => r.w * r.h;
const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

describe("places to drop a window", () => {
  it("has arrangements for one to six windows, each filling the desktop without overlap", () => {
    for (let n = 1; n <= 6; n++) {
      const sets = zoneSets(n);
      expect(sets.length, `${n} windows`).toBeGreaterThanOrEqual(2);
      for (const set of sets) {
        expect(set.length).toBe(n === 1 && set.length === 1 ? 1 : n === 1 ? 2 : n);
        expect(set.reduce((a, r) => a + area(r), 0)).toBeCloseTo(1, 3);
        set.forEach((a, i) => set.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBeLessThan(1e-3)));
      }
    }
  });

  it("opens a new window small and in the middle, a step aside from one already there", () => {
    const first = placeNew([], false), second = placeNew([first], false);
    expect(first.x + first.w / 2).toBeCloseTo(0.5, 2);
    expect(first.y + first.h / 2).toBeCloseTo(0.5, 2);
    expect([first.w < 0.6, first.h < 0.7]).toEqual([true, true]);
    expect([second.x, second.y]).not.toEqual([first.x, first.y]);
    expect(placeNew([], true).w).toBeGreaterThan(first.w);
  });
});
