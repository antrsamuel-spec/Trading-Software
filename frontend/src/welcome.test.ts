/** The demos on the page that presents OBRIUM (D-199): made-up figures, but the sums on them must be right. */
import { describe, expect, it } from "vitest";

import { afterCosts, candleFigures, makeCandles, makeTrades, seeded } from "./welcome/demoData";
import { find } from "./welcome/search";

describe("the page's demos (D-199)", () => {
  it("makes the same made-up numbers every time", () => {
    const a = seeded(7), b = seeded(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(makeCandles(3, 8)).toEqual(makeCandles(3, 8));
  });

  it("adds a footprint candle up: delta, total, busiest price and one-sided rows", () => {
    const figures = candleFigures([{ price: 102, sold: 2, bought: 9 }, { price: 101, sold: 20, bought: 15 }, { price: 100, sold: 8, bought: 1 }]);
    expect(figures).toEqual({ delta: -5, volume: 55, poc: 101, oneSided: [102, 100] });
  });

  it("takes fees and slippage off every trade", () => {
    const r = afterCosts([100, -50, 200], { notional: 10_000, feePerSide: 0.0005, slippagePerSide: 0.0001 });
    expect(r.costs).toBeCloseTo(3 * 2 * 10_000 * 0.0006, 9);
    expect([r.before.at(-1), r.after.at(-1)]).toEqual([250, 250 - r.costs]);
    expect(r.after).toHaveLength(3);
    expect(makeTrades(5, 200)).toHaveLength(200);
  });

  it("finds a function by its code first, then by words", () => {
    const list = [{ code: "FUND", name: "Funding history", about: "payments" }, { code: "FPC", name: "Footprint", about: "sold and bought" }, { code: "W", name: "Watchlist", about: "funding and volume" }];
    expect(find(list, "fpc").map((f) => f.code)).toEqual(["FPC"]);
    expect(find(list, "fund").map((f) => f.code)).toEqual(["FUND", "W"]);
    expect(find(list, "")).toEqual([]);
  });
});
