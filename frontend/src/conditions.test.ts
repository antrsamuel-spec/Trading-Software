import { describe, expect, it } from "vitest";

import { check, fresh, type Condition, type Rule, type Snapshot } from "./live/conditions";

const M = 60_000;
const bar = (i: number, close: number, volume = 10, provisional = false) => ({ time: i * 60, open: close, high: close + 1, low: close - 1, close, volume, provisional });
const snap = (now: number, patch: Partial<Snapshot> = {}): Snapshot => ({ now, interval: "1m", alwaysOpen: true, priceDigits: 1, bars: [bar(0, 100)],
  funding: null, openInterest: [], trades: [], liquidations: [], book: null, news: [], events: [], signals: [], cumDelta: null, ...patch });
const rule = (conditions: Condition[], patch: Partial<Rule> = {}): Rule => ({ id: "r", symbol: "BTC", interval: "1m", conditions, join: "and", repeat: "always", cooldownMs: 0, expires: null, onClose: false, ...patch });
/** Runs the rule over the snapshots; true where it fired. */
const run = (r: Rule, snaps: Snapshot[]) => { let state = fresh(); return snaps.map((s) => { const got = check(r, state, s); state = got.state; return got.fired; }); };
const above: Condition = { kind: "price", dir: "above", level: 105 };
const closes = (...c: number[]) => c.map((x, i) => snap(i * M, { bars: [bar(i, x)] }));

describe("alert rules", () => {
  it("fires when something becomes true, not while it stays true, and never on the first look", () => {
    expect(run(rule([above]), closes(110, 110, 100, 106, 107))).toEqual([false, false, false, true, false]);
  });
  it("once means once; once per candle means one per candle", () => {
    expect(run(rule([above], { repeat: "once" }), closes(100, 106, 100, 106))).toEqual([false, true, false, false]);
    const inBar = [100, 106, 100, 106].map((c, i) => snap(i * 1000, { bars: [bar(0, c, 10, true)] }));
    expect(run(rule([above], { repeat: "candle" }), inBar)).toEqual([false, true, false, false]);
  });
  it("respects cooldown and expiry", () => {
    expect(run(rule([above], { cooldownMs: 10 * M }), closes(100, 106, 100, 106))).toEqual([false, true, false, false]);
    expect(run(rule([above], { expires: M / 2 }), closes(100, 106))).toEqual([false, false]);
  });
  it("on candle close ignores the forming candle", () => {
    const at = (i: number, closed: number, forming: number) => snap(i * M, { bars: [bar(i, closed), bar(i + 1, forming, 10, true)] });
    expect(run(rule([above], { onClose: true }), [at(0, 100, 200), at(0, 100, 300), at(1, 100, 200), at(2, 106, 90), at(2, 106, 80)])).toEqual([false, false, false, true, false]);
  });
  it("combines with and, or; missing data neither fires nor re-arms", () => {
    const funding: Condition = { kind: "funding", dir: "above", level: 0.05 };
    const at = (i: number, price: number, f: number | null) => snap(i * M, { bars: [bar(i, price)], funding: f });
    expect(run(rule([above, funding]), [at(0, 100, 0), at(1, 106, 0), at(2, 106, 0.1)])).toEqual([false, false, true]);
    expect(run(rule([above, funding], { join: "or" }), [at(0, 100, 0), at(1, 100, 0.1)])).toEqual([false, true]);
    expect(run(rule([funding]), [at(0, 1, 0), at(1, 1, 0.1), at(2, 1, null), at(3, 1, 0.1)])).toEqual([false, true, false, false]);
  });
  it("percent move, volume spike, indicator, open interest, cumulative delta", () => {
    const series = (values: number[], volumes: number[] = []) => values.map((_, i) => snap(i * M, { bars: values.slice(0, i + 1).map((v, k) => bar(k, v, volumes[k] ?? 10)) }));
    expect(run(rule([{ kind: "move", pct: 5, minutes: 2 }]), series([100, 101, 102, 107]))).toEqual([false, false, false, true]);
    expect(run(rule([{ kind: "move", pct: -5, minutes: 2 }]), series([100, 101, 102, 95]))).toEqual([false, false, false, true]);
    expect(run(rule([{ kind: "volume", times: 3, bars: 2 }]), series([1, 1, 1, 1], [10, 10, 10, 40]))).toEqual([false, false, false, true]);
    expect(run(rule([{ kind: "indicator", config: { id: "a", kind: "sma", params: { length: 2 } }, line: 0, dir: "above", level: 105 }]), series([100, 100, 100, 120]))).toEqual([false, false, false, true]);
    const oi = (i: number, value: number) => snap(i * M, { openInterest: [{ time: 0, value: 100 }, { time: i * M, value }] });
    expect(run(rule([{ kind: "oi", pct: 10, minutes: 1 }]), [oi(1, 101), oi(2, 120)])).toEqual([false, true]);
    expect(run(rule([{ kind: "cumdelta", dir: "below", level: -50 }]), [snap(0, { cumDelta: 0 }), snap(M, { cumDelta: -60 })])).toEqual([false, true]);
  });
  it("large trade, liquidations and book imbalance", () => {
    const t = (now: number, usd: number) => ({ time: now, usd, buy: true });
    expect(run(rule([{ kind: "trade", minUsd: 1000 }]), [snap(0), snap(M, { trades: [t(M, 2000)] }), snap(M + 1000, { trades: [t(M, 2000)] }), snap(M + 2000, { trades: [t(M, 2000), t(M + 2000, 3000)] })])).toEqual([false, true, false, true]);
    expect(run(rule([{ kind: "liquidations", minUsd: 100, minutes: 1 }]), [snap(0), snap(M, { liquidations: [{ time: M, usd: 60 }, { time: M, usd: 60 }] })])).toEqual([false, true]);
    expect(run(rule([{ kind: "imbalance", side: "bids", ratio: 3 }]), [snap(0, { book: { bidUsd: 1, askUsd: 1 } }), snap(M, { book: { bidUsd: 9, askUsd: 2 } })])).toEqual([false, true]);
  });
  it("news, calendar countdown and builder signals: each item once, and what was there at the start stays quiet", () => {
    const n = (id: string, time: number, title: string) => ({ id, time, title });
    const old = n("1", 0, "SEC approves"), next = n("2", M, "sec sues");
    expect(run(rule([{ kind: "news", keyword: "SEC" }]), [snap(0, { news: [old] }), snap(M, { news: [old] }), snap(M, { news: [next, old] }), snap(2 * M, { news: [next, old] })])).toEqual([false, false, true, false]);
    const cpi = n("cpi", 30 * M, "US CPI");
    expect(run(rule([{ kind: "event", minutes: 15, match: "cpi" }]), [snap(0, { events: [cpi] }), snap(16 * M, { events: [cpi] }), snap(17 * M, { events: [cpi] })])).toEqual([false, true, false]);
    const sig = { id: "s", time: M, side: "long" as const };
    expect(run(rule([{ kind: "strategy", id: "s", side: "long" }]), [snap(0), snap(M, { signals: [sig] }), snap(2 * M, { signals: [sig] })])).toEqual([false, true, false]);
  });
  it("does not fire again for the same event after its feed was away", () => {
    const t = { time: M, usd: 2000, buy: true };
    expect(run(rule([{ kind: "trade", minUsd: 1000 }]), [snap(0), snap(M, { trades: [t] }), snap(M + 1000), snap(M + 2000, { trades: [t] })])).toEqual([false, true, false, false]);
  });

  it("says which data is missing", () => {
    expect(check(rule([{ kind: "funding", dir: "above", level: 0 }, above]), fresh(), snap(0)).missing).toEqual(["funding"]);
  });
});
