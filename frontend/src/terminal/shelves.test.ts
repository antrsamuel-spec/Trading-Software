/** The order of the list of everything: favourites, then the main pages, then the rest (brief items 35, 43, 47). */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FUNCTIONS } from "./functions";
import { CORE, loadFavourites, saveFavourites, SHORTCUTS, shelves } from "./shelves";

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } });
});
const codes = (query: string, favourites: string[] = []) => shelves(query, favourites).map((s) => ({ name: s.name, codes: s.items.map((f) => f.code) }));

describe("the list of everything", () => {
  it("shows the main pages first and everything else under Advanced, each once", () => {
    const [main, advanced] = codes("");
    expect(main).toEqual({ name: "Main", codes: [...CORE] });
    expect(advanced!.name).toBe("Advanced");
    expect([...main!.codes, ...advanced!.codes].sort()).toEqual(FUNCTIONS.map((f) => f.code).filter((c) => c !== "HELP" && !SHORTCUTS.includes(c)).sort());
    expect(SHORTCUTS).toEqual(["TOP"]);   // a button inside Market news, not a page of its own (item 44)
  });

  it("puts favourites on top and does not repeat them below", () => {
    const [first, main, advanced] = codes("", ["CORR", "FPC", "NOPE"]);
    expect(first).toEqual({ name: "Favourites", codes: ["CORR", "FPC"] });
    expect(main!.codes).not.toContain("FPC");
    expect(advanced!.codes).not.toContain("CORR");
  });

  it("searches everything, by name or by code", () => {
    expect(codes("correlations").flatMap((s) => s.codes)).toContain("CORR");
    expect(codes("fpc").flatMap((s) => s.codes)[0]).toBe("FPC");
    expect(codes("zzzz")).toEqual([]);
  });

  it("remembers favourites", () => {
    expect(loadFavourites()).toEqual([]);
    saveFavourites(["FPC"]);
    expect(loadFavourites()).toEqual(["FPC"]);
    localStorage.setItem("favourites.v1", "not a list");
    expect(loadFavourites()).toEqual([]);
  });
});
