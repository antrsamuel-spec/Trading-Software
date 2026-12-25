import { describe, expect, it } from "vitest";

import { byStrike, curveOf, effect, fieldOf, flipOf, levelsOf, maxPain, MEASURES, strikesNear, sum, sweep, type Open } from "./options/exposure";
import golden from "./options/gammaGolden.json";
import { greeks, YEAR_MS } from "./options/pricing";

// gammaGolden.json: 140 invented options and what the Python engine (options/gamma.py) makes of them.
const { now, price, options, expected } = golden as { now: number; price: number; options: Open[]; expected: { total: number; flip: number; call_wall: number; put_wall: number;
  by_strike: { strike: number; call: number; put: number; net: number; callOpen: number; putOpen: number }[]; profile: { price: number; total_gex: number }[] } };

describe("what open options mean for those who hedge them (D-144)", () => {
  it("gives the numbers of the Python engine", () => {
    const l = levelsOf(options, price, now), rows = byStrike(options, "gamma", price, now), curve = curveOf(options, price, now);
    expect(l.total / expected.total).toBeCloseTo(1, 10);
    expect(l.flip! / expected.flip).toBeCloseTo(1, 10);
    expect([l.calls[0], l.puts[0]]).toEqual([expected.call_wall, expected.put_wall]);
    expect(rows.map((r) => r.strike)).toEqual(expected.by_strike.map((r) => r.strike));
    rows.forEach((r, k) => { const e = expected.by_strike[k]!; for (const key of ["call", "put", "net", "callOpen", "putOpen"] as const) expect(r[key], `${r.strike} ${key}`).toBeCloseTo(e[key], 4); });
    expected.profile.forEach((p, k) => { expect(curve[k * 20]!.price).toBeCloseTo(p.price, 6); expect(curve[k * 20]!.total).toBeCloseTo(p.total_gex, 4); });
  });
  it("measures what the Greeks say: vanna and charm are slopes of delta", () => {
    const [f, k, v, t] = [100, 112, 0.7, 0.3], h = 1e-4;
    for (const kind of ["call", "put"] as const) {
      const g = greeks(kind, f, k, v, t);
      expect((greeks(kind, f, k, v + h, t).delta - greeks(kind, f, k, v - h, t).delta) / (2 * h) / 100).toBeCloseTo(g.vanna, 8);
      expect((greeks(kind, f, k, v, t - h).delta - greeks(kind, f, k, v, t + h).delta) / (2 * h) / 365).toBeCloseTo(g.charm, 8);
      const o: Open = { strike: k, call: kind === "call", iv: v, expiry: now + t * YEAR_MS, open: 3 }, s = kind === "call" ? 3 : -3;
      expect(effect("gamma", o, f, now)).toBeCloseTo(s * g.gamma * f * f * 0.01, 9);
      expect(effect("gross", o, f, now)).toBeCloseTo(3 * g.gamma * f * f * 0.01, 9);
      expect(effect("delta", o, f, now)).toBeCloseTo(-s * g.delta * f, 9);
      expect(effect("vanna", o, f, now)).toBeCloseTo(-s * g.vanna * f, 9);
      expect(effect("charm", o, f, now)).toBeCloseTo(-s * g.charm * f, 9);
      expect(effect("theta", o, f, now)).toBeCloseTo(s * g.theta, 9);
    }
  });
  it("counts nothing for options that have ended or have no volatility", () => {
    const o: Open = { strike: 100, call: true, iv: 0.5, expiry: now, open: 5 };
    for (const m of MEASURES) expect([effect(m, o, 100, now), effect(m, { ...o, expiry: now + 1e9, iv: 0 }, 100, now), effect(m, { ...o, expiry: now + 1e9, open: 0 }, 100, now)]).toEqual([0, 0, 0]);
  });
  it("gives the same for many prices at once as one by one, for every measure", () => {
    const soon = options.map((o, k) => (k % 3 ? o : { ...o, expiry: now + 3_600_000 * (1 + (k % 7)) })), prices = Array.from({ length: 41 }, (_, k) => price * (0.6 + 0.02 * k));
    for (const m of MEASURES) for (const at of [now, now + 2 * 3_600_000]) {
      const one = prices.map((p) => sum(m, soon, p, at)), all = sweep(m, soon, prices)(at), largest = Math.max(...one.map(Math.abs));
      expect(largest).toBeGreaterThan(0);
      one.forEach((v, k) => expect(Math.abs(all[k]! - v) / largest, `${m} at ${prices[k]}`).toBeLessThan(1e-11));
    }
  });
  it("finds the price at which the options pay out least", () => {
    const at = (strike: number, call: boolean, open: number): Open => ({ strike, call, iv: 0.5, expiry: now + 1e9, open });
    // At 90: puts 100 pay 10·10. At 100: calls 90 pay 10·1. At 110: calls 90 pay 20·1 and calls 100 pay 10·8.
    expect(maxPain([at(90, true, 1), at(100, true, 8), at(100, false, 10), at(110, false, 0)])).toBe(100);
    expect(maxPain([])).toBeNull();
  });
  it("finds the change of sign nearest to the price, or none", () => {
    const c = (...t: number[]) => t.map((total, k) => ({ price: 100 + k * 10, total }));
    expect(flipOf(c(-1, 1, 1, -3, 1), 125)).toBeCloseTo(122.5, 9);
    expect(flipOf(c(1, 2, 3), 110)).toBeNull();
  });
  it("draws the same numbers over time that the list shows for one moment", () => {
    const strikes = strikesNear(byStrike(options, "gamma", price, now), price, 0.1, 6), later = now + 6 * 3_600_000, field = fieldOf("charm", strikes, [{ time: now, price }, { time: later, price: price * 1.01 }], () => options);
    expect(strikes.length).toBe(6);
    const rows = new Map(byStrike(options, "charm", price * 1.01, later).map((r) => [r.strike, r.net]));
    strikes.forEach((s, r) => expect(field[r]![1]).toBeCloseTo(rows.get(s)!, 6));
    expect(sum("gamma", options, price, now)).toBeCloseTo(expected.total, 4);
  });
});
