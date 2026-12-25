import { describe, expect, it } from "vitest";

import { between, bodyOf, dense, frameOf, heightAt, place, START, type Relief } from "./chart/relief";

const relief = (values: (number | null)[][], more: Partial<Relief> = {}): Relief => ({ values, scale: "one", smooth: 1, cap: 1, ...more });

describe("surfaces in three dimensions (D-144)", () => {
  it("puts the lowest value on the floor and the highest at the top", () => {
    const r = relief([[1, 2], [3, 5]]), b = bodyOf(r)!;
    expect([b.z(1), b.z(5), b.low, b.high, b.index.length]).toEqual([-0.475, 0.475, 1, 5, 6]);
    [[0, 0, -0.475], [1, 1, 0.475], [9, 9, 0.475]].forEach(([row, column, z]) => expect(heightAt(b, row!, column!)).toBeCloseTo(z!, 6));
    expect(heightAt(b, 0, 0.5)).toBeCloseTo((b.z(1) + b.z(2)) / 2, 6);
  });
  it("keeps zero in the middle when a surface has two signs", () => {
    const b = bodyOf(relief([[-4, 0], [2, 1]], { scale: "two" }))!;
    expect([b.z(0), b.z(-4), b.z(4), b.z(2)]).toEqual([0, -0.475, 0.475, 0.2375]);
  });
  it("cuts off rare peaks, leaves holes open, and refuses what is no surface", () => {
    const flat = Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_, c) => (r === 5 && c === 5 ? 1000 : r + c))), b = bodyOf(relief(flat, { cap: 0.98 }))!;
    expect(b.high).toBeLessThan(20);
    expect(b.z(1000)).toBe(0.475);
    const hole = relief([[1, 2, 3], [1, null, 3], [1, 2, 3]]), h = bodyOf(hole)!;
    expect([h.index.length, heightAt(h, 1, 1)]).toEqual([0, null]);
    expect([bodyOf(relief([[1, 2]])), bodyOf(relief([[null, null], [null, 1]]))]).toEqual([null, null]);
  });
  it("rounds ridges between rows and still passes through every value", () => {
    const r = relief([[0, 0], [1, 1], [0, 0]], { smooth: 4 }), b = bodyOf(r)!;
    expect(b.mesh.length / 9).toBe(9 * 2);
    expect(heightAt(b, 1, 0.3)).toBeCloseTo(0.475, 6);
    // A quarter of the way up a straight slope is 25 %, a rounded one is lower there.
    expect((heightAt(b, 0.25, 0)! + 0.475) / 0.95).toBeCloseTo(0.15625, 6);
  });
  it("places columns by their position and shows near things larger", () => {
    const b = bodyOf(relief([[1, 2, 3], [1, 2, 4]], { across: [0, 1, 10] }))!, f = frameOf(600, 360);
    expect(b.x.map((v) => Number(v.toFixed(3)))).toEqual([-0.5, -0.4, 0.5]);
    expect(between(b.x, 1.5)).toBeCloseTo(0.05, 12);
    const v = { ...START, turn: 0 }, near = place(0.5, -0.5, 0, v, f).x - place(-0.5, -0.5, 0, v, f).x, far = place(0.5, 0.5, 0, v, f).x - place(-0.5, 0.5, 0, v, f).x;
    expect(near).toBeGreaterThan(far);
    expect(place(0.5, 0, 0, { ...v, zoom: 2 }, f).x - 300).toBeCloseTo(2 * (place(0.5, 0, 0, v, f).x - 300), 9);
  });
  it("follows the triangles as they are drawn, so that a line on the surface is not swallowed by a fold", () => {
    const fold = bodyOf({ values: [[0, 1], [1, 0]], scale: "one", smooth: 1, cap: 1 })!;
    expect(heightAt(fold, 0.5, 0.5)).toBeCloseTo(fold.z(1), 6);
    expect(heightAt(fold, 0.25, 0.25)).toBeCloseTo((fold.z(0) + fold.z(1)) / 2, 6);
    const line = dense(fold, [{ row: 0, column: 0 }, { row: 1, column: 1 }]);
    expect([line.length, line[3]]).toEqual([7, { row: 0.5, column: 0.5 }]);
    expect(dense(fold, [{ row: 0, column: 0 }])).toHaveLength(1);
  });
});
