// Phase 35 (D-121): one floating drawing bar, new drawing tools, clear chart names.
import { beforeEach, describe, expect, it } from "vitest";

import { CHART_VIEWS, CHART_VIEW_HINTS } from "./academy/parse";
import { clampPosition, cleanDrawBar, DEFAULT_DRAWBAR, DRAWBAR_KEY, loadDrawBar, saveDrawBar, toggleTool } from "./chart/drawbar";
import { cleanDrawings, FIB_LEVELS, measureLabel, ONE_CLICK, TOOLS } from "./chart/drawings";
import { STORAGE_KEYS } from "./legal/access";

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  };
});

describe("drawing bar settings", () => {
  it("starts with every tool, upright, unfolded, in its first place", () => {
    expect(loadDrawBar()).toEqual(DEFAULT_DRAWBAR);
    expect(DEFAULT_DRAWBAR.shown).toEqual(TOOLS.map((t) => t.id));
  });

  it("is saved under a key listed on the storage page", () => {
    expect(STORAGE_KEYS).toContain(DRAWBAR_KEY);
    saveDrawBar({ ...DEFAULT_DRAWBAR, x: 300, y: 120, horizontal: true, shown: ["none", "trend"] });
    expect(loadDrawBar()).toEqual({ x: 300, y: 120, horizontal: true, collapsed: false, shown: ["none", "trend"] });
  });

  it("ignores unknown tools and bad values, and always keeps the cursor", () => {
    expect(cleanDrawBar({ x: "a", y: Infinity, horizontal: 1, shown: ["laser", "box", "hline"] }))
      .toEqual({ x: null, y: null, horizontal: false, collapsed: false, shown: ["none", "hline", "box"] });
    expect(cleanDrawBar("junk")).toEqual(DEFAULT_DRAWBAR);
    mem.set(DRAWBAR_KEY, "{not json");
    expect(loadDrawBar()).toEqual(DEFAULT_DRAWBAR);
  });

  it("shows and hides tools in the bar's order; the cursor cannot be hidden", () => {
    let p = { ...DEFAULT_DRAWBAR, shown: TOOLS.map((t) => t.id) };
    p = toggleTool(p, "fib");
    expect(p.shown).not.toContain("fib");
    p = toggleTool(p, "none");
    expect(p.shown).toContain("none");
    p = toggleTool(toggleTool(p, "box"), "fib");
    expect(p.shown).toEqual(TOOLS.map((t) => t.id).filter((t) => t !== "box"));
  });

  it("stays reachable after the window shrinks", () => {
    expect(clampPosition(1800, 900, 40, 1200, 700)).toEqual({ x: 1160, y: 660 });
    expect(clampPosition(-500, -20, 300, 1200, 700)).toEqual({ x: -260, y: 0 });
    expect(clampPosition(100, 200, 40, 1200, 700)).toEqual({ x: 100, y: 200 });
  });
});

describe("drawing tools", () => {
  it("every tool has its own key and a title", () => {
    const keys = TOOLS.map((t) => t.key.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
    // F (fit), digits (timeframes), / and ? are taken by other shortcuts.
    for (const k of keys) expect(["f", "/", "?", "1", "2", "3", "4", "5", "6", "7", "8", "9"]).not.toContain(k);
    for (const t of TOOLS) expect(t.title.length).toBeGreaterThan(10);
  });

  it("keeps the new kinds when loading: one-point rays and vertical lines, two-point Fibonacci and measurements", () => {
    const a = { time: 100, price: 10 }, b = { time: 200, price: 20 };
    const raw = { BTC: [
      { id: "r", kind: "ray", a }, { id: "v", kind: "vline", a, b }, { id: "f", kind: "fib", a, b }, { id: "m", kind: "measure", a, b },
      { id: "bad", kind: "fib", a },
    ] };
    expect(cleanDrawings(raw)).toEqual({ BTC: [
      { id: "r", kind: "ray", a }, { id: "v", kind: "vline", a }, { id: "f", kind: "fib", a, b }, { id: "m", kind: "measure", a, b },
    ] });
    expect([...ONE_CLICK]).toEqual(["hline", "ray", "vline"]);
  });

  it("Fibonacci levels run from the end of the move (0) to its start (1)", () => {
    expect([...FIB_LEVELS]).toEqual([0, 0.236, 0.382, 0.5, 0.618, 0.786, 1]);
  });

  it("a measurement gives price change, percent and bars", () => {
    const times = [0, 60, 120, 180, 240];
    expect(measureLabel({ time: 0, price: 100 }, { time: 240, price: 105 }, times)).toBe("+5 (+5.00%) · 4 bars");
    expect(measureLabel({ time: 60, price: 200 }, { time: 120, price: 190 }, times)).toBe("−10 (−5.00%) · 1 bar");
    expect(measureLabel({ time: 0, price: 1 }, { time: 0, price: 1 }, [])).toBe("+0 (+0.00%)");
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
