import { describe, expect, it } from "vitest";

import { computeIndicator, newIndicator } from "./chart/indicators";
import { liqBuckets } from "./chart/liquidations";
import { readDeriv } from "./live/derivFeed";

const bar = (time: number) => ({ time, open: 1, high: 1, low: 1, close: 1, volume: 1 });
const bars = [bar(0), bar(60), bar(120), bar(180)];
const ev = (s: number, usd: number, long: boolean) => ({ time: s * 1000, usd, long });

describe("liquidations under the chart", () => {
  it("knows which side was closed: a forced sale closes a long", () => {
    const msg = (S: string) => ({ data: { e: "forceOrder", o: { T: 5000, q: "2", ap: "100", S } } });
    expect(readDeriv(msg("SELL"))).toEqual({ liquidation: { time: 5000, usd: 200, long: true } });
    expect(readDeriv(msg("BUY"))).toEqual({ liquidation: { time: 5000, usd: 200, long: false } });
  });
  it("adds up each candle, leaves small ones out, and shows nothing from before it watched", () => {
    const got = liqBuckets(bars, 60, [ev(61, 500, true), ev(100, 300, false), ev(119, 10, false), ev(185, 700, false)], 65_000, 100);
    expect(got.perBar).toEqual([null, { long: 500, short: 300 }, { long: 0, short: 0 }, { long: 0, short: 700 }]);
    expect([got.long, got.short]).toEqual([500, 1000]);
    expect(liqBuckets(bars, 60, [], null, 0).perBar).toEqual([null, null, null, null]);
  });
  it("draws shorts closed above zero and longs below it, as one net bar per candle", () => {
    const out = computeIndicator(newIndicator("liq", []), bars, "1m", true, 1, null, { list: [ev(61, 500, true), ev(100, 300, false), ev(185, 700, false)], since: 0 });
    expect(out.histogram!.values).toEqual([0, -200, 0, 700]);
    expect(out.histogram!.up).toEqual([true, false, true, true]);
    expect(out.liquidations!.long).toBe(500);
  });
});
