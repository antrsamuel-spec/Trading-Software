import { describe, expect, it } from "vitest";
import { BubbleLog, bubbleMarks } from "./chart/bubbles";
import { tapeRows } from "./chart/tapeSettings";

let id = 0;
const t = (at: number, p: number, q: number, sell = false) => ({ id: ++id, t: at, p, q, sell });

describe("large trades", () => {
  it("adds up what one order took at one moment, across prices, and keeps the large ones", () => {
    const log = new BubbleLog();
    log.add([t(1000, 100, 2), t(1000, 101, 6), t(1000, 101, 1, true), t(1001, 100, 3)], 4);
    expect(log.list(500)).toEqual([{ t: 1000, p: 100.75, usd: 806, sell: false }]);
  });

  it("reads each new trade once, also when the next piece of an order arrives later", () => {
    const log = new BubbleLog(), all = [t(1000, 100, 3)];
    log.add(all, 1);
    expect(log.list(500)).toEqual([]);
    all.push(t(1000, 100, 3));
    log.add(all, 2);
    log.add(all, 2);
    expect(log.list(500).map((b) => b.usd)).toEqual([600]);
  });

  it("draws one mark per order on its candle, bigger for more money, red for sellers", () => {
    const marks = bubbleMarks([{ t: 125_000, p: 100, usd: 1000, sell: false }, { t: 61_000, p: 99, usd: 16_000, sell: true }], "1m", 1000, "green", "red");
    expect(marks.map((m) => [m.time, m.price, m.color, m.size])).toEqual([[60, 99, "red", 4], [120, 100, "green", 1]]);
  });

  it("the trade list can add up one order the same way", () => {
    const rows = tapeRows([t(1000, 100, 2), t(1000, 101, 6), t(1002, 101, 1)], { min: 0, big: 1e9, merge: -1, most: 10 });
    expect(rows.map((r) => [r.q, r.p, r.count])).toEqual([[1, 101, 1], [8, 100.75, 2]]);
  });
});
