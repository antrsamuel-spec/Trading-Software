import { afterEach, describe, expect, it, vi } from "vitest";

import { actionFor, ACTIONS, keyFor, resetKeys, setKey, SHORTCUTS_KEY } from "./chart/shortcuts";
import { STORAGE_KEYS } from "./legal/access";

const kept = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } });
afterEach(() => { resetKeys(); });

describe("keyboard shortcuts the user can change", () => {
  it("start as they were", () => {
    expect([keyFor("trend"), keyFor("fit"), keyFor("symbol"), keyFor("tray")]).toEqual(["T", "F", "/", ""]);
    expect(actionFor("t")).toBe("trend");
    expect(actionFor("f")).toBe("fit");
    expect(new Set(ACTIONS.map((a) => a.id)).size).toBe(ACTIONS.length);
    const keys = ACTIONS.map((a) => keyFor(a.id)).filter(Boolean);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("change, take a key from whatever had it, and are remembered", () => {
    setKey("tray", "t");
    expect([keyFor("tray"), keyFor("trend"), actionFor("T")]).toEqual(["T", "", "tray"]);
    expect(JSON.parse(kept.get(SHORTCUTS_KEY)!)).toEqual({ tray: "T", trend: "" });
    setKey("fit", "");
    expect(actionFor("f")).toBeNull();
    resetKeys();
    expect([keyFor("trend"), keyFor("fit"), kept.has(SHORTCUTS_KEY)]).toEqual(["T", "F", false]);
  });
  it("leaves the number keys to the timeframes, and ignores what is not one key", () => {
    setKey("fit", "3");
    setKey("fit", "ab");
    setKey("fit", " ");
    expect(keyFor("fit")).toBe("F");
    kept.set(SHORTCUTS_KEY, "{broken");
    expect(keyFor("fit")).toBe("F");
    expect(STORAGE_KEYS).toContain(SHORTCUTS_KEY);
  });
});
