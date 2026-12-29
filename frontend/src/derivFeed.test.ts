import { describe, expect, it } from "vitest";

import { addInterest, DERIV_URL, readDeriv } from "./live/derivFeed";

describe("funding, liquidations and open interest", () => {
  it("asks one connection for the mark price and the forced orders", () => {
    expect(DERIV_URL("BTCUSDT")).toContain("btcusdt@markPrice@1s/btcusdt@forceOrder");
  });
  it("reads funding in percent and a forced order in dollars, and ignores what it does not know", () => {
    expect(readDeriv({ data: { e: "markPriceUpdate", E: 5, r: "0.0001" } })).toEqual({ funding: 0.01 });
    expect(readDeriv({ data: { e: "forceOrder", E: 9, o: { T: 7, q: "2", ap: "100.5", S: "SELL" } } })).toEqual({ liquidation: { time: 7, usd: 201, long: true } });
    for (const bad of [null, {}, { data: { e: "forceOrder", o: {} } }, { data: { e: "markPriceUpdate", r: "" } }]) expect(readDeriv(bad)).toBeNull();
  });
  it("keeps one open-interest figure per moment, oldest first, for a day", () => {
    const day = 86_400_000;
    let list = addInterest([], [{ time: day, value: 2 }, { time: 0, value: 1 }]);
    list = addInterest(list, [{ time: day, value: 3 }, { time: day + 60_000, value: 4 }, { time: 5, value: NaN }]);
    expect(list).toEqual([{ time: day, value: 3 }, { time: day + 60_000, value: 4 }]);
  });
});
