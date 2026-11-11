import { describe, expect, it } from "vitest";

import { comboOptions, filterOptions, newRule, suggestRight, usesOrderflow, withOperator, type Catalogue, type IndicatorInfo } from "./builder";

const ind = (id: string, label: string, category: string, scale: string, outputs = ["value"], orderflow = false): IndicatorInfo =>
  ({ id, label, category, scale, params: [], outputs, description: "", orderflow });

const catalogue = {
  indicators: [
    ind("price_close", "Close", "Price", "price"),
    ind("sma", "SMA - simple moving average", "Moving averages", "price"),
    ind("rsi", "RSI - relative strength index", "Momentum", "oscillator"),
    ind("bbands", "Bollinger Bands", "Bands and channels", "price", ["upper", "middle", "lower"]),
    ind("of_delta", "Delta", "Order flow", "unbounded", ["value"], true),
  ],
  operators: [
    { id: "gt", label: "is above", needs_right: true, needs_right2: false, needs_bars: false },
    { id: "between", label: "is between", needs_right: true, needs_right2: true, needs_bars: false },
    { id: "rising", label: "has risen for N bars", needs_right: false, needs_right2: false, needs_bars: true },
  ],
} as unknown as Catalogue;

describe("strategy builder helpers", () => {
  it("offers one combo option per indicator output", () => {
    const opts = comboOptions(catalogue.indicators);
    expect(opts.map((o) => o.value)).toContain("bbands|upper");
    expect(opts.find((o) => o.value === "bbands|lower")?.label).toBe("Bollinger Bands · lower");
    expect(opts).toHaveLength(7);
  });
  it("filters by every typed word", () => {
    const opts = comboOptions(catalogue.indicators);
    expect(filterOptions(opts, "boll up").map((o) => o.value)).toEqual(["bbands|upper"]);
    expect(filterOptions(opts, "momentum").map((o) => o.value)).toEqual(["rsi|value"]);
    expect(filterOptions(opts, "")).toHaveLength(7);
  });
  it("suggests a sensible right-hand side", () => {
    expect(suggestRight({ kind: "indicator", id: "rsi" }, catalogue)).toEqual({ kind: "value", value: 50 });
    expect(suggestRight({ kind: "indicator", id: "price_close" }, catalogue)).toMatchObject({ kind: "indicator", id: "sma" });
  });
  it("keeps rules consistent when the operator changes", () => {
    const rule = newRule(catalogue);
    const between = withOperator(rule, catalogue.operators[1]!, catalogue);
    expect(between.right2).toEqual({ kind: "value", value: 100 });
    const rising = withOperator(between, catalogue.operators[2]!, catalogue);
    expect(rising.right).toBeUndefined();
    expect(rising.bars).toBe(3);
  });
  it("detects order-flow use", () => {
    const empty = { mode: "all" as const, rules: [] };
    const defn = { filters: empty, long_entry: { mode: "all" as const, rules: [{ left: { kind: "indicator" as const, id: "of_delta" }, op: "gt", right: { kind: "value" as const, value: 0 } }] },
      short_entry: empty, long_exit: empty, short_exit: empty } as never;
    expect(usesOrderflow(defn, catalogue)).toBe(true);
  });
});
