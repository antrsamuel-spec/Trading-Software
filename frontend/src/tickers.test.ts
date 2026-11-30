import { describe, expect, it } from "vitest";

import type { SymbolInfo } from "./api";
import { categories, coinName, exactTicker, score, suggest } from "./tickers";

const sym = (symbol: string, tags: string[], base = symbol.replace(/^1000/, "")): SymbolInfo => ({
  symbol, name: `${base} perpetual (Binance USD-M)`, exchange: "Binance", tick_size: 0.01, tick_value: 0.01, point_value: 1,
  sources: ["binance"], default_source: "binance", quantity_step: 0.001, commission_model: "percent", commission_rate_per_side: 0.0005,
  has_trade_data: true, footprint_row_size: 1, always_open: true, base_asset: base, tags,
});
const SYMBOLS = [
  sym("BTC", ["PoW"]), sym("ETH", ["Layer-1"]), sym("SOL", ["Layer-1"]), sym("SUI", ["Layer-1"]), sym("AVAX", ["Layer-1"]),
  sym("1000PEPE", ["Meme"]), sym("DOGE", ["Meme", "PoW"]), sym("WIF", ["Meme"]), sym("FET", ["AI"]), sym("TAO", ["AI"]),
  sym("AAVE", ["DeFi"]), sym("UNI", ["DeFi"]), sym("SOLV", ["DeFi"]), sym("ARB", ["Layer-2"]), sym("OP", ["Layer-2"]),
];

describe("ticker search", () => {
  it("an exact ticker or name comes first", () => {
    expect(suggest(SYMBOLS, "sol").matches[0]!.symbol).toBe("SOL");
    expect(suggest(SYMBOLS, "solana").matches[0]!.symbol).toBe("SOL");
    expect(suggest(SYMBOLS, "ethereum").matches[0]!.symbol).toBe("ETH");
    expect(suggest(SYMBOLS, "BTC").matches[0]!.symbol).toBe("BTC");
  });
  it("finds coins listed with a 1000 prefix by their plain name and ticker", () => {
    expect(suggest(SYMBOLS, "pepe").matches[0]!.symbol).toBe("1000PEPE");
    expect(exactTicker(SYMBOLS, "pepe")?.symbol).toBe("1000PEPE");
    expect(coinName(SYMBOLS.find((s) => s.symbol === "1000PEPE")!)).toBe("Pepe");
  });
  it("suggests related coins from the best match's category", () => {
    const r = suggest(SYMBOLS, "sol");
    expect(r.relatedBy).toEqual(["Layer-1"]);
    expect(r.related.map((s) => s.symbol)).toEqual(expect.arrayContaining(["ETH", "SUI", "AVAX"]));
    expect(r.related.map((s) => s.symbol)).not.toContain("SOL");
    const meme = suggest(SYMBOLS, "doge");
    expect(meme.related.map((s) => s.symbol)).toEqual(expect.arrayContaining(["1000PEPE", "WIF"]));
  });
  it("a category name lists its coins; cat: browses a category", () => {
    expect(suggest(SYMBOLS, "ai").matches.map((s) => s.symbol)).toEqual(expect.arrayContaining(["FET", "TAO"]));
    expect(suggest(SYMBOLS, "cat:DeFi").matches.map((s) => s.symbol).sort()).toEqual(["AAVE", "SOLV", "UNI"]);
  });
  it("an empty box shows the most followed coins first", () => {
    expect(suggest(SYMBOLS, "").matches.slice(0, 3).map((s) => s.symbol)).toEqual(["BTC", "ETH", "SOL"]);
  });
  it("nonsense matches nothing, and categories are listed by size", () => {
    expect(suggest(SYMBOLS, "zzzz").matches).toEqual([]);
    expect(score(SYMBOLS[0]!, "")).toBe(0);
    expect(categories(SYMBOLS)).toEqual(["Layer-1", "Meme", "DeFi"]);   // AI and Layer-2 have fewer than 3 coins here
  });
});
