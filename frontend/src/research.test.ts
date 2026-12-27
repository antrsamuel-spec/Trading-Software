import { describe, expect, it } from "vitest";

import { signalToDefinition, type Catalogue } from "./builder";
import { parseHorizons } from "./components/ResearchTab";

const catalogue = { empty: {
  name: "", description: "", filters: { mode: "all", rules: [] }, long_entry: { mode: "all", rules: [] },
  short_entry: { mode: "all", rules: [] }, long_exit: { mode: "any", rules: [] }, short_exit: { mode: "any", rules: [] },
  exits: { opposite_signal: true, trailing: { mode: "none", value: 3, atr_period: 14 } }, risk: { max_bars_in_trade: 0 },
  limits: { quantity: 1, max_entries_per_day: 0 } } } as unknown as Catalogue;
const feature = { kind: "indicator" as const, id: "alt_funding_8h" };

describe("signal research", () => {
  it("parses horizons", () => {
    expect(parseHorizons("6, 1,3 1")).toEqual([1, 3, 6]);
    expect(() => parseHorizons("0, 2")).toThrow();
    expect(() => parseHorizons("1.5")).toThrow();
  });
  it("a negative IC buys the LOW bucket and sells the HIGH bucket", () => {
    const d = signalToDefinition(catalogue, feature, "Funding", [-0.01, 0, 0.01, 0.02], -0.04, 12);
    expect(d.long_entry.rules[0]).toMatchObject({ op: "lt", right: { value: -0.01 } });
    expect(d.short_entry.rules[0]).toMatchObject({ op: "gt", right: { value: 0.02 } });
    expect(d.risk.max_bars_in_trade).toBe(11);   // decided after 11 candles, filled at the next open: held for 12 (F-113)
  });
  it("a positive IC buys the HIGH bucket", () => {
    const d = signalToDefinition(catalogue, feature, "Funding", [1, 2], 0.05, 3);
    expect(d.long_entry.rules[0]).toMatchObject({ op: "gt", right: { value: 2 } });
  });
});
