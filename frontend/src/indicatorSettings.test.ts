import { describe, expect, it } from "vitest";

import { computeIndicator, indicatorTitle, newIndicator, type IndicatorConfig } from "./chart/indicators";
import { cleanIndicatorStyle, drawnStyle, indicatorBox, INDICATORS_WITH_BOXES, levelStyle, barColour, withValues } from "./chart/indicatorSettings";
import { PRESETS } from "./theme";

const p = PRESETS[0]!.colors;
// Two days of hourly bars with different open, high, low and close.
const bars = Array.from({ length: 48 }, (_, i) => ({ time: 1_798_416_000 + i * 3600, open: 100 + i, high: 103 + i, low: 98 + i, close: 101 + i, volume: 1 + (i % 3) }));
const run = (c: IndicatorConfig) => computeIndicator(c, bars, "1h", true, 2);
const set = (kind: Parameters<typeof newIndicator>[0], values: Record<string, number | string | boolean>) => withValues(newIndicator(kind, []), values);
const last = (v: (number | null)[]) => v[v.length - 1]!;

describe("every indicator has its own box", () => {
  it("lists every setting of each indicator once", () => {
    for (const kind of INDICATORS_WITH_BOXES) {
      const keys = indicatorBox(newIndicator(kind, [])).model.fields.map((f) => f.key);
      expect(new Set(keys).size, kind).toBe(keys.length);
    }
    expect(indicatorBox(newIndicator("macd", [])).model.sections.map((s) => s.title)).toEqual(["Calculation", "Line: MACD", "Line: Signal", "Histogram", "Levels"]);
    expect(indicatorBox(newIndicator("sma", [])).model.sections.map((s) => s.title)).toEqual(["Calculation", "Line"]);
  });

  it("changes how it is calculated, and says so in its name", () => {
    const high = set("sma", { "p.length": 3, "p.source": "2" });   // the box gives a list's place as text
    expect(high.params).toMatchObject({ length: 3, source: 2 });
    expect(last(run(high).lines[0]!.values)).toBeCloseTo((bars[45]!.high + bars[46]!.high + bars[47]!.high) / 3);
    expect(indicatorTitle(high)).toBe("SMA 3, High");
    expect(indicatorTitle(newIndicator("sma", []))).toBe("SMA 20");
    const weighted = set("bb", { "p.length": 3, "p.average": "2" });
    expect(last(run(weighted).lines[1]!.values)).toBeCloseTo((bars[45]!.close + 2 * bars[46]!.close + 3 * bars[47]!.close) / 6);
    expect(run(set("rsi", { "p.upper": 80, "p.lower": 25 })).levels).toEqual([25, 80]);
  });

  it("adds an average to volume and bands to VWAP only when asked", () => {
    expect(run(newIndicator("volume", [])).lines).toHaveLength(0);
    expect(last(run(set("volume", { "p.ma": 3 })).lines[0]!.values)).toBeCloseTo((bars[45]!.volume + bars[46]!.volume + bars[47]!.volume) / 3);
    expect(run(newIndicator("vwap", [])).lines).toHaveLength(1);
    const banded = run(set("vwap", { "p.bands": 2, "p.anchor": "1" }));
    expect(banded.lines).toHaveLength(3);
    expect(last(banded.lines[1]!.values)).toBeGreaterThan(last(banded.lines[0]!.values));
    // Anchored to the week, the second day does not start again.
    expect(last(banded.lines[0]!.values)).toBeLessThan(last(run(newIndicator("vwap", [])).lines[0]!.values));
  });

  it("draws each line, histogram and level as chosen, and as before when nothing is chosen", () => {
    const plain = newIndicator("macd", []);
    expect(drawnStyle(plain, 0, p.accent, false)).toEqual({ color: p.accent, lineWidth: 1, lineStyle: 0, visible: true });
    expect(barColour(plain, true, p)).toBe("rgba(14, 203, 129, 0.45)");
    const own = set("macd", { "s.l0.color": "#112233", "s.l0.width": 3, "s.l0.style": "dashed", "s.l1.show": false, "s.h.up": "#ffffff", "s.h.opacity": 100 });
    expect(drawnStyle(own, 0, p.accent, false)).toEqual({ color: "#112233", lineWidth: 3, lineStyle: 2, visible: true });
    expect(drawnStyle(own, 1, p.orange, false).visible).toBe(false);
    expect(barColour(own, true, p)).toBe("#ffffff");
    expect(levelStyle(own, p.faint)).toMatchObject({ color: p.faint, lineVisible: true });
  });

  it("keeps only valid choices from a saved chart", () => {
    expect(cleanIndicatorStyle("macd", { "s.l0.color": "#112233", "s.l9.color": "#000000", "s.l0.width": 40, junk: 1 })).toEqual({ "s.l0.color": "#112233", "s.l0.width": 20 });
  });
});
