import { describe, expect, it } from "vitest";

import { computeIndicator, DEF, INDICATORS, indicatorTitle, newIndicator, stochK, vwap, type IndicatorConfig } from "./chart/indicators";
import { cleanWorkspace, defaultCell, LAYOUT_PRESETS, type CellSettings } from "./chart/layouts";
import { sharesFor, tilesOf } from "./chart/tiles";
import { layoutBoxes } from "./components/LayoutIcon";
import { paneIndicators, sizesFromHeights } from "./components/PriceChart";

const sel = (symbol: string, interval = "5m") => ({ symbol, interval, source: "binance", days: 20 });
const DEFAULTS: CellSettings[] = [defaultCell(sel("BTC")), defaultCell(sel("BTC", "1h")), defaultCell(sel("ETH")), defaultCell(sel("ETH", "1h"))];
const bars = (closes: number[]) => closes.map((c, i) => ({ time: i * 300, open: c, high: c + 1, low: c - 1, close: c, volume: 10 }));

describe("chart layouts (D-097)", () => {
  it("every preset's cells are numbered 0..n-1 and tile the area", () => {
    for (const p of LAYOUT_PRESETS) {
      const boxes = layoutBoxes(p.tree, { x: 0, y: 0, w: 120, h: 60 });
      expect(boxes).toHaveLength(p.cells);
      expect(boxes.reduce((a, b) => a + b.w * b.h, 0)).toBeCloseTo(120 * 60);
    }
  });

  it("uses stored shares only when they fit the split", () => {
    expect(sharesFor([0.7, 0.3], 2)).toEqual([0.7, 0.3]);
    expect(sharesFor([0.7, 0.3], 3)).toEqual([1 / 3, 1 / 3, 1 / 3]);
    expect(sharesFor([0.99, 0.01], 2)).toEqual([0.5, 0.5]);
    expect(sharesFor(undefined, 2)).toEqual([0.5, 0.5]);
  });

  it("restores a saved workspace and repairs anything broken", () => {
    const w = cleanWorkspace({
      layout: "4", link: true, maximized: 7, sizes: { "": [0.6, 0.4], bad: "x" },
      cells: [{ selection: { symbol: "SOL", interval: "1h", source: "binance", days: 90 }, chartType: "footprint", heatmap: "book",
        indicators: [{ id: "rsi1", kind: "rsi", params: { length: 9999 } }, { id: "x", kind: "nope" }], paneSizes: { price: 7, rsi1: -1 } }],
    }, DEFAULTS);
    expect(w.layout).toBe("4");
    expect(w.link).toBe(true);
    expect(w.maximized).toBeNull();                      // out of range
    expect(w.tiles.map((t) => Math.round(t.h * 10) / 10)).toEqual([0.6, 0.6, 0.4, 0.4]);   // sizes stored before D-130
    expect(w.cells[0]!.selection.symbol).toBe("SOL");
    expect(w.cells[0]!.chartType).toBe("footprint");
    expect(w.cells[0]!.indicators).toEqual([{ id: "rsi1", kind: "rsi", params: { length: 1000, source: 0, upper: 70, lower: 30 } }]);   // clamped; unknown dropped
    expect(w.cells[0]!.heatmap).toBe("book");             // the Orderbook profile, saved before D-131 as a chart type
    expect(w.cells[0]!.footprint).toEqual({ rowSize: 0, delta: true, cumdelta: true });
    expect(w.cells[0]!.paneSizes).toEqual({ price: 7 });
    expect(w.cells[1]).toEqual(DEFAULTS[1]);              // missing cells use the defaults
    expect(cleanWorkspace("garbage", DEFAULTS).layout).toBe("1");
    expect(cleanWorkspace({ layout: "custom", tiles: [{ cell: 1, x: 0, y: 0, w: 1, h: 1 }] }, DEFAULTS).tiles).toEqual(tilesOf({ cell: 0 }));   // chart 1 is always there
  });
});

describe("chart indicators (D-097)", () => {
  it("names new indicators uniquely and lists only panes as panes", () => {
    const a = newIndicator("rsi", []);
    const b = newIndicator("rsi", [a]);
    expect([a.id, b.id]).toEqual(["rsi1", "rsi2"]);
    expect(a.params).toEqual({ length: 14, source: 0, upper: 70, lower: 30 });
    const list: IndicatorConfig[] = [newIndicator("sma", []), a, newIndicator("volume", [])];
    expect(paneIndicators(list).map((c) => c.kind)).toEqual(["rsi", "volume"]);
    expect(indicatorTitle(newIndicator("macd", []))).toBe("MACD 12, 26, 9");
    expect(INDICATORS.every((d) => DEF[d.kind] === d)).toBe(true);
  });

  it("VWAP restarts each UTC day for crypto", () => {
    const b = [
      { time: 86_400 - 300, open: 10, high: 10, low: 10, close: 10, volume: 1 },
      { time: 86_400, open: 20, high: 20, low: 20, close: 20, volume: 1 },
      { time: 86_400 + 300, open: 30, high: 30, low: 30, close: 30, volume: 3 },
    ];
    expect(vwap(b, "5m", true)).toEqual([10, 20, 27.5]);
  });

  it("stochastic %K is where the close sits in the recent range", () => {
    const k = stochK(bars([1, 2, 3, 4]), 3);
    expect(k[0]).toBeNull();
    // bars 1..3: lows 1..3, highs 3..5, close 4 -> (4 - 1) / (5 - 1)
    expect(k[3]).toBeCloseTo(75);
  });

  it("MACD, RSI and Bollinger outputs line up with the bars and use only the past", () => {
    const closes = Array.from({ length: 80 }, (_, i) => 100 + Math.sin(i / 4) * 5 + i * 0.1);
    for (const kind of ["macd", "rsi", "bb", "atr", "stoch", "ema", "sma", "volume"] as const) {
      const c = newIndicator(kind, []);
      const full = computeIndicator(c, bars(closes), "5m", true, 2);
      const cut = computeIndicator(c, bars(closes.slice(0, 60)), "5m", true, 2);
      for (const [i, line] of full.lines.entries()) {
        expect(line.values).toHaveLength(80);
        // causal: the first 60 values do not change when later bars are added
        expect(line.values.slice(0, 60)).toEqual(cut.lines[i]!.values);
      }
    }
    const rsi = computeIndicator(newIndicator("rsi", []), bars(closes), "5m", true, 2);
    expect(rsi.range).toEqual([0, 100]);
    expect(rsi.levels).toEqual([30, 70]);
  });

  it("turns dragged pane heights into stretch factors", () => {
    expect(sizesFromHeights([300, 100, 100], ["price", "volume1", "rsi1"])).toEqual({ price: 6, volume1: 2, rsi1: 2 });
  });
});
