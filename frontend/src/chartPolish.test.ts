/** Brief item 40: favourite markets on top of the search, a market laid over the chart, and a list of drawings. */
import { describe, expect, it } from "vitest";

import { cleanDrawStyle } from "./chart/drawings";
import { cleanCell, defaultCell } from "./chart/layouts";
import { favouritesFirst } from "./symbolFavourites";

describe("favourite markets", () => {
  const all = ["BTC", "ETH", "SOL", "XRP"].map((symbol) => ({ symbol }));
  it("stand on top, in the order they were starred, and are not repeated below", () => {
    const r = favouritesFirst(["SOL", "GONE", "BTC"], all, all);
    expect(r.favourites.map((s) => s.symbol)).toEqual(["SOL", "BTC"]);
    expect(r.rest.map((s) => s.symbol)).toEqual(["ETH", "XRP"]);
  });
});

describe("a market laid over the chart", () => {
  const fallback = defaultCell({ symbol: "BTC", interval: "5m", source: "binance", days: 3 });
  it("is kept with the window's settings, and nothing else is", () => {
    expect(cleanCell({ compare: "ETH" }, fallback).compare).toBe("ETH");
    expect(cleanCell({ compare: 3 }, fallback).compare).toBeUndefined();
    expect(cleanCell({}, fallback).compare).toBeUndefined();
  });
});

describe("a hidden drawing", () => {
  it("stays hidden after a reload", () => {
    expect(cleanDrawStyle({ hidden: true })).toEqual({ hidden: true });
    expect(cleanDrawStyle({ hidden: "yes" })).toEqual({});
  });
});
