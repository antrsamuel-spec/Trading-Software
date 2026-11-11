import { describe, expect, it } from "vitest";

import { dsrVerdict } from "./components/RobustnessTab";
import { heatColor, variedKeys } from "./components/StabilityHeatmap";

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
    expect(heatColor(100, 100)).toMatch(/^rgba\(38,166,154/);
    expect(heatColor(-50, 100)).toMatch(/^rgba\(239,83,80/);
    expect(heatColor(0, 100)).toMatch(/^rgba\(120/);
  });
  it("reads the deflated Sharpe in plain words", () => {
    expect(dsrVerdict(0.97)).toMatch(/^Strong/);
    expect(dsrVerdict(0.85)).toMatch(/^Some evidence/);
    expect(dsrVerdict(0.4)).toMatch(/^Weak/);
  });
});
