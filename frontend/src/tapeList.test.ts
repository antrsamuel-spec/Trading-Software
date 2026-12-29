/** The trade-list window (W3, D-180): which trades are listed, merged and marked. */
import { describe, expect, it } from "vitest";

import { tapeModel, tapeRows } from "./chart/tapeSettings";

const t = (id: number, ms: number, p: number, q: number, sell = false) => ({ id, t: ms, p, q, sell });
const trades = [t(1, 1000, 100, 1), t(2, 1010, 100, 2), t(3, 1020, 100, 3, true), t(4, 5000, 101, 50), t(5, 5001, 101, 0.01, true)];

describe("trade list", () => {
  it("lists the newest first and no more than asked", () => {
    expect(tapeRows(trades, { min: 0, big: 1e9, merge: 0, most: 3 }).map((r) => r.id)).toEqual([5, 4, 3]);
  });
  it("hides small trades and marks big ones by their value", () => {
    const rows = tapeRows(trades, { min: 150, big: 5000, merge: 0, most: 50 });
    expect(rows.map((r) => [r.id, r.big])).toEqual([[4, true], [3, false], [2, false]]);
  });
  it("adds up trades of one side at one price that came within the given time", () => {
    const rows = tapeRows(trades, { min: 0, big: 1e9, merge: 100, most: 50 });
    expect(rows.map((r) => [r.id, r.q, r.count])).toEqual([[5, 0.01, 1], [4, 50, 1], [3, 3, 1], [2, 3, 2]]);
    // merged before the size filter: two small trades can together pass it
    expect(tapeRows(trades, { min: 250, big: 1e9, merge: 100, most: 50 }).map((r) => r.id)).toEqual([4, 3, 2]);
  });
  it("starts with every column and keeps only sensible choices", () => {
    expect([tapeModel.value({}, "tape.time"), tapeModel.value({}, "tape.min"), tapeModel.value({}, "tape.merge")]).toEqual([true, 0, "0"]);
    expect(tapeModel.clean({ "tape.big": 250000, "tape.merge": "7", junk: 1 })).toEqual({ "tape.big": 250000 });
  });
});
