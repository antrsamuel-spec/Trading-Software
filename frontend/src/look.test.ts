import { describe, expect, it } from "vitest";

import { LOOK, changeLook, cleanLook, lookFields, lookOptions, lookValue, sectionAt } from "./chart/look";
import { PRESETS } from "./theme";

const dark = PRESETS.find((p) => p.id === "obsidian")!.colors, light = PRESETS.find((p) => p.id === "paper")!.colors;

describe("what can be changed on a chart", () => {
  it("declares every setting once, with a default", () => {
    const keys = lookFields().map((f) => f.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length).toBeGreaterThan(40);
    expect(LOOK.map((s) => s.id)).toEqual(["watermark", "candles", "background", "grid", "crosshair", "priceLine", "book", "scales"]);
  });

  it("shows OBRIUM in white behind the candles, and in the text colour on a light background", () => {
    expect(lookOptions({}, dark).watermark).toMatchObject({ visible: true, text: "OBRIUM", color: "rgba(255, 255, 255, 0.07)" });
    expect(lookOptions({}, light).watermark.color).not.toBe("rgba(255, 255, 255, 0.07)");
    expect(lookOptions({ "watermark.show": false }, dark).watermark.visible).toBe(false);
  });

  it("keeps only what was changed, and drops what is no longer a setting or not a valid value", () => {
    expect(changeLook({}, "candles.upBody", "#112233")).toEqual({ "candles.upBody": "#112233" });
    expect(changeLook({ "candles.upBody": "#112233" }, "candles.upBody", "")).toEqual({});
    expect(cleanLook({ "watermark.size": 9999, "watermark.text": "x".repeat(99), "grid.vertStyle": "wavy", nonsense: 1, "candles.upBody": "red; }" }))
      .toEqual({ "watermark.size": 1200, "watermark.text": "x".repeat(24) });
    expect(cleanLook(null)).toEqual({});
  });

  it("follows the theme until a colour is chosen", () => {
    expect(lookOptions({}, dark).candles).toMatchObject({ upColor: dark.up, downColor: dark.down, wickUpColor: dark.up });
    const got = lookOptions({ "candles.upBody": "#112233", "candles.downWick": "#445566", "candles.border": false, "candles.body": false }, dark).candles;
    expect(got).toMatchObject({ upColor: "rgba(0, 0, 0, 0)", downColor: "rgba(0, 0, 0, 0)", wickDownColor: "#445566", borderVisible: false });
    expect(lookValue({}, "scales.marginTop")).toBe(10);
  });

  it("opens the box of the thing that was clicked", () => {
    expect(sectionAt({ x: 990, y: 100, width: 1000, height: 500, priceScale: 60, timeScale: 28, onCandle: false })).toBe("scales");
    expect(sectionAt({ x: 400, y: 100, width: 1000, height: 500, priceScale: 60, timeScale: 28, onCandle: true })).toBe("candles");
    expect(sectionAt({ x: 400, y: 100, width: 1000, height: 500, priceScale: 60, timeScale: 28, onCandle: false })).toBeNull();
  });
});
