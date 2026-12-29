import { describe, expect, it } from "vitest";
import { costBreakdown } from "./components/BesideResults";

describe("gross, costs and net side by side", () => {
  it("adds the costs back to the net result and says when they ate the profit", () => {
    expect(costBreakdown({ net_pnl: -20, total_commission: 100, total_slippage: 10, total_funding: -5 })).toEqual({ gross: 95, costs: 115, warning: "Costs are larger than the profit before costs: the trading itself made money and the fees took it." });
    expect(costBreakdown({ net_pnl: 80, total_commission: 10, total_slippage: 0, total_funding: 0 }).warning).toBe("");
    expect(costBreakdown({ net_pnl: -200, total_commission: 100, total_slippage: 0, total_funding: 0 })).toMatchObject({ gross: -100, warning: "Lost money even before costs." });
  });
});
