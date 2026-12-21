import { describe, expect, it } from "vitest";

import type { FootprintBar } from "./api";
import { cleanParams, computeIndicator, newIndicator } from "./chart/indicators";
import { heavyAbsorption, highVolumeNodes, volumeByPrice } from "./chart/volumeNodes";
import shared from "./chart/volumeNodesGolden.json";
import golden from "./live/footprintGolden.json";

const flat = (time: number, low: number, high: number, volume: number) => ({ time, open: low, high, low, close: high, volume });

/** A candle of five rows of 10 from 100; `rows` gives [sold, bought] from the top row down. */
function candle(i: number, rows: [number, number][], close: number, complete = true): FootprintBar {
  const levels = rows.map(([bid, ask], k) => ({ price: 140 - 10 * k, bid, ask, unknown: 0, delta: ask - bid, total: bid + ask }));
  const bid = rows.reduce((n, r) => n + r[0], 0), ask = rows.reduce((n, r) => n + r[1], 0);
  return { time: i * 300, open: 125, high: 149, low: 100, close, volume: bid + ask, bid, ask, unknown: 0, delta: ask - bid, cumulative_delta: 0, poc: 120, trades: 10, complete, exact: true, levels };
}
const usual = (i: number) => candle(i, [[10, 10], [10, 10], [10, 10], [10, 10], [10, 10]], 125);
const history = Array.from({ length: 20 }, (_, i) => usual(i));

describe("high volume nodes (D-142)", () => {
  it("counts every unit of volume once, at the right prices", () => {
    const p = volumeByPrice([flat(0, 100, 200, 50), flat(1, 150, 160, 30), flat(2, 120, 120, 7)], 10)!;
    expect(p.volume.reduce((a, b) => a + b, 0)).toBeCloseTo(87, 9);
    const inside = p.volume.reduce((n, v, k) => { const at = (p.first + k) * p.step; return n + (at >= 150 && at < 160 ? v : 0); }, 0);
    expect(inside).toBeCloseTo(30 + 5, 9);
  });

  it("finds two busy areas and names their prices and shares", () => {
    const bars = [flat(0, 100, 200, 100), ...Array.from({ length: 10 }, (_, i) => flat(i + 1, 118, 122, 30)), ...Array.from({ length: 10 }, (_, i) => flat(i + 11, 170, 176, 20))];
    const nodes = highVolumeNodes(bars, 300, 4);
    expect(nodes).toHaveLength(2);
    const [up, low] = nodes as [typeof nodes[number], typeof nodes[number]];
    expect(up.peak).toBeGreaterThan(170); expect(up.peak).toBeLessThan(176);
    expect(low.peak).toBeGreaterThan(118); expect(low.peak).toBeLessThan(122);
    expect(low.share).toBeGreaterThan(up.share);
    expect(highVolumeNodes(bars, 300, 1).map((n) => n.peak)).toEqual([low.peak]);   // the strongest stays
  });

  it("looks only at the last candles, and evenly spread volume has no node", () => {
    const bars = [flat(0, 118, 122, 9999), ...Array.from({ length: 30 }, (_, i) => flat(i + 1, 100, 200, 10))];
    expect(highVolumeNodes(bars, 30, 4)).toEqual([]);
    expect(highVolumeNodes(bars, 31, 4)[0]!.since).toBe(0);
    expect(highVolumeNodes([], 30, 4)).toEqual([]);
  });

  it("uses a footprint's real rows instead of the spread where there are any", () => {
    const bar = { ...usual(1), levels: [{ price: 140, bid: 0, ask: 1, unknown: 0, delta: 1, total: 1 }, { price: 100, bid: 0, ask: 99, unknown: 0, delta: 99, total: 99 }] };
    const real = highVolumeNodes([bar], 10, 1, new Map([[bar.time, bar]]), 10)[0]!;
    expect(real.peak).toBeGreaterThan(100); expect(real.peak).toBeLessThan(110);
    expect(real.share).toBeGreaterThan(0.6);
    expect(highVolumeNodes([bar], 10, 1)).toEqual([]);
  });
});

describe("heavy absorption (D-142)", () => {
  const absorbedLow: [number, number][] = [[10, 10], [10, 10], [10, 10], [10, 10], [60, 10]];
  it("marks heavy selling at the low that did not push the price down", () => {
    expect(heavyAbsorption([...history, candle(20, absorbedLow, 145)], 2.5, 20, 10)).toEqual([{ time: 6000, side: "sell", price: 100, volume: 60, times: 6 }]);
  });
  it("marks heavy buying at the high the same way", () => {
    expect(heavyAbsorption([...history, candle(20, [[10, 60], [10, 10], [10, 10], [10, 10], [10, 10]], 105)], 2.5, 20, 10)).toEqual([{ time: 6000, side: "buy", price: 140, volume: 60, times: 6 }]);
  });
  it("does not mark a candle that closed at its low, two-sided trading, or usual volume", () => {
    for (const c of [candle(20, absorbedLow, 101), candle(20, [[10, 10], [10, 10], [10, 10], [10, 10], [60, 60]], 145), usual(20)]) expect(heavyAbsorption([...history, c], 2.5, 20, 10)).toEqual([]);
  });
  it("waits for the candle to finish and for enough candles before it", () => {
    expect(heavyAbsorption([...history, candle(20, absorbedLow, 145, false)], 2.5, 20, 10)).toEqual([]);
    expect(heavyAbsorption([...history.slice(0, 9), candle(9, absorbedLow, 145)], 2.5, 20, 10)).toEqual([]);
  });
  it("later candles never change an earlier mark", () => {
    const bars = [...history, candle(20, absorbedLow, 145), usual(21), candle(22, absorbedLow, 145), usual(23)];
    const all = heavyAbsorption(bars, 2, 20, 10);
    for (let n = 1; n <= bars.length; n++) expect(heavyAbsorption(bars.slice(0, n), 2, 20, 10)).toEqual(all.filter((m) => m.time < n * 300));
  });
  it("reads the engine's own footprint bars", () => {
    const bars = golden.bars as FootprintBar[];
    expect(bars.every((b) => b.levels.every((l, i) => i === 0 || l.price < b.levels[i - 1]!.price))).toBe(true);   // rows from the top down, as `edge` expects
  });
  it("without trades there is nothing to mark, and old settings are put in range", () => {
    expect(computeIndicator(newIndicator("absorption", []), [flat(0, 1, 2, 3)], "5m", true, 2).absorbed).toEqual([]);
    expect(cleanParams("hvn", { candles: 1, most: 99 })).toEqual({ candles: 20, most: 10 });
  });
});

describe("chart and builder agree (D-142)", () => {
  // The same file is checked by tests/test_volume_nodes.py with the engine's own code.
  it("finds the reference file's nodes and marks", () => {
    for (const c of shared.nodes) expect(highVolumeNodes(shared.bars, c.candles, c.most).map(({ since: _, ...n }) => n)).toEqual(c.expected);
    const bars = shared.footprint.map((b) => ({ ...b, complete: true, levels: b.levels.map((l) => ({ ...l, unknown: 0, delta: l.ask - l.bid, total: l.bid + l.ask })) })) as unknown as FootprintBar[];
    for (const c of shared.absorption) expect(heavyAbsorption(bars, c.strength, c.before, shared.row_size).map(({ time, side, times }) => ({ time, side, times }))).toEqual(c.expected);
  });
});
