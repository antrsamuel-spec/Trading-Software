/** Floating windows (W2, D-178): opening, stacking, moving, resizing, snapping and docking. */
import { afterEach, describe, expect, it, vi } from "vitest";

import { cleanWorkspace, defaultCell } from "./chart/layouts";
import { dock, moveFloat, openFloat, raise, snapRect, stretchFloat, undock, type Float } from "./chart/windows";
import { fills } from "./chart/tiles";

const defaults = Array.from({ length: 8 }, () => defaultCell({ symbol: "BTC", interval: "5m", source: "x", days: 5 }));
const inside = (f: Float) => f.x >= 0 && f.y >= 0 && f.x + f.w <= 1.0001 && f.y + f.h <= 1.0001;

describe("floating windows", () => {
  it("open one beside the other, inside the screen, the newest on top", () => {
    let floats: Float[] = [];
    for (let c = 0; c < 8; c++) floats = openFloat(floats, c);
    expect(floats.map((f) => f.cell)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(floats.every(inside)).toBe(true);
    expect([floats[1]!.x, floats[1]!.y]).not.toEqual([floats[0]!.x, floats[0]!.y]);
    expect(raise(floats, 2).map((f) => f.cell)).toEqual([0, 1, 3, 4, 5, 6, 7, 2]);
  });

  it("move and resize without leaving the screen or becoming too small", () => {
    const f: Float = { cell: 0, x: 0.2, y: 0.2, w: 0.5, h: 0.5 };
    expect(moveFloat(f, 9, -9)).toMatchObject({ x: 0.5, y: 0, w: 0.5, h: 0.5 });
    expect(stretchFloat(f, "se", 0.9, 0.95)).toMatchObject({ x: 0.2, y: 0.2, w: 0.7, h: 0.75 });
    const small = stretchFloat(f, "nw", 1, 1);
    expect(small.w).toBeCloseTo(0.2); expect(small.h).toBeCloseTo(0.2);
    expect([small.x + small.w, small.y + small.h]).toEqual([0.7, 0.7]);   // the other corner stays
    expect(inside(stretchFloat(f, "w", -3, 0))).toBe(true);
  });

  it("snap to halves, quarters and the whole screen at its edges, and nowhere else", () => {
    const rim = { x: 0.02, y: 0.03 };
    expect(snapRect(0.005, 0.5, rim)).toEqual({ x: 0, y: 0, w: 0.5, h: 1 });
    expect(snapRect(0.995, 0.5, rim)).toEqual({ x: 0.5, y: 0, w: 0.5, h: 1 });
    expect(snapRect(0.5, 0.01, rim)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
    expect(snapRect(0.5, 0.99, rim)).toEqual({ x: 0, y: 0.5, w: 1, h: 0.5 });
    expect(snapRect(0.99, 0.99, rim)).toEqual({ x: 0.5, y: 0.5, w: 0.5, h: 0.5 });
    expect(snapRect(0.5, 0.5, rim)).toBeNull();
  });

  it("dock into the tiled area and float out of it again", () => {
    const one = dock([], openFloat([], 0), 0, 2);
    expect([one.tiles.map((t) => t.cell), one.floats]).toEqual([[0], []]);
    const two = dock(one.tiles, openFloat([], 3), 3, 2);
    expect(fills(two.tiles) && two.tiles.length).toBe(2);
    const back = undock(two.tiles, [], 3);
    expect([back.tiles.map((t) => t.cell), back.floats.map((f) => f.cell)]).toEqual([[0], [3]]);
    expect(fills(back.tiles)).toBe(true);
  });

  it("are kept with the arrangement, and junk is dropped", () => {
    const w = cleanWorkspace({ layout: "custom", tiles: [], floats: [{ cell: 0, x: 0.1, y: 0.1, w: 0.5, h: 0.5 }] }, defaults);
    expect([w.tiles, w.floats.map((f) => f.cell)]).toEqual([[], [0]]);
    const bad = cleanWorkspace({ layout: "custom", tiles: [], floats: [{ cell: 0, x: 5, y: -1, w: 0.01, h: 7 }, { cell: 0, x: 0, y: 0, w: 1, h: 1 }, { cell: 99 }, "no"] }, defaults);
    expect(bad.floats).toHaveLength(1);
    expect(inside(bad.floats[0]!)).toBe(true);
    expect(cleanWorkspace({ layout: "1" }, defaults).floats).toEqual([]);
    // A window shown alone stays so if it floats.
    expect(cleanWorkspace({ tiles: [], floats: [{ cell: 0, x: 0, y: 0, w: 0.5, h: 0.5 }], maximized: 0 }, defaults).maximized).toBe(0);
  });
});

describe("the Terminal's floating panels", () => {
  const fresh = async () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } });
    const store = await import("./terminal/store");
    store.resetTerminalStore();
    return store;
  };
  afterEach(() => vi.unstubAllGlobals());

  it("open floating, from a button or a command, and close again", async () => {
    const t = await fresh();
    t.runIn(t.terminal().active, { symbol: "ETH", fn: null, arg: "" });
    expect([t.terminal().tiles.length, t.terminal().floats.length]).toEqual([0, 1]);
    t.openWindow("HELP");
    expect(t.terminal().floats).toHaveLength(2);
    expect(t.terminal().active).toBe(t.terminal().floats[1]!.cell);
    for (const f of [...t.terminal().floats]) t.closePanel(f.cell);
    expect([t.terminal().tiles, t.terminal().floats]).toEqual([[], []]);
  });

  it("dock, float again, and are kept and saved in views", async () => {
    const t = await fresh();
    t.openWindow("HELP"); t.openWindow("HELP");
    const [a, b] = t.terminal().floats.map((f) => f.cell) as [number, number];
    t.floatPanel(a, 2);
    expect([t.terminal().tiles.map((x) => x.cell), t.terminal().floats.map((x) => x.cell)]).toEqual([[a], [b]]);
    t.saveView("mine");
    t.setLayout("4");
    expect(t.terminal().floats).toEqual([]);
    t.openView("mine");
    expect(t.terminal().floats.map((x) => x.cell)).toEqual([b]);
    expect(t.cleanTerminal(JSON.parse(JSON.stringify(t.terminal()))).floats.map((x) => x.cell)).toEqual([b]);
    t.floatPanel(a, 2);
    expect(t.terminal().tiles).toEqual([]);
    expect(t.terminal().floats).toHaveLength(2);
  });
});
