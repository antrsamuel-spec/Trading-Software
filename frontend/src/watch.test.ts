import { describe, expect, it } from "vitest";

import { bookNear, cleanAlerts, describeAlert, KINDS, needs, newCondition, pass, snapshot, type Alert, type Sources } from "./live/watch";

const alert = (patch: Partial<Alert> = {}): Alert => ({ id: "a", name: "", symbol: "BTC", interval: "1m", conditions: [{ kind: "price", dir: "above", level: 105 }],
  join: "and", repeat: "always", cooldownMs: 0, expires: null, onClose: false, memory: { met: null, key: "", fired: null, candle: null, bar: null }, ...patch });
const sources = (close: number, patch: Partial<Sources> = {}): Sources => ({ now: 1000, bars: [{ time: 0, open: close, high: close, low: close, close, volume: 1, closed: false }],
  trades: [], book: null, news: [], events: [], funding: null, openInterest: [], liquidations: [], ...patch });

describe("watching alerts", () => {
  it("keeps only rules that can run, and starts each with no memory of the market", () => {
    const got = cleanAlerts({ rules: [alert({ memory: { met: false, key: "k", fired: 5, candle: 60, bar: 60 } }), { id: 1 }, alert({ id: "b", conditions: [] }),
      { ...alert({ id: "c" }), conditions: [{ kind: "strategy", id: "", side: "long" }] }, { ...alert({ id: "d" }), conditions: [{ kind: "price", dir: "up", level: "x" }] }] });
    expect(got.rules.map((r) => r.id)).toEqual(["a"]);
    expect(got.rules[0]!.memory).toEqual({ met: null, key: "", fired: 5, candle: 60, bar: null });
    expect(cleanAlerts("nonsense")).toEqual({ v: 1, rules: [], log: [] });
  });

  it("offers only kinds that have live data, each with a rule that survives saving", () => {
    for (const { kind } of KINDS) {
      const c = newCondition(kind);   // a strategy condition needs a strategy chosen in the form first
      expect(cleanAlerts({ rules: [alert({ conditions: [c.kind === "strategy" ? { ...c, id: "mine" } : c] })] }).rules, kind).toHaveLength(1);
    }
    expect(KINDS.map((k) => k.kind).filter((k) => k !== "strategy")).toHaveLength(KINDS.length - 1);
    expect(KINDS.map((k) => k.kind)).toEqual(expect.arrayContaining(["funding", "oi", "liquidations"]));
  });

  it("asks only for the data its conditions use", () => {
    expect(needs(alert())).toEqual({ bars: true, market: false, news: false, events: false, deriv: false, interest: false, delta: false, signals: false });
    expect(needs(alert({ conditions: [newCondition("liquidations"), newCondition("oi")] }))).toMatchObject({ deriv: true, interest: true });
    expect(needs(alert({ conditions: [newCondition("trade"), newCondition("news"), newCondition("event")] }))).toEqual({ bars: false, market: true, news: true, events: true, deriv: false, interest: false, delta: false, signals: false });
  });

  it("turns what the feeds hold into a snapshot", () => {
    const s = snapshot(alert(), sources(100, { trades: [{ id: 1, t: 900, p: 100, q: 2, sell: true }] }), 1);
    expect([s.bars[0]!.provisional, s.trades[0]]).toEqual([true, { time: 900, usd: 200, buy: false }]);
  });

  it("adds up the book within one percent of the middle", () => {
    expect(bookNear(new Map([[99.5, 2], [50, 100]]), new Map([[100.5, 1], [200, 100]]))).toEqual({ bidUsd: 199, askUsd: 100.5 });
    expect(bookNear(new Map(), new Map([[1, 1]]))).toBeNull();
  });

  it("fires, records it with its value, and leaves the list unchanged when nothing happens", () => {
    let state = { v: 1 as const, rules: [alert({ repeat: "once" })], log: [] };
    const first = pass(state, () => sources(100), () => 1);
    expect(first.fired).toEqual([]);
    const second = pass(first.state, () => sources(106), () => 1);
    expect(second.fired.map((f) => [f.rule, f.value, f.time])).toEqual([["a", 106, 1000]]);
    expect(second.state.log).toHaveLength(1);
    expect(pass(second.state, () => sources(100), () => 1).state).toBe(second.state);
  });

  it("describes a rule in words", () => {
    expect(describeAlert(alert({ conditions: [{ kind: "price", dir: "above", level: 105 }, { kind: "news", keyword: "SEC" }], join: "or" }))).toBe("price above 105 or a headline with \"SEC\"");
  });
});
