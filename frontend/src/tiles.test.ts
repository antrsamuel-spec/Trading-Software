import { describe, expect, it } from "vitest";

import { LAYOUT_PRESETS } from "./chart/layouts";
import { addTile, borderOf, borders, cleanTiles, dropAt, dropTile, evenTiles, fills, MIN_H, MIN_W, moveBorder, neighbour, removeTile, swapTiles, tilesOf, wholeLine, type Tile } from "./chart/tiles";

const four = () => tilesOf(LAYOUT_PRESETS.find((p) => p.id === "4")!.tree);
const of = (tiles: Tile[], cell: number) => tiles.find((t) => t.cell === cell)!;
const row = (t: Tile) => [t.x, t.y, t.w, t.h].map((v) => Math.round(v * 1000) / 1000);
/** Random numbers that are the same in every run. */
const random = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

describe("free arrangement of panels (D-130)", () => {
  it("every starting layout fills the area", () => {
    for (const p of LAYOUT_PRESETS) expect(fills(tilesOf(p.tree)), p.id).toBe(true);
    for (let n = 1; n <= 12; n++) expect(fills(evenTiles(Array.from({ length: n }, (_, i) => i))), String(n)).toBe(true);
  });

  it("one panel can be resized alone: only its neighbour gives way", () => {
    const line = borderOf(four(), 0, "bottom")!;
    expect([line.before, line.after]).toEqual([[0], [2]]);
    const t = moveBorder(four(), line, 0.7);
    expect([0, 1, 2, 3].map((c) => row(of(t, c)))).toEqual([[0, 0, 0.5, 0.7], [0.5, 0, 0.5, 0.5], [0, 0.7, 0.5, 0.3], [0.5, 0.5, 0.5, 0.5]]);
    // The upright line no longer has a crossing in the middle: it is one line for all four.
    expect(borders(t).filter((b) => b.vertical)).toHaveLength(1);
    expect(moveBorder(t, borderOf(t, 0, "bottom")!, 0.505)[0]!.h).toBe(0.5);   // snaps back into line
  });

  it("the whole line can be moved together", () => {
    const t = moveBorder(four(), wholeLine(four(), borderOf(four(), 0, "bottom")!), 0.3);
    expect(of(t, 1).h).toBeCloseTo(0.3);
    expect(of(t, 3).h).toBeCloseTo(0.7);
  });

  it("a panel never gets smaller than the minimum", () => {
    expect(of(moveBorder(four(), borderOf(four(), 0, "right")!, -5), 0).w).toBeCloseTo(MIN_W);
    expect(of(moveBorder(four(), borderOf(four(), 0, "bottom")!, 5), 2).h).toBeCloseTo(MIN_H);
  });

  it("adds next to the panel in use and gives the space back when it closes", () => {
    const t = addTile(four(), 1, 4, 2);
    expect(row(of(t, 1))).toEqual([0.5, 0, 0.25, 0.5]);
    expect(row(of(t, 4))).toEqual([0.75, 0, 0.25, 0.5]);
    expect(row(of(removeTile(t, 4), 1))).toEqual([0.5, 0, 0.5, 0.5]);
    expect(of(t, 0)).toEqual(of(four(), 0));
  });

  it("many equal panels stay equal when one is added", () => {
    const t = addTile(evenTiles([0, 1, 2, 3, 4, 5]), 0, 6, 2);
    expect(fills(t)).toBe(true);
    expect(Math.min(...t.map((x) => x.w))).toBeCloseTo(1 / 3);
  });

  it("closes the middle of a pinwheel, where no neighbour fits exactly", () => {
    const wheel: Tile[] = [{ cell: 0, x: 0, y: 0, w: 0.6, h: 0.3 }, { cell: 1, x: 0.6, y: 0, w: 0.4, h: 0.7 }, { cell: 2, x: 0.3, y: 0.7, w: 0.7, h: 0.3 },
      { cell: 3, x: 0, y: 0.3, w: 0.3, h: 0.7 }, { cell: 4, x: 0.3, y: 0.3, w: 0.3, h: 0.4 }];
    expect(fills(wheel)).toBe(true);
    expect(fills(removeTile(wheel, 4))).toBe(true);
  });

  it("drops a panel in the middle, beside another, or along a side", () => {
    const rim = { x: 0.01, y: 0.02 };
    expect(dropAt(four(), 0, 0.75, 0.75, rim)).toEqual({ kind: "swap", cell: 3 });
    expect(dropAt(four(), 0, 0.53, 0.75, rim)).toEqual({ kind: "side", cell: 3, side: "left" });
    expect(dropAt(four(), 0, 0.999, 0.5, rim)).toEqual({ kind: "edge", side: "right" });
    expect(dropAt(four(), 0, 0.2, 0.2, rim)).toBeNull();
    expect(dropAt(four(), 0, 1.2, 0.2, rim)).toBeNull();
    const t = dropTile(four(), 0, { kind: "side", cell: 3, side: "left" })!;
    expect([row(of(t, 0)), row(of(t, 3)), row(of(t, 1))]).toEqual([[0.5, 0.5, 0.25, 0.5], [0.75, 0.5, 0.25, 0.5], [0, 0, 1, 0.5]]);
    expect(row(of(dropTile(four(), 0, { kind: "edge", side: "right" })!, 0))).toEqual([0.7, 0, 0.3, 1]);
  });

  it("finds neighbours for the arrow keys", () => {
    expect([neighbour(four(), 0, "right"), neighbour(four(), 0, "bottom"), neighbour(four(), 0, "left"), neighbour(four(), 3, "top")]).toEqual([1, 2, null, 1]);
  });

  it("random steps never leave a gap, an overlap or a tiny panel", () => {
    const r = random(7);
    let t = four();
    for (let i = 0; i < 60000; i++) {
      const any = t[Math.floor(r() * t.length)]!.cell, free = Array.from({ length: 12 }, (_, c) => c).filter((c) => !t.some((x) => x.cell === c)), what = r(), before = t.length;
      if (what < 0.45) {
        const lines = borders(t), line = lines[Math.floor(r() * lines.length)];
        if (line) t = moveBorder(t, r() < 0.3 ? wholeLine(t, line) : line, r());
      } else if (what < 0.6 && free.length) { t = addTile(t, any, free[0]!, 0.5 + r() * 2); expect(t.length).toBe(before + 1); }
      else if (what < 0.72 && t.length > 1) { t = removeTile(t, any); expect(t.length).toBe(before - 1); }
      else if (what < 0.95) {
        const drop = dropAt(t, any, r(), r(), { x: 0.02, y: 0.03 }), next = drop && dropTile(t, any, drop);
        if (next) { t = next; expect(t.length).toBe(before); }
      } else { const other = neighbour(t, any, "right"); if (other !== null) t = swapTiles(t, any, other); }
      if (!fills(t) || t.some((x) => t.length > 1 && (x.w < MIN_W - 0.001 || x.h < MIN_H - 0.001))) throw new Error(`step ${i} (${what}): ${JSON.stringify(t)}`);
      // Every inner side belongs to exactly one line.
      const touched = borders(t).flatMap((b) => b.before.map((c) => `${c}${b.vertical}`));
      const inner = t.reduce((n, x) => n + Number(x.x + x.w < 0.9999) + Number(x.y + x.h < 0.9999), 0);
      if (touched.length !== inner || new Set(touched).size !== inner) throw new Error(`lines at step ${i}: ${JSON.stringify(t)}`);
    }
  }, 60_000); // About three seconds; a busy computer needs longer than the usual limit of five.

  it("broken saved arrangements are refused", () => {
    expect(cleanTiles(JSON.parse(JSON.stringify(four())), 12)).toEqual(four());
    for (const bad of [null, "x", [], [{ cell: 0 }], four().slice(1), [...four(), ...four()], four().map((t) => ({ ...t, w: 1 })), [{ cell: 99, x: 0, y: 0, w: 1, h: 1 }]]) expect(cleanTiles(bad, 12)).toBeNull();
  });
});
