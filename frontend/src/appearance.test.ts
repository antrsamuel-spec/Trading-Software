import { describe, expect, it } from "vitest";

import { cssVariables, greeting, LAYOUTS, luminance, mix, PRESETS, resolvePalette, TOKENS } from "./theme";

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
  it("offers five layout templates", () => {
    expect(LAYOUTS.map((l) => l.id)).toEqual(["ribbon", "sidebar", "tabs", "compact", "focus"]);
  });
});
