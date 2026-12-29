import { describe, expect, it } from "vitest";

import { fromDrawing, sizePosition, type SizeInput } from "./options/sizing";

const base: SizeInput = { side: "long", account: 10_000, riskMode: "percent", risk: 1, entry: 100, stop: 95, target: 115, leverage: 10, margin: "isolated",
  entryFee: 0, exitFee: 0, targetFee: 0, slippage: 0, funding: 0, maintenance: 0.5 };
const ok = (p: Partial<SizeInput>) => { const r = sizePosition({ ...base, ...p }); if (typeof r === "string") throw new Error(r); return r; };

describe("position size", () => {
  it("risks exactly the money chosen: distance to the stop when there are no costs", () => {
    const r = ok({});
    expect([r.riskMoney, r.size, r.notional, r.margin, r.lossAtStop, r.rewardRisk, r.breakEven]).toEqual([100, 20, 2000, 200, 100, 3, 100]);
  });
  it("puts fees, slippage and funding into the size, so the loss at the stop stays the chosen money", () => {
    const r = ok({ riskMode: "money", risk: 100, entryFee: 0.02, exitFee: 0.05, slippage: 0.01, funding: 0.03 });
    // per unit: 5 + 100 x 0.02 % + 95 x 0.05 % + (100 + 95) x 0.01 % + 100 x 0.03 %
    const unit = 5 + 0.02 + 0.0475 + 0.0195 + 0.03;
    expect(r.size).toBeCloseTo(100 / unit, 10);
    expect(r.lossAtStop).toBeCloseTo(100, 10);
    expect(r.costsAtStop).toBeCloseTo((unit - 5) * r.size, 10);
    // At the break-even price the gain equals every cost of getting out there.
    const x = r.breakEven;
    expect(x - 100 - (0.02 + 0.03 + 0.01) - x * (0.0005 + 0.0001)).toBeCloseTo(0, 10);
    expect(r.rewardRisk!).toBeLessThan(3);
  });
  it("mirrors for a short, where funding paid to the holder lowers the cost", () => {
    const r = ok({ side: "short", stop: 105, target: 85, funding: 0.03 });
    expect(r.size).toBeCloseTo(100 / (5 - 0.03), 10);
    expect(r.breakEven).toBeCloseTo(100.03, 10);
    expect(r.liquidation).toBeCloseTo((100 * 1.1) / 1.005, 10);
  });
  it("estimates liquidation and warns when it comes before the stop", () => {
    expect(ok({}).liquidation).toBeCloseTo((100 * 0.9) / 0.995, 10);
    expect(ok({}).warnings).toEqual([]);
    expect(ok({ leverage: 50 }).warnings.join()).toMatch(/liquidat.*before the stop/i);
    // Cross margin: the whole account stands behind the position, so a small one has no liquidation price.
    expect(ok({ margin: "cross" }).liquidation).toBeNull();
    expect(ok({ margin: "cross", risk: 50, stop: 99 }).liquidation).toBeGreaterThan(0);
    expect(ok({ leverage: 1, risk: 20, stop: 99 }).warnings.join()).toMatch(/margin .* more than the account/i);
  });
  it("says what is wrong instead of inventing a number", () => {
    for (const p of [{ stop: 101 }, { stop: 100 }, { account: 0 }, { risk: 0 }, { entry: Number.NaN }, { target: 90 }, { leverage: 0.5 }]) expect(typeof sizePosition({ ...base, ...p }), JSON.stringify(p)).toBe("string");
    expect(ok({ target: null }).rewardRisk).toBeNull();
  });
  it("fills from a long or short drawn on the chart", () => {
    const pt = (price: number) => ({ time: 0, price });
    expect(fromDrawing({ kind: "long", a: pt(100), b: pt(110), more: [pt(95)] })).toEqual({ side: "long", entry: 100, target: 110, stop: 95 });
    expect(fromDrawing({ kind: "short", a: pt(100), b: pt(90), more: [pt(104)] })).toEqual({ side: "short", entry: 100, target: 90, stop: 104 });
    expect(fromDrawing({ kind: "trend", a: pt(1), b: pt(2) })).toBeNull();
  });
});
