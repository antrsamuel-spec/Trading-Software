/** Cumulative delta for condition alerts (D-182): bought minus sold since midnight UTC, from the exchange's candles. */
import { describe, expect, it } from "vitest";

import { check, fresh } from "./live/conditions";
import { cumDeltaOf, DELTA_URL } from "./live/derivFeed";
import { cleanAlerts, describeAlert, needs, newCondition, snapshot, type Sources } from "./live/watch";

// [open time, open, high, low, close, volume, close time, quote volume, trades, taker buy volume]
const row = (volume: string, buy: string) => [0, "1", "1", "1", "1", volume, 0, "0", 1, buy];
const rule = cleanAlerts({ rules: [{ id: "a", symbol: "BTC", interval: "5m", conditions: [{ kind: "cumdelta", dir: "above", level: 100 }] }] }).rules[0]!;
const sources = (cumDelta: number | null): Sources => ({ now: 1_000_000, bars: [], trades: [], book: null, news: [], events: [], funding: null, openInterest: [], liquidations: [], cumDelta });

describe("cumulative delta alerts", () => {
  it("adds up bought minus sold of the day's candles", () => {
    expect(cumDeltaOf([row("10", "8"), row("4", "1")])).toBe(4);
    expect(cumDeltaOf([])).toBeNull();
    expect(cumDeltaOf([row("x", "1")])).toBeNull();
    expect(DELTA_URL("btcusdt", Date.UTC(2026, 11, 29, 14, 30))).toContain(`startTime=${Date.UTC(2026, 11, 29)}`);
  });
  it("is a kind of its own with live data", () => {
    expect([newCondition("cumdelta").kind, needs(rule).deriv, needs(rule).delta]).toEqual(["cumdelta", true, true]);
    expect(describeAlert(rule)).toBe("cumulative delta above 100");
  });
  it("fires when it rises above the level, not while data is missing", () => {
    const look = (v: number | null, memory: ReturnType<typeof fresh>) => check(rule, memory, snapshot(rule, sources(v), 2));
    const first = look(50, fresh()), missing = look(null, first.state), then = look(150, missing.state);
    expect([first.fired, missing.fired, then.fired]).toEqual([false, false, true]);
  });
});
