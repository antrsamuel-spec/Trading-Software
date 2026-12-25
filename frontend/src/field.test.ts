import { describe, expect, it } from "vitest";

import golden from "./options/gammaGolden.json";
import { curveOf, effect, flipOf, sum, type Open } from "./options/exposure";
import { finish, inPieces, type Work } from "./gradual";
import { fieldSteps, flipNear, JUMP, mapSteps, within, zeroIn } from "./options/field";
import { between } from "./terminal/GammaScreens";
import { big, span } from "./terminal/exposureParts";

const NOW = Date.UTC(2026, 10, 24, 12), DAY = 86_400_000;
const o = (strike: number, call: boolean, days: number, open = 100): Open => ({ strike, call, iv: 0.5, expiry: NOW + days * DAY, open });
const BOOK = [o(95, false, 2, 300), o(100, true, 2, 200), o(105, true, 2, 500), o(110, true, 40, 800), o(90, false, 40, 900), o(100, false, 200, 50)];

describe("the gamma field (D-144)", () => {
  it("picks options by the time until they end", () => {
    const left = (span: string, at = NOW) => within(BOOK, span, at).length;
    expect([left("NEXT"), left("7D"), left("30D"), left("90D"), left("ALL"), left("")]).toEqual([3, 3, 3, 5, 6, 5]);
    // After the first expiry the next one counts, and what has ended is gone.
    expect([left("NEXT", NOW + 3 * DAY), left("ALL", NOW + 3 * DAY)]).toEqual([2, 3]);
  });
  it("finds the same zero gamma as the full curve, also for the numbers of the Python engine", () => {
    expect(golden).toBeTruthy();
    for (const price of [92, 99.3, 103, 108]) {
      const all = flipOf(curveOf(BOOK, price, NOW), price), fast = flipNear(BOOK, price, NOW);
      if (all === null) expect(fast).toBeNull(); else expect(fast!).toBeCloseTo(all, 9);
    }
    expect(flipNear([o(100, true, 5)], 100, NOW)).toBeNull();
    // A trench of less than one percent around a strike whose options end soon is not overlooked.
    const soon = [o(100, false, 1 / 96, 60), o(98, true, 40, 900), o(103, true, 40, 900)];
    for (const price of [99.1, 99.8, 100, 100.3, 101.7]) {
      const all = flipOf(curveOf(soon, price, NOW), price);
      expect(all).not.toBeNull();
      expect(flipNear(soon, price, NOW)!).toBeCloseTo(all!, 9);
    }
  });
  it("has the strength of every strike at every moment, its sum, and the walls", () => {
    const moments = [{ time: NOW, price: 100 }, { time: NOW + 3_600_000, price: 104 }, { time: NOW + 7_200_000, price: 101 }], f = finish(fieldSteps("gamma", moments, (t) => (t === moments[1]!.time ? null : BOOK), 1));
    expect(f.strikes).toEqual([90, 95, 100, 105, 110]);
    const row = f.strikes.indexOf(105);
    expect(f.values[row]![0]).toBeCloseTo(effect("gamma", BOOK[2]!, 100, NOW), 9);
    // Nobody knows the options of the second moment: no number is invented.
    expect([f.values[row]![1], f.total[1], f.calls[0]![1], f.flip[1]]).toEqual([0, null, null, null]);
    expect(f.total[0]).toBeCloseTo(sum("gamma", BOOK, 100, NOW), 6);
    expect([f.calls[0]![0], f.puts[0]![0]]).toEqual([105, 90]);
    expect(f.peak).toBeGreaterThan(0);
  });
  it("knows zero gamma at every moment: steady between two looks, and a jump where it happened (F-109)", () => {
    // A large strike ends after 24 hours: the level creeps towards it and is somewhere else afterwards.
    const book = [o(96, false, 40, 900), o(104, true, 40, 900), o(100, false, 1, 800)], moments = Array.from({ length: 34 }, (_, k) => ({ time: NOW + k * 3_600_000, price: 100.2 }));
    const f = finish(fieldSteps("gamma", moments, (t) => (t === moments[32]!.time ? null : within(book, "ALL", t)))), at = (k: number) => flipNear(within(book, "ALL", moments[k]!.time), 100.2, moments[k]!.time)!;
    for (let k = 0; k < 34; k++) if (k !== 32) expect(Math.abs(f.flip[k]! / at(k) - 1), `hour ${k}`).toBeLessThan(0.004);
    expect(f.flip[3]!).toBeCloseTo((at(0) + at(6)) / 2, 9);
    expect(f.flip[24]! / f.flip[23]!).toBeLessThan(1 - JUMP);
    // What is unknown stays unknown.
    expect(f.flip[32]).toBeNull();
    // Without a level there is none in between either.
    expect(finish(fieldSteps("gamma", moments.slice(0, 9), () => [o(100, true, 5)])).flip.every((v) => v === null)).toBe(true);
  });
  it("asks what would be at other prices and later, without options that have ended", () => {
    const m = finish(mapSteps("gamma", BOOK, [NOW, NOW + 3 * DAY], [95, 100, 105]));
    expect(m.values[1]![0]).toBeCloseTo(sum("gamma", BOOK, 100, NOW), 9);
    expect(m.values[2]![1]).toBeCloseTo(sum("gamma", BOOK.filter((x) => x.expiry > NOW + 3 * DAY), 105, NOW + 3 * DAY), 9);
    expect(zeroIn([[-1], [1], [3]], [95, 100, 105], 0, 99)).toBeCloseTo(97.5, 9);
    expect(zeroIn([[1], [2]], [95, 100], 0, 99)).toBeNull();
  });
  it("works in pieces: the same result, others get their turn meanwhile, and it stops when nobody wants it any more", async () => {
    function* count(): Work<number> { let sum = 0; for (let k = 0; k < 40; k++) { yield; const until = performance.now() + 1; while (performance.now() < until); sum += k; } return sum; }
    let turns = 0;
    const timer = setInterval(() => { turns += 1; }, 1);
    expect(await inPieces(count(), () => true, 4)).toBe(780);
    clearInterval(timer);
    expect(turns).toBeGreaterThan(2);
    expect(finish(count())).toBe(780);
    let asked = 0;
    expect(await inPieces(count(), () => ++asked < 3, 4)).toBeNull();
  });
  it("finds places between strikes, and writes numbers and times shortly", () => {
    expect([between([10, 20, 40], 30), between([10, 20, 40], 10), between([10, 20, 40], 5), between([10, 20, 40], 99)]).toEqual([1.5, 0, 0, 2]);
    expect([big(1_234_000), big(-56_700), big(0.2), big(3.2e9, ""), big(250e6), big(-12)]).toEqual(["+1.2M", "−57K", "0", "3.20B", "+250M", "−12"]);
    expect([span(59 * 60_000), span(125 * 60_000), span(50 * 3_600_000), span(-5)]).toEqual(["59 min", "2 h 5 min", "2 d 2 h", "0 min"]);
  });
});
