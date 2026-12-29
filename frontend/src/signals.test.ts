import { describe, expect, it } from "vitest";

import { createSignals, type Ask } from "./live/signals";
import { cleanAlerts, describeAlert, needs, newCondition } from "./live/watch";
import { fresh } from "./live/conditions";

const M = 60_000, T = 1_700_000_100_000;   // five seconds and more after a 5-minute candle closed
const tick = () => new Promise((r) => setTimeout(r, 0));

describe("Builder strategy signals for alerts", () => {
  it("asks once per closed candle and gives only signals from after watching began", async () => {
    let asked = 0, answer = [{ time: T - M, side: "long" as const }];
    const ask: Ask = async () => { asked += 1; return answer; };
    const s = createSignals(ask);
    expect(s.get("rsi", "BTC", "5m", T)).toEqual([]);
    await tick();
    expect(s.get("rsi", "BTC", "5m", T + 1000)).toEqual([]);   // old: was there before
    expect(asked).toBe(1);
    answer = [...answer, { time: T + 4 * M, side: "long" }];
    s.get("rsi", "BTC", "5m", T + 5 * M);
    await tick();
    expect(s.get("rsi", "BTC", "5m", T + 5 * M)).toEqual([{ id: "rsi", time: T + 4 * M, side: "long" }]);
    expect(asked).toBe(2);
  });

  it("a failed request gives nothing and is tried again", async () => {
    let asked = 0;
    const s = createSignals(async () => { asked += 1; throw new Error("offline"); });
    s.get("a", "BTC", "5m", T);
    await tick();
    expect(s.get("a", "BTC", "5m", T + 31_000)).toEqual([]);
    expect(asked).toBe(2);
  });

  it("is a condition that can be saved and described", () => {
    const c = { kind: "strategy" as const, id: "rsi-dip", side: "long" as const };
    const rule = { id: "1", symbol: "BTC", interval: "5m", conditions: [c], join: "and", repeat: "always", cooldownMs: 0, expires: null, onClose: false, name: "", memory: fresh() };
    const kept = cleanAlerts({ rules: [rule] }).rules;
    expect(kept).toHaveLength(1);
    expect(describeAlert(kept[0]!)).toContain("rsi-dip");
    expect(needs(kept[0]!).signals).toBe(true);
    expect(cleanAlerts({ rules: [{ ...rule, conditions: [newCondition("strategy")] }] }).rules).toHaveLength(0);
  });
});
