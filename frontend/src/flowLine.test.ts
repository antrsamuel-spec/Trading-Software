// OBRIUM item 3: the delta line breaks where trades are missing, and the running total says where it starts.
import { describe, expect, it } from "vitest";

import type { FootprintBar } from "./api";
import { breaksAfter, missingTimes } from "./chart/flow";
import { mergeTrades } from "./live/footprintLive";

const bar = (time: number, from: number): FootprintBar => ({ time, open: 1, high: 1, low: 1, close: 1, volume: 1, bid: 0, ask: 1, unknown: 0, delta: 1,
  cumulative_delta: 1, cumulative_from: from, poc: 1, trades: 1, complete: true, exact: true, levels: [] });

describe("lines over footprint bars", () => {
  it("breaks before a missing candle and where the total starts again", () => {
    expect([...breaksAfter([bar(300, 0), bar(600, 0), bar(1200, 0), bar(1500, 1500)], 300)]).toEqual([600, 1200]);
  });
  it("names the candles of the loaded window that have no trades, not the one still forming", () => {
    expect(missingTimes([0, 300, 600, 900, 1200], [bar(600, 0)])).toEqual([0, 300, 900]);
  });
  it("carries the running total into live bars and restarts it where the server's bars say so", () => {
    const out = mergeTrades([bar(300, 0), bar(7500, 7200)], [{ t: 7_800_000, p: 1, q: 2, sell: false, fills: 1, id: 1 }], { intervalSec: 300, rowSize: 1, tick: 1, qtyStep: 1 });
    expect(out.map((b) => [b.cumulative_delta, b.cumulative_from])).toEqual([[1, 0], [1, 7200], [3, 7200]]);
  });
});
