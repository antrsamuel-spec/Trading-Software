import { describe, expect, it } from "vitest";
import { check, fresh, type Rule } from "./live/conditions";
import { cleanAlerts, describeAlert, needs, newCondition, snapshot, type Sources } from "./live/watch";
import { liqMarks, type LiqBuckets } from "./chart/liquidations";

const rule: Rule = { id: "a", symbol: "BTC", interval: "1h", join: "and", repeat: "always", cooldownMs: 0, expires: null, onClose: false,
  conditions: [{ kind: "level", line: "Previous day high" }] };
const bar = (hour: number, high: number, low: number) => ({ time: hour * 3600, open: low, high, low, close: low, volume: 1, closed: true });
/** A day that reaches 110, then candles of the next day. */
const day = (...next: { high: number; low: number }[]): Sources => ({ now: 0, trades: [], book: null, news: [], events: [], funding: null, openInterest: [], liquidations: [],
  bars: [...Array.from({ length: 24 }, (_, h) => bar(h, h === 5 ? 110 : 105, 100)), ...next.map((b, i) => bar(24 + i, b.high, b.low))] });

describe("an alert when the price touches a key level", () => {
  it("fires when the newest candle reaches the level, once while it stays there", () => {
    let memory = fresh(), fired: boolean[] = [];
    for (const s of [day({ high: 108, low: 107 }), day({ high: 111, low: 107 }), day({ high: 112, low: 109 })]) {
      const got = check(rule, memory, snapshot(rule, s, 2));
      memory = got.state; fired.push(got.fired);
    }
    expect(fired).toEqual([false, true, false]);
  });

  it("stays unknown where the loaded candles do not reach back far enough, and is saved and described", () => {
    const short: Sources = { ...day(), bars: [bar(30, 111, 100)] };
    expect(check(rule, fresh(), snapshot(rule, short, 2)).state.met).toBeNull();
    expect(needs(rule).bars).toBe(true);
    expect(cleanAlerts({ rules: [{ ...rule, name: "" }] }).rules).toHaveLength(1);
    expect(cleanAlerts({ rules: [{ ...rule, conditions: [{ kind: "level", line: "nonsense" }] }] }).rules).toHaveLength(0);
    expect(describeAlert(rule)).toBe("price touches the previous day high");
    expect(newCondition("level")).toEqual({ kind: "level", line: "Previous day high" });
  });
});

describe("liquidations marked on the price chart", () => {
  it("marks candles where one side was closed out for at least the chosen amount", () => {
    const b: LiqBuckets = { perBar: [null, { long: 5000, short: 0 }, { long: 100, short: 9000 }, { long: 0, short: 0 }], long: 0, short: 0 };
    const bars = [0, 60, 120, 180].map((time) => ({ time }));
    expect(liqMarks(bars, b, 5000)).toEqual([{ time: 60, side: "long", usd: 5000 }, { time: 120, side: "short", usd: 9000 }]);
    expect(liqMarks(bars, b, 0)).toEqual([]);
  });
});
