import { afterEach, describe, expect, it, vi } from "vitest";

import { COLUMNS_KEY, hiddenNumbers, hideColumn, showColumns, signature } from "./columns";
import { STORAGE_KEYS } from "./legal/access";

const kept = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } });
afterEach(() => kept.clear());

const heads = ["Market", "Price", "24h %", "Volume"];

describe("columns a table leaves out", () => {
  it("are remembered per kind of table, by their headings", () => {
    hideColumn(heads, "24h %");
    hideColumn(heads, "Volume");
    expect(hiddenNumbers(heads)).toEqual([3, 4]);
    expect(hiddenNumbers(["Market", "Price"])).toEqual([]);
    expect(signature(["Price ▲", " Volume "])).toBe(signature(["Price", "Volume ▼"]));
    showColumns(heads);
    expect(hiddenNumbers(heads)).toEqual([]);
    expect(kept.has(COLUMNS_KEY)).toBe(false);
  });
  it("never include the first one, and a damaged store hides nothing", () => {
    hideColumn(heads, "Market");
    expect(hiddenNumbers(heads)).toEqual([]);
    kept.set(COLUMNS_KEY, "[broken");
    expect(hiddenNumbers(heads)).toEqual([]);
    expect(STORAGE_KEYS).toContain(COLUMNS_KEY);
  });
});
