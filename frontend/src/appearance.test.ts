import { describe, expect, it, vi } from "vitest";

import { cssVariables, greeting, LAYOUTS, luminance, mix, PRESETS, resolvePalette, TOKENS, DEFAULT_APPEARANCE, loadAppearance, UI_SIZE } from "./theme";

describe("appearance", () => {
  it("every preset defines every colour", () => {
    for (const p of PRESETS) for (const t of TOKENS) expect(p.colors[t.key], `${p.id}.${t.key}`).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it("custom colours sit on top of the chosen theme", () => {
    const p = resolvePalette({ layout: "ribbon", preset: "midnight", overrides: { accent: "#ff00ff" } });
    expect(p.accent).toBe("#ff00ff");
    expect(p.bg).toBe(PRESETS.find((x) => x.id === "midnight")!.colors.bg);
  });
  it("unknown themes fall back to the default", () => {
    expect(resolvePalette({ layout: "ribbon", preset: "nope", overrides: {} }).accent).toBe("#9b7cf6");
  });
  it("text on the accent stays readable", () => {
    expect(cssVariables(resolvePalette({ layout: "ribbon", preset: "binance", overrides: {} }))["--on-accent"]).toBe("#0b0b0b");
    expect(cssVariables(resolvePalette({ layout: "ribbon", preset: "binance", overrides: { accent: "#1a237e" } }))["--on-accent"]).toBe("#ffffff");
  });
  it("colour helpers", () => {
    expect(luminance("#000000")).toBe(0);
    expect(luminance("#ffffff")).toBeCloseTo(1);
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
  });
  it("greets by name on the start page, and without one asks plainly (D-141)", () => {
    expect(greeting()).toBe("Where do you want to go?");
    expect(greeting("   ")).toBe("Where do you want to go?");
    expect(greeting("  Ada   Lovelace ")).toBe("Where do you want to go, Ada Lovelace?");
    expect(greeting("x".repeat(90))).toBe(`Where do you want to go, ${"x".repeat(40)}?`);
  });
  it("offers six layout templates, the thin frame first and as the default", () => {
    expect(LAYOUTS.map((l) => l.id)).toEqual(["frame", "ribbon", "sidebar", "tabs", "compact", "focus"]);
    expect(DEFAULT_APPEARANCE).toMatchObject({ layout: "frame", size: 100 });
  });

  it("moves the old default layout to the frame once, keeps a choice, and keeps the size in its limits", () => {
    const saved = (value: object) => { vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(value) }); const got = loadAppearance(); vi.unstubAllGlobals(); return got; };
    expect(saved({ v: 2, layout: "ribbon", preset: "obsidian" }).layout).toBe("frame");
    expect(saved({ v: 3, layout: "ribbon", preset: "obsidian" }).layout).toBe("ribbon");
    expect(saved({ v: 2, layout: "sidebar", preset: "binance" })).toMatchObject({ layout: "sidebar", preset: "binance", size: 100 });
    expect([saved({ v: 3, size: 20 }).size, saved({ v: 3, size: 900 }).size, saved({ v: 3, size: 85 }).size]).toEqual([UI_SIZE.least, UI_SIZE.most, 85]);
  });
});
