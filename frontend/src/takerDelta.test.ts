import { describe, expect, it } from "vitest";
import { computeIndicator } from "./chart/indicators";
import { lineCount } from "./chart/indicatorSettings";
import { cumulative, divergences, takerRows } from "./chart/takerDelta";

const bars = (hl: [number, number][]) => hl.map(([high, low], i) => ({ time: i * 60, high, low }));

describe("delta from the exchange's candles", () => {
  it("is taker buying minus taker selling, per candle", () => {
    expect([...takerRows([[60_000, "1", "1", "1", "1", "10", 0, "0", 0, "7", "0", "0"]])]).toEqual([[60, 4]]);
  });

  it("runs up from the first candle it has, and starts again after a missing one", () => {
    expect(cumulative(bars([[1, 0], [1, 0], [1, 0], [1, 0], [1, 0]]), new Map([[60, 4], [120, -1], [240, 5]]))).toEqual([null, 4, 3, null, 5]);
  });

  it("marks a new high on less buying, and a new low on less selling, on finished candles only", () => {
    const b = bars([[10, 9], [11, 9], [10, 8], [12, 9], [11, 7], [13, 9]]);
    const cvd = [0, 8, 2, 5, 3, 1];   // the last candle is still forming
    expect(divergences(b, cvd, 3)).toEqual([{ index: 3, side: "sell" }, { index: 4, side: "buy" }]);
    expect(divergences(b, [null, null, null, null, null, null], 3)).toEqual([]);
  });
});

describe("the spot and perpetual pane", () => {
  it("has both lines from the start, so that the chart can make room for them", () => {
    const config = { id: "x", kind: "spotdelta" as const, params: {} };
    expect(computeIndicator(config, [], "5m", true, 2).lines.map((l) => l.name)).toEqual(["Perp", "Spot"]);
    expect(lineCount(config)).toBe(2);
  });
});
