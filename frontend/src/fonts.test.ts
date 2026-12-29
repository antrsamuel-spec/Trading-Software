import { afterEach, describe, expect, it, vi } from "vitest";

import { applyAppearance, DEFAULT_APPEARANCE, fonts, loadAppearance, NUMBER_FONTS, UI_FONTS } from "./theme";

const styles = new Map<string, string>();
const stored = new Map<string, string>();
function browser() {
  vi.stubGlobal("document", { documentElement: { style: { setProperty: (k: string, v: string) => styles.set(k, v), colorScheme: "" }, dataset: {} } });
  vi.stubGlobal("localStorage", { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => { stored.set(k, v); } });
}
afterEach(() => { vi.unstubAllGlobals(); styles.clear(); stored.clear(); });

describe("chosen fonts", () => {
  it("reach the page and the canvas charts, and are remembered", () => {
    browser();
    applyAppearance({ ...DEFAULT_APPEARANCE, uiFont: "system", numberFont: "consolas" });
    expect(styles.get("--font-ui")).toBe(UI_FONTS.find((f) => f.id === "system")!.css);
    expect(styles.get("--font-mono")).toContain("Consolas");
    expect(fonts.mono).toBe(styles.get("--font-mono"));
    expect(loadAppearance()).toMatchObject({ uiFont: "system", numberFont: "consolas" });
  });
  it("start with the app's own, and an unknown one falls back to it", () => {
    browser();
    stored.set("appearance.v1", JSON.stringify({ preset: "obsidian", uiFont: "comic", numberFont: 7, v: 3 }));
    const a = loadAppearance();
    applyAppearance({ ...a, name: "x", preset: "midnight" }, false);
    expect(fonts.ui).toBe(UI_FONTS[0]!.css);
    expect(fonts.mono).toBe(NUMBER_FONTS[0]!.css);
  });
});
