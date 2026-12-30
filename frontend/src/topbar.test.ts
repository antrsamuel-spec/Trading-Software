import { afterEach, describe, expect, it, vi } from "vitest";

import { applyAppearance, DEFAULT_APPEARANCE, loadAppearance, TOPBAR_PARTS } from "./theme";

const stored = new Map<string, string>();
const data: Record<string, string> = {};
function browser() {
  vi.stubGlobal("document", { documentElement: { style: { setProperty: () => {}, colorScheme: "" }, dataset: data } });
  vi.stubGlobal("localStorage", { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => { stored.set(k, v); } });
}
afterEach(() => { vi.unstubAllGlobals(); stored.clear(); });

describe("what the top bar shows", () => {
  it("can be left out piece by piece, and is remembered", () => {
    browser();
    applyAppearance({ ...DEFAULT_APPEARANCE, hide: ["prices", "event"] });
    expect(data.hide).toBe("prices event");
    expect(loadAppearance().hide).toEqual(["prices", "event"]);
    applyAppearance({ ...DEFAULT_APPEARANCE });
    expect(data.hide).toBe("");
  });
  it("shows everything unless told, and ignores unknown names", () => {
    browser();
    stored.set("appearance.v1", JSON.stringify({ preset: "obsidian", hide: ["everything", "bell", 3], v: 3 }));
    expect(loadAppearance().hide).toEqual(["bell"]);
    expect(TOPBAR_PARTS.map((p) => p.id)).toEqual(["prices", "health", "bell", "event", "zone"]);   // the function bar cannot be hidden (D-193)
  });
});

describe("row height of tables", () => {
  it("can be tight or airy, is remembered, and anything else means normal", () => {
    browser();
    applyAppearance({ ...DEFAULT_APPEARANCE, rows: "tight" });
    expect(data.rows).toBe("tight");
    expect(loadAppearance().rows).toBe("tight");
    stored.set("appearance.v1", JSON.stringify({ preset: "obsidian", rows: "huge", v: 3 }));
    expect(loadAppearance().rows).toBeUndefined();
    applyAppearance({ ...DEFAULT_APPEARANCE, preset: "midnight" });
    expect(data.rows).toBe("normal");
  });
});
