import { describe, expect, it } from "vitest";
import { tradeLevels, tradeMarkers } from "./chart/trades";

const risk = { target_mode: "r_multiple", target_value: 2 } as never;
const trade = { direction: "long", quantity: 2, entry_price: 100, exit_price: 104, entry_time: "2026-11-10T00:00:00+00:00", exit_time: "2026-11-10T01:00:00+00:00", risk: 200, net_pnl: 8 };

describe("trades on a chart", () => {
  it("works out the stop from what was risked, and the target from the risk settings", () => {
    expect(tradeLevels(trade, risk, 10)).toEqual({ entry: 100, stop: 90, target: 120 });
    expect(tradeLevels({ ...trade, direction: "short" }, { target_mode: "points", target_value: 7 } as never, 10)).toEqual({ entry: 100, stop: 110, target: 93 });
    expect(tradeLevels({ ...trade, risk: 0 }, risk, 10)).toEqual({ entry: 100, stop: null, target: null });
    expect(tradeLevels({ ...trade, risk: 0 }, null, 10)).toEqual({ entry: 100, stop: null, target: null });
  });

  it("marks every entry and exit in time order", () => {
    const marks = tradeMarkers([trade, { ...trade, direction: "short", entry_time: "2026-11-09T00:00:00+00:00", exit_time: "2026-11-09T01:00:00+00:00", net_pnl: -1 }], "up", "down");
    expect(marks.map((m) => [m.shape, m.position, m.color])).toEqual([["arrowDown", "aboveBar", "down"], ["circle", "belowBar", "down"], ["arrowUp", "belowBar", "up"], ["circle", "aboveBar", "up"]]);
    expect(marks[0]!.time).toBeLessThan(marks[1]!.time);
  });
});
