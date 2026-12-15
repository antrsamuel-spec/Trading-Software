// Phases 35 and 36 (D-121, D-122): the floating drawing bar, the tools, clickable drawings, clear chart names.
import { beforeEach, describe, expect, it } from "vitest";

import { CHART_VIEWS, CHART_VIEW_HINTS } from "./academy/parse";
import { barLayout, clampPosition, cleanDrawBar, DEFAULT_DRAWBAR, DRAWBAR_KEY, loadDrawBar, optionsPosition, panelPosition, saveDrawBar, toggleTool } from "./chart/drawbar";
import { addDrawing, canUndo, cleanDrawings, cleanDrawStyle, clearDrawings, drawingsFor, MAX_STROKE, redoDrawing, removeDrawing, replaceDrawing,
  resetDrawingStore, selectDrawing, selectedDrawing, undoDrawing, type Drawing, type Point } from "./chart/drawings";
import { barsText, durationText, extend, FIB_LEVELS, gripsOf, hitShape, insidePolygon, percentText, pointsOf, riskReward, shapeOf, tidyPosition, withPoints,
  withRiskReward, type Prim, type ShapeContext } from "./chart/drawShapes";
import { isDrawKind, pointCount, TOOL_GROUPS, TOOLS, type DrawKind } from "./chart/drawTools";
import { shiftedCopy } from "./components/DrawingOptions";
import { STORAGE_KEYS } from "./legal/access";
import { DRAW_COLORS } from "./theme";

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  resetDrawingStore();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  };
});
const ALL = TOOLS.map((t) => t.id);
/** One pixel per second, and prices upwards from the bottom of a 400 x 300 pane. */
const ctx: ShapeContext = { width: 400, height: 300, xy: (p) => [p.time, 300 - p.price], price: (v) => String(Math.round(v * 100) / 100), bars: (a, b) => (b - a) / 60 };
const P = (time: number, price: number): Point => ({ time, price });
const make = (kind: DrawKind, ...pts: Point[]): Drawing => withPoints({ id: kind, kind, a: pts[0]! }, pts);
const texts = (prims: Prim[]) => prims.flatMap((p) => (p.t === "text" ? p.lines : []));

const spot = { left: 1, top: 1, right: 1, bottom: 1 };

describe("drawing bar settings", () => {
  it("starts with the everyday tools, upright, unfolded, in its first place", () => {
    expect(loadDrawBar()).toEqual(DEFAULT_DRAWBAR);
    for (const t of ["none", "trend", "text", "brush", "alarm", "erase"] as const) expect(DEFAULT_DRAWBAR.shown).toContain(t);
    expect(DEFAULT_DRAWBAR.shown.length).toBeLessThan(ALL.length);
  });

  it("is saved under a key listed on the storage page", () => {
    expect(STORAGE_KEYS).toContain(DRAWBAR_KEY);
    saveDrawBar({ ...DEFAULT_DRAWBAR, x: 300, y: 120, horizontal: true, shown: ["none", "trend"] });
    expect(loadDrawBar()).toEqual({ x: 300, y: 120, horizontal: true, collapsed: false, v: 2, shown: ["none", "trend"] });
  });

  it("a bar saved before the new tools gets text, brush, arrow and position once, and keeps its other choices", () => {
    expect(cleanDrawBar({ shown: ["none", "box"] }).shown).toEqual(["none", "arrow", "box", "brush", "text", "long"]);
    expect(cleanDrawBar({ v: 2, shown: ["none", "box"] }).shown).toEqual(["none", "box"]);
  });

  it("ignores unknown tools and bad values, and always keeps the cursor", () => {
    expect(cleanDrawBar({ v: 2, x: "a", y: Infinity, horizontal: 1, shown: ["laser", "box", "hline"] }))
      .toEqual({ x: null, y: null, horizontal: false, collapsed: false, v: 2, shown: ["none", "hline", "box"] });
    expect(cleanDrawBar("junk")).toEqual(DEFAULT_DRAWBAR);
    mem.set(DRAWBAR_KEY, "{not json");
    expect(loadDrawBar()).toEqual(DEFAULT_DRAWBAR);
  });

  it("shows and hides tools in the catalogue's order; the cursor cannot be hidden", () => {
    let p = toggleTool({ ...DEFAULT_DRAWBAR, shown: ALL }, "fib");
    expect(p.shown).not.toContain("fib");
    p = toggleTool(toggleTool(toggleTool(p, "none"), "box"), "fib");
    expect(p.shown).toEqual(ALL.filter((t) => t !== "box"));
  });

  it("stays reachable after the window shrinks", () => {
    expect(clampPosition(1800, 900, 40, 1200, 700)).toEqual({ x: 1160, y: 660 });
    expect(clampPosition(-500, -20, 300, 1200, 700)).toEqual({ x: -260, y: 0 });
    expect(clampPosition(100, 200, 40, 1200, 700)).toEqual({ x: 100, y: 200 });
  });

  it("the catalogue opens beside the bar and always fits in the window", () => {
    const at = (left: number, top: number, w = 40, h = 400) => ({ left, top, right: left + w, bottom: top + h });
    expect(panelPosition(at(100, 50), 600, 500, 1400, 800, false)).toEqual({ left: 146, top: 50 });
    expect(panelPosition(at(1300, 50), 600, 500, 1400, 800, false)).toEqual({ left: 694, top: 50 });
    expect(panelPosition(at(100, 600), 600, 500, 1400, 800, false).top).toBe(292);
    expect(panelPosition(at(900, 50, 400, 40), 600, 500, 1400, 800, true)).toEqual({ left: 792, top: 96 });
    expect(panelPosition(at(100, 700, 400, 40), 600, 500, 1400, 800, true).top).toBe(194);
  });
});

describe("drawing tools", () => {
  it("each has its own name, a group, how to use it, and no key is used twice", () => {
    const keys = TOOLS.map((t) => t.key.toLowerCase()).filter(Boolean);
    expect(new Set(keys).size).toBe(keys.length);
    // F (fit), digits (timeframes), / and ? are taken by other shortcuts.
    for (const k of keys) expect(["f", "/", "?", "1", "2", "3", "4", "5", "6", "7", "8", "9"]).not.toContain(k);
    expect(new Set(TOOLS.map((t) => t.name)).size).toBe(TOOLS.length);
    for (const t of TOOLS) { expect(TOOL_GROUPS).toContain(t.group); expect(t.how.length).toBeGreaterThan(5); }
  });

  it("every drawing tool is kept when saved and loaded, and has a shape that can be clicked", () => {
    const pts = [P(50, 100), P(150, 200), P(250, 120)];
    for (const t of TOOLS) {
      if (!isDrawKind(t.id)) continue;
      const d = { ...make(t.id, ...pts.slice(0, pointCount(t.id))), ...(t.text ? { text: "hello" } : {}) };
      expect(cleanDrawings({ BTC: [JSON.parse(JSON.stringify(d))] }).BTC, t.id).toEqual([d]);
      const prims = shapeOf(d, ctx);
      expect(prims.length, t.id).toBeGreaterThan(0);
      for (const p of prims) for (const [x, y] of p.t === "line" || p.t === "area" ? p.pts : [p.at]) expect(Number.isFinite(x) && Number.isFinite(y), t.id).toBe(true);
      const first = prims[0]!, on = first.t === "line" ? first.pts[0]! : first.t === "area" ? first.pts[0]! : [first.at[0] + 2, first.at[1] + 2] as [number, number];
      expect(hitShape(prims, on), t.id).not.toBeNull();
      expect(hitShape(prims, [5, 295]), t.id).toBeNull();
    }
  });

  it("drops drawings with missing points and style values that are not allowed", () => {
    expect(cleanDrawings({ BTC: [{ id: "x", kind: "channel", a: P(1, 1), b: P(2, 2) }, { id: "y", kind: "toString", a: P(1, 1) }, { id: "z", kind: "text", a: P(1, 1), text: "  " }] })).toEqual({});
    expect(cleanDrawStyle({ color: "red;", width: 99, dash: "wavy", size: 1000, locked: "yes", text: "" })).toEqual({});
    expect(cleanDrawStyle({ color: "#FF0000", width: 3, dash: "dotted", size: 24, locked: true, text: "a" }))
      .toEqual({ color: "#ff0000", width: 3, dash: "dotted", size: 24, locked: true, text: "a" });
    const long = Array.from({ length: 1000 }, (_, i) => P(i, i));
    expect(pointsOf(cleanDrawings({ BTC: [make("brush", ...long)] }).BTC![0]!)).toHaveLength(MAX_STROKE);
    for (const c of DRAW_COLORS) expect(cleanDrawStyle({ color: c }).color).toBe(c);
  });

  it("Fibonacci levels run from the end of the move (0) to its start (1)", () => {
    expect([...FIB_LEVELS]).toEqual([0, 0.236, 0.382, 0.5, 0.618, 0.786, 1]);
    const t = texts(shapeOf(make("fib", P(0, 100), P(100, 200)), ctx));
    expect(t[0]).toBe("0 (200)");
    expect(t.at(-1)).toBe("1 (100)");
    // Extension: the move of 100 repeated from the end of the pullback at 150.
    expect(texts(shapeOf(make("fibext", P(0, 100), P(50, 200), P(100, 150)), ctx))).toContain("1 (250)");
  });

  it("measurements give price change, percent, bars and time", () => {
    expect(texts(shapeOf(make("measure", P(0, 100), P(240, 105)), ctx))).toEqual(["+5 (+5.00%) · 4 bars"]);
    expect(texts(shapeOf(make("measure", P(60, 200), P(120, 190)), ctx))).toEqual(["−10 (−5.00%) · 1 bar"]);
    expect(texts(shapeOf(make("pricerange", P(60, 200), P(120, 190)), ctx))).toEqual(["−10 (−5.00%)"]);
    expect(texts(shapeOf(make("daterange", P(0, 1), P(180, 9)), ctx))).toEqual(["3 bars · 3m"]);
    expect([durationText(93_600), durationText(0), durationText(-3600)]).toEqual(["1d 2h", "0m", "1h"]);
    expect([barsText(1), barsText(2), percentText(0, 5)]).toEqual(["1 bar", "2 bars", "+0.00%"]);
  });

  it("long and short positions: risk to reward, a typed ratio, and target and stop on their own side", () => {
    const long = make("long", P(0, 100), P(100, 108), P(100, 98));
    expect(riskReward(long)).toBe(4);
    expect(texts(shapeOf(long, ctx))).toEqual(["Target 108 (+8.00%)", "Stop 98 (−2.00%)", "Risk : reward 1 : 4.00"]);
    expect(withRiskReward(long, 3).b!.price).toBe(106);
    expect(withRiskReward(make("short", P(0, 100), P(100, 90), P(100, 105)), 4).b!.price).toBe(80);
    expect(withRiskReward(long, 0)).toBe(long);
    const bad = tidyPosition(make("long", P(0, 100), P(100, 90), P(120, 105)), 2);
    expect([bad.b, bad.more![0]]).toEqual([P(120, 100), P(120, 100)]);
    expect(riskReward(bad)).toBeNull();
  });
});

describe("clicking drawings (D-122)", () => {
  it("tells a line from the inside of a fill, and empty space from both", () => {
    const box = shapeOf(make("box", P(100, 100), P(200, 200)), ctx);
    expect(hitShape(box, [100, 150])).toBe("edge");
    expect(hitShape(box, [150, 150])).toBe("area");
    expect(hitShape(box, [50, 50])).toBeNull();
    expect(insidePolygon([5, 5], [[0, 0], [10, 0], [10, 10], [0, 10]])).toBe(true);
    expect(insidePolygon([15, 5], [[0, 0], [10, 0], [10, 10], [0, 10]])).toBe(false);
    // A ray is hit past its second point, not before its first; an extended line on both sides.
    expect(hitShape(shapeOf(make("tray", P(100, 100), P(200, 100)), ctx), [350, 200])).toBe("edge");
    expect(hitShape(shapeOf(make("tray", P(100, 100), P(200, 100)), ctx), [50, 200])).toBeNull();
    expect(hitShape(shapeOf(make("extended", P(100, 100), P(200, 100)), ctx), [50, 200])).toBe("edge");
    expect(extend([1, 1], [1, 1], ctx, true)).toEqual([[1, 1], [1, 1]]);
  });

  it("grips sit on the points, and stay on screen for lines that cross the whole chart", () => {
    expect(gripsOf(make("trend", P(10, 20), P(30, 40)), ctx)).toEqual([[10, 280], [30, 260]]);
    expect(gripsOf(make("hline", P(-500, 20)), ctx)).toEqual([[12, 280]]);
    expect(gripsOf(make("brush", P(1, 1), P(2, 2)), ctx)).toEqual([]);
  });

  it("undo and redo go through placing, changing, deleting and clearing; typing counts as one step", () => {
    const d = make("text", P(1, 1));
    addDrawing("BTC", { ...d, text: "a" });
    replaceDrawing("BTC", { ...d, text: "ab" }, "text:1");
    replaceDrawing("BTC", { ...d, text: "abc" }, "text:1");
    undoDrawing();
    expect(drawingsFor("BTC")[0]!.text).toBe("a");
    redoDrawing();
    expect(drawingsFor("BTC")[0]!.text).toBe("abc");
    removeDrawing("BTC", d.id);
    undoDrawing();
    expect(drawingsFor("BTC")).toHaveLength(1);
    clearDrawings("BTC");
    undoDrawing();
    expect(drawingsFor("BTC")).toHaveLength(1);
    undoDrawing(); undoDrawing();
    expect(drawingsFor("BTC")).toEqual([]);
    expect(canUndo()).toBe(false);
    replaceDrawing("BTC", d);                       // not there any more: nothing happens
    expect(canUndo()).toBe(false);
  });

  it("one drawing is selected at a time; a text left empty disappears", () => {
    const t = make("text", P(1, 1)), l = make("hline", P(1, 1));
    addDrawing("BTC", l); addDrawing("BTC", t);
    selectDrawing({ symbol: "BTC", id: t.id, around: spot, area: spot });
    expect(selectedDrawing()?.drawing).toEqual(t);
    selectDrawing({ symbol: "BTC", id: l.id, around: spot, area: spot });
    expect(drawingsFor("BTC")).toEqual([l]);
    removeDrawing("BTC", l.id);
    expect(selectedDrawing()).toBeNull();
  });

  it("a copy is a new, unlocked drawing a little lower", () => {
    const d = { ...make("trend", P(1, 100), P(2, 120)), color: "#ff0000", locked: true };
    const c = shiftedCopy(d);
    expect(c.id).not.toBe(d.id);
    expect(c).toMatchObject({ kind: "trend", color: "#ff0000", a: P(1, 95), b: P(2, 115) });
    expect(c.locked).toBeUndefined();
  });
});

describe("chart names (D-121)", () => {
  it("five chart types with distinct names and a description each", () => {
    const names = Object.values(CHART_VIEWS);
    expect(names).toEqual(["Candles", "Candles + order-book history", "Footprint", "Live ladder + trades", "Live order-book heatmap"]);
    expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(5);
    for (const v of Object.keys(CHART_VIEWS) as (keyof typeof CHART_VIEWS)[]) expect(CHART_VIEW_HINTS[v].length).toBeGreaterThan(20);
  });

  it("only one name says heatmap and only one says history", () => {
    const names = Object.values(CHART_VIEWS);
    expect(names.filter((n) => /heatmap/i.test(n))).toHaveLength(1);
    expect(names.filter((n) => /history/i.test(n))).toHaveLength(1);
  });
});

describe("nothing hides behind the bar or the options (D-122)", () => {
  it("folds the tools into more columns so that the whole bar stays in the window", () => {
    expect(barLayout(84, 100, 14, false, 1400, 900)).toEqual({ x: 84, y: 100, line: 14 });
    for (const [w, h] of [[1384, 805], [1920, 1080], [1000, 420]] as const) for (const horizontal of [false, true]) for (const n of [1, 14, 31]) for (const at of [0, 253, 5000]) {
      const b = barLayout(at, at, n, horizontal, w, h), long = 158 + b.line * 34, wide = 8 + Math.ceil(n / b.line) * 34;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + (horizontal ? long : wide)).toBeLessThanOrEqual(w);
      expect(b.y + (horizontal ? wide : long)).toBeLessThanOrEqual(h);
    }
  });
  it("opens the options beside a drawing, not on it", () => {
    const area = { left: 0, top: 0, right: 1200, bottom: 500 };
    const free = [[400, 200, 600, 260], [400, 20, 600, 200], [100, 10, 300, 490], [900, 10, 1100, 490]] as const;
    for (const [left, top, right, bottom] of free) {
      const p = optionsPosition({ left, top, right, bottom }, 370, 75, area);
      expect(p.left >= right || p.left + 370 <= left || p.top >= bottom || p.top + 75 <= top).toBe(true);
      expect(p.left >= 0 && p.top >= 0 && p.left + 370 <= 1200 && p.top + 75 <= 500).toBe(true);
    }
    expect(optionsPosition(area, 370, 75, area)).toEqual({ left: 830, top: 0 });
  });
});
