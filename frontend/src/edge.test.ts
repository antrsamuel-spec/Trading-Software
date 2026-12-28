import { describe, expect, it } from "vitest";

import type { Candle } from "./terminal/compare";
import { calmChanges, distances, fit, follow, lagged, leadRow, likeRecord, luckyAtMost, monthly, pairTests, pairView, readySeries, returning, seasons, similar, slotOf } from "./terminal/edge";

/** Random numbers that are the same every time. */
function random(seed: number) {
  let s = seed >>> 0;
  const next = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  const normal = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return { next, normal };
}
const START = Date.UTC(2025, 11, 1) / 1000; // a Monday
const candlesOf = (moves: readonly number[], step = 3600, start = START): Candle[] => {
  let p = 100;
  return moves.map((m, i) => { const open = p; p *= Math.exp(m); return { time: start + i * step, open, high: Math.max(open, p), low: Math.min(open, p), close: p, volume: 1 }; });
};

describe("SEAS", () => {
  it("knows the weekday and hour on another clock", () => {
    expect(slotOf(START, 0)).toEqual({ day: 0, hour: 0 });
    expect(slotOf(START, -5 * 3600)).toEqual({ day: 6, hour: 19 });
    expect(slotOf(Date.UTC(2026, 11, 25, 15, 59) / 1000, 0)).toEqual({ day: 4, hour: 15 });
  });
  it("finds an hour that rises and one that swings, and says how much is luck", () => {
    const r = random(1), weeks = 40;
    const moves = Array.from({ length: weeks * 168 }, (_, i) => { const h = i % 24, d = Math.floor((i % 168) / 24); return r.normal() * (h === 14 ? 0.012 : 0.003) + (d === 4 && h === 9 ? 0.006 : 0); });
    const s = seasons(candlesOf(moves), () => 0)!;
    const best = s.cells.flatMap((row, d) => row.map((c, h) => ({ d, h, t: (c.mean - s.all.mean) / c.error }))).sort((a, b) => b.t - a.t)[0]!;
    expect(best).toMatchObject({ d: 4, h: 9 });
    expect(s.hours[14]!.size).toBeGreaterThan(3 * s.hours[3]!.size);
    expect(s.cells[4]![9]!.count).toBe(weeks);
    // The size of the swings repeats from half to half, the direction (but for one hour) does not.
    expect(s.repeats.size!).toBeGreaterThan(0.8);
    expect(Math.abs(s.repeats.mean!)).toBeLessThan(0.45);
    expect(s.luck).toBeCloseTo(8.4);
    expect(s.luckHigh).toBe(13);
  });
  it("needs four weeks", () => { expect(seasons(candlesOf(Array(24 * 27).fill(0.001)), () => 0)).toBeNull(); });
  it("puts months in a table and leaves out the one that began in the middle", () => {
    const from = Date.UTC(2024, 9, 15) / 1000, now = Date.UTC(2026, 1, 10), days = Math.round((now / 1000 - from) / 86_400);
    const daily = candlesOf(Array.from({ length: days }, () => 0.001), 86_400, from), m = monthly(daily, now)!;
    expect(m.years.map((y) => y.year)).toEqual([2024, 2025, 2026]);
    expect(m.years[0]!.months[9]).toBeNull();                                   // October 2024 began on the 15th
    expect(m.years[0]!.months[10]).toBeCloseTo((Math.exp(0.03) - 1) * 100);      // November has 30 days
    expect(m.average[1]).toMatchObject({ count: 1 });                            // February 2026 has not ended
    expect(m.open).toEqual([2026, 1]);
    expect(m.years[1]!.total).toBeCloseTo((Math.exp(0.365) - 1) * 100);
  });
});

describe("LEAD", () => {
  const r = random(2), n = 4000, a = Array.from({ length: n }, () => r.normal() * 0.001);
  const b = a.map((x, i) => 0.6 * x + 0.35 * (a[i - 1] ?? 0) + r.normal() * 0.0008);
  it("sees which market moves first, and by how much", () => {
    const x = calmChanges(candlesOf(a, 60), 60), y = calmChanges(candlesOf(b, 60), 60), l = lagged(x, y, 3), at = (k: number) => l.find((v) => v.lag === k)!;
    expect(l.map((v) => v.lag)).toEqual([-3, -2, -1, 0, 1, 2, 3]);
    expect(at(1).value).toBeGreaterThan(0.25);
    expect(at(1).value / at(1).error).toBeGreaterThan(8);
    for (const k of [-3, -2, -1, 2, 3]) expect(Math.abs(at(k).value)).toBeLessThan(4 * at(k).error);
    const row = leadRow(candlesOf(a, 60), candlesOf(b, 60), 60)!, back = leadRow(candlesOf(b, 60), candlesOf(a, 60), 60)!;
    expect(row.net).toBeGreaterThan(0.25);
    expect(back.net).toBeCloseTo(-row.net, 6);
    expect(row.together).toBeCloseTo(at(0).value, 6);
  });
  it("counts what is left for somebody who reacts", () => {
    const f = follow(calmChanges(candlesOf(a, 60), 60), calmChanges(candlesOf(b, 60), 60))!;
    expect(f.count).toBeGreaterThan(180);
    expect(f.from).toBeCloseTo(0.196, 1);                                 // the top 5 % of a normal move of 0.1 %
    expect(f.next).toBeCloseTo(0.35 * 0.233, 1);
    expect(f.next).toBeGreaterThan(4 * f.error);
  });
  it("leaves out a gap in the candles and cuts wild ones", () => {
    const c = candlesOf([0.001, -0.001, 0.001, 0.5, 0.001, -0.001, 0.001], 60);
    c[5] = { ...c[5]!, time: c[5]!.time + 600 }; c[6] = { ...c[6]!, time: c[6]!.time + 600 };
    const v = calmChanges(c, 60);
    expect(v[0]).toBeNull();
    expect(v[5]).toBeNull();
    expect(v[3]!).toBeLessThan(1);
  });
});

describe("LIKE", () => {
  it("finds the stretch that has the same shape at another size", () => {
    const r = random(3), n = 1500, w = 40, moves = Array.from({ length: n }, () => r.normal() * 0.002), shape = moves.slice(n - w);
    shape.forEach((m, i) => { moves[600 + i] = m * 3; });                  // the same way, three times as wild
    for (let i = 0; i < 10; i++) moves[640 + i] = 0.009;                    // and then it rose
    const close = candlesOf(moves).map((c) => c.close), ready = readySeries(close), found = similar(ready, n - 1, w, 10, 5);
    expect(found[0]!.at).toBe(639);
    expect(found[0]!.distance).toBeLessThan(0.01);
    expect(found[0]!.after[9]).toBeCloseTo(3, 1);                          // 9 % in swings that were three times as large
    expect(found.length).toBe(5);
    const at = found.map((f) => f.at).sort((p, q) => p - q);
    for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThanOrEqual(w / 2);
    expect(Math.max(...at)).toBeLessThanOrEqual(n - 1 - 10);
  });
  it("keeps an honest record: half right on random prices, better when the past repeats", () => {
    const r = random(4), n = 4000, noise = readySeries(candlesOf(Array.from({ length: n }, () => r.normal() * 0.002)).map((c) => c.close)), a = likeRecord(noise, 24, 6, 15, 120)!;
    expect(a.tries).toBeGreaterThan(100);
    expect(a.right).toBeGreaterThan(0.36);
    expect(a.right).toBeLessThan(0.64);
    // Fifteen random ways: the sixteenth ends between them 14 times in 16.
    expect(a.fair).toBeCloseTo(14 / 16, 6);
    expect(Math.abs(a.inside - a.fair)).toBeLessThan(0.1);
    const wave = readySeries(candlesOf(Array.from({ length: n }, (_, i) => 0.002 * Math.sin(i / 9) + r.normal() * 0.0006)).map((c) => c.close)), b = likeRecord(wave, 24, 6, 15, 120)!;
    expect(b.right).toBeGreaterThan(b.chance);
    expect(b.right).toBeGreaterThan(0.85);
    expect(b.link!).toBeGreaterThan(0.8);
  });
  it("never looks ahead: later prices do not change an earlier search", () => {
    const r = random(5), moves = Array.from({ length: 900 }, () => r.normal() * 0.002), c = candlesOf(moves).map((x) => x.close), changed = c.map((x, i) => (i > 700 ? x * 2 : x));
    expect(similar(readySeries(c), 700, 30, 8, 6)).toEqual(similar(readySeries(changed), 700, 30, 8, 6));
  });
});

describe("PAIR", () => {
  const r = random(6), n = 3000, b = Array.from({ length: n }, () => r.normal() * 0.004);
  const tied = (() => { let gap = 0, last = 0; return b.map((x) => { gap = 0.95 * gap + r.normal() * 0.003; const m = 1.3 * x + gap - last; last = gap; return m; }); })();
  const loose = Array.from({ length: n }, (_, i) => 1.3 * b[i]! + r.normal() * 0.003);
  it("fits a line and measures the way back", () => {
    expect(fit([1, 2, 3, 4], [3, 5, 7, 9])).toEqual({ alpha: 1, beta: 2 });
    let v = 0;
    const back = returning(Array.from({ length: 5000 }, () => (v = 0.9 * v + r.normal())))!;
    expect(Math.abs(back.half! - Math.log(0.5) / Math.log(0.9))).toBeLessThan(1);   // 6.6 candles; estimated from 5,000 values
    expect(back.t).toBeLessThan(-10);
    let w = 0;
    expect(returning(Array.from({ length: 5000 }, () => (w += r.normal())))!.t).toBeGreaterThan(-3.5);
  });
  it("tells two markets that belong together from two that only move alike", () => {
    const yes = pairView(candlesOf(tied), candlesOf(b), 100)!, no = pairView(candlesOf(loose), candlesOf(b), 100)!;
    expect(yes.beta).toBeCloseTo(1.3, 1);
    expect(yes.first!.t).toBeLessThan(-6);
    expect(yes.rest!.t).toBeLessThan(-6);
    expect(yes.first!.half!).toBeCloseTo(13.5, -1);
    expect(no.first!.t).toBeGreaterThan(-3.34);
    expect(no.link!).toBeGreaterThan(0.8);                                  // moving alike is not belonging together
  });
  it("measures what the way back paid, in both parts", () => {
    const v = pairView(candlesOf(tied), candlesOf(b), 100)!, t = pairTests(v, 12), two = t.find((x) => x.from === 2)!;
    expect(two.first!.count).toBeGreaterThan(15);
    expect(two.first!.right).toBeGreaterThan(0.6);
    expect(two.rest!.mean).toBeGreaterThan(2 * two.rest!.error);
    expect(t.map((x) => x.from)).toEqual([1.5, 2, 2.5, 3]);
  });
  it("uses only the past for the distance", () => {
    expect(distances([1, 2, 3, 4], 3)).toEqual([null, null, 1, 1]);
    const v = pairView(candlesOf(tied), candlesOf(b), 100)!, short = pairView(candlesOf(tied).slice(0, 1800), candlesOf(b).slice(0, 1800), 100)!;
    expect(short.z.slice(100, 200).length).toBe(v.z.slice(100, 200).length);
  });
});

it("knows how lucky luck gets", () => {
  expect(luckyAtMost(100, 0.5)).toBe(58);
  expect(luckyAtMost(168, 0.05)).toBe(13);
});
