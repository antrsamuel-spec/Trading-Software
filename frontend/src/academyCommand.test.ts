/** "x academy" on the function bar opens the lesson of that page (D-193). */
import { describe, expect, it } from "vitest";

import type { SymbolInfo } from "./api";
import { LESSON_BY_ID } from "./academy/lessons";
import { parseCommand } from "./terminal/command";
import { FN, FUNCTIONS } from "./terminal/functions";

const sym = (symbol: string) => ({ symbol, name: `${symbol} perpetual`, base_asset: symbol, tags: [] }) as unknown as SymbolInfo;
const SYMBOLS = ["BTC", "ETH"].map(sym);
const lesson = (text: string) => { const p = parseCommand(text, SYMBOLS); return p.ok && "lesson" in p ? p.lesson : p.ok ? "no lesson asked" : p.message; };

describe("asking for a lesson", () => {
  it("takes a code, a name or another word for the page, with or without a coin", () => {
    for (const text of ["FPC academy", "footprint academy", "btc fpc academy", "Footprint chart lesson"]) expect(lesson(text), text).toBe(FN("FPC").lesson);
    expect(lesson("price chart academy")).toBe(FN("GP").lesson);
  });

  it("works for every page that has a lesson, by its code and its name", () => {
    for (const f of FUNCTIONS) {
      if (!f.lesson) continue;
      expect(LESSON_BY_ID.has(f.lesson), f.code).toBe(true);
      expect(lesson(`${f.code} academy`), f.code).toBe(f.lesson);
      expect(lesson(`${f.name} academy`), f.name).toBe(f.lesson);
    }
  });

  it("says so when there is nothing by that name, and leaves the word alone on its own", () => {
    expect(lesson("banana academy")).toMatch(/No page is called/);
    expect(lesson("academy")).toBe("no lesson asked");
  });
});
