import { describe, expect, it } from "vitest";

import { dsrVerdict } from "./components/RobustnessTab";
import { heatColor, variedKeys } from "./components/StabilityHeatmap";
import { palette, rgb } from "./theme";

const m = (net: number) => ({ net_pnl: net }) as never;

describe("robustness display", () => {
  it("finds the settings that vary", () => {
    const rows = [
      { params: { fast: 5, slow: 30, quantity: 1 }, in_sample: m(1), out_of_sample: m(1) },
      { params: { fast: 10, slow: 30, quantity: 1 }, in_sample: m(1), out_of_sample: m(1) },
      { params: { fast: 10, slow: 50, quantity: 1 }, in_sample: m(1), out_of_sample: m(1) },
    ];
    expect(variedKeys(rows)).toEqual(["fast", "slow"]);
  });
  it("colours profit green, loss red, zero grey", () => {
    expect(heatColor(100, 100)).toContain(rgb(palette.up));
    expect(heatColor(-50, 100)).toContain(rgb(palette.down));
    expect(heatColor(0, 100)).toContain(rgb(palette.neutral));
  });
  it("reads the deflated Sharpe in plain words", () => {
    expect(dsrVerdict(0.97)).toMatch(/^Strong/);
    expect(dsrVerdict(0.85)).toMatch(/^Some evidence/);
    expect(dsrVerdict(0.4)).toMatch(/^Weak/);
  });
});
