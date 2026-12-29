import { describe, expect, it } from "vitest";

import { computeIndicator, DEF, newIndicator } from "./chart/indicators";
import { LEVEL_LINES, levelSeries, niceStep, type LevelBar } from "./chart/keyLevels";

const H = 3600;
const at = (iso: string) => Date.parse(iso) / 1000;
/** Hourly bars from `from`; price is the hours since then, so highs and lows say which hours were counted. */
const hours = (from: string, n: number): LevelBar[] => Array.from({ length: n }, (_, i) => ({ time: at(from) + i * H, open: 100 + i, high: 101 + i, low: 99 + i, close: 100.5 + i }));
const off = Object.fromEntries(DEF.levels.params.map((p) => [p.key, p.value]));
const line = (bars: LevelBar[], name: string, params: Record<string, number> = {}) => {
  const all = levelSeries(bars, "1h", { ...off, ...params });
  return (iso: string) => all.find((l) => l.name === name)!.values[bars.findIndex((b) => b.time === at(iso))];
};

describe("automatic key levels", () => {
  const bars = hours("2026-03-02T00:00:00Z", 72);   // Monday, three whole days
  it("shows yesterday's high, low and close, and only once yesterday is known in full", () => {
    const on = { prevDay: 1, opens: 1 };
    expect(line(bars, "Previous day high", on)("2026-03-02T23:00:00Z")).toBeNull();
    expect(line(bars, "Previous day high", on)("2026-03-03T00:00:00Z")).toBe(124);
    expect(line(bars, "Previous day low", on)("2026-03-03T23:00:00Z")).toBe(99);
    expect(line(bars, "Previous day close", on)("2026-03-04T05:00:00Z")).toBe(147.5);
    expect(line(bars, "Day open", on)("2026-03-04T05:00:00Z")).toBe(148);
    // History that begins at noon says nothing about that day.
    const late = hours("2026-03-02T12:00:00Z", 36);
    expect(line(late, "Previous day high", on)("2026-03-03T05:00:00Z")).toBeNull();
    expect(line(late, "Day open", on)("2026-03-02T13:00:00Z")).toBeNull();
  });
  it("counts weeks from Monday and months from their first day", () => {
    const long = hours("2026-02-23T00:00:00Z", 24 * 15);   // Monday 23 February to 9 March
    const on = { prevWeek: 1, prevMonth: 1, opens: 1 };
    expect(line(long, "Previous week low", on)("2026-03-02T00:00:00Z")).toBe(99);
    expect(line(long, "Previous week high", on)("2026-03-05T00:00:00Z")).toBe(101 + 24 * 7 - 1);
    expect(line(long, "Week open", on)("2026-03-05T00:00:00Z")).toBe(100 + 24 * 7);
    // February did not begin inside this history, so there is no previous month to show in March.
    expect(line(long, "Previous month high", on)("2026-03-02T00:00:00Z")).toBeNull();
  });
  it("keeps a session's range in its own town's hours, across the clock change", () => {
    // London opens at 08:00 local: 08:00 UTC in winter, 07:00 UTC after the clocks go forward on 29 March 2026.
    const spring = hours("2026-03-27T00:00:00Z", 24 * 4);
    const high = line(spring, "London high", { london: 1, londonFrom: 8, londonTo: 9 });
    const i = (iso: string) => (at(iso) - at("2026-03-27T00:00:00Z")) / H;
    expect(high("2026-03-27T08:00:00Z")).toBe(101 + i("2026-03-27T08:00:00Z"));
    expect(high("2026-03-27T20:00:00Z")).toBe(101 + i("2026-03-27T08:00:00Z"));
    expect(high("2026-03-30T07:00:00Z")).toBe(101 + i("2026-03-30T07:00:00Z"));
    expect(high("2026-03-30T08:00:00Z")).toBe(101 + i("2026-03-30T07:00:00Z"));
    expect(high("2026-03-27T03:00:00Z")).toBeNull();
  });
  it("opening range: the day's first minutes, then held", () => {
    const h = line(bars, "Opening range high", { openingRange: 120 }), l = line(bars, "Opening range low", { openingRange: 120 });
    expect([h("2026-03-03T00:00:00Z"), h("2026-03-03T01:00:00Z"), h("2026-03-03T09:00:00Z"), l("2026-03-03T09:00:00Z")]).toEqual([125, 126, 126, 123]);
  });
  it("round numbers around the latest price, and nothing that is switched off", () => {
    expect([niceStep(48_900), niceStep(1570), niceStep(0.76)]).toEqual([500, 20, 0.01]);
    const all = levelSeries(bars, "1h", { ...off, round: 1 });
    expect(all.map((l) => l.name)).toEqual(LEVEL_LINES);
    expect(all.find((l) => l.name === "Round number above")!.values[0]).toBeGreaterThan(all.find((l) => l.name === "Round number below")!.values[0]!);
    expect(levelSeries(bars, "1h", { ...off, prevDay: 0, opens: 0 }).every((l) => l.values.every((v) => v === null))).toBe(true);
  });
  it("is an indicator like the others", () => {
    const out = computeIndicator(newIndicator("levels", []), bars.map((b) => ({ ...b, volume: 1 })), "1h", true, 1);
    expect(out.lines.map((l) => l.name)).toEqual(LEVEL_LINES);
  });
});
