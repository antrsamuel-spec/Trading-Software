import { describe, expect, it } from "vitest";

import type { Meta } from "./api";
import { ORDERFLOW_DAYS, orderflowSelection, ownRisk } from "./setup";

const meta = {
  symbols: [
    { symbol: "ES", has_trade_data: false, default_source: "yfinance" },
    { symbol: "BTC", has_trade_data: true, default_source: "binance" },
    { symbol: "ETH", has_trade_data: true, default_source: "binance" },
  ],
} as unknown as Meta;

describe("order-flow selection", () => {
  it("moves a CME selection to BTC from Binance with whole past days", () => {
    expect(orderflowSelection(meta, { symbol: "ES", interval: "5m", source: "yfinance", days: 20 }))
      .toEqual({ symbol: "BTC", interval: "5m", source: "binance", days: 3 });
  });
  it("keeps ETH and a valid day count", () => {
    expect(orderflowSelection(meta, { symbol: "ETH", interval: "15m", source: "binance", days: 7 }))
      .toEqual({ symbol: "ETH", interval: "15m", source: "binance", days: 7 });
  });
  it("never offers more than 14 days", () => {
    expect(Math.max(...ORDERFLOW_DAYS)).toBe(14);
  });
});


describe("builder risk settings (A-01)", () => {
  const defaults = { stop_mode: "strategy", stop_value: 2, atr_period: 14, target_mode: "none", target_value: 2,
    sizing_mode: "fixed", risk_percent: 1, max_bars_in_trade: 0, daily_loss_limit: 0 } as never;
  it("uses a builder strategy's own risk settings, but not plain defaults", () => {
    const own = { ...(defaults as object), stop_mode: "atr" } as never;
    expect(ownRisk({ name: "builder:x", risk: own } as never, defaults)).toBe(own);
    expect(ownRisk({ name: "builder:y", risk: defaults } as never, defaults)).toBeNull();
    expect(ownRisk({ name: "sma_crossover" } as never, defaults)).toBeNull();
  });
});
