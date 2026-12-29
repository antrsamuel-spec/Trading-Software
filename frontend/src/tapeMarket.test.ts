import { describe, expect, it } from "vitest";
import { cleanTape, forMarket, fromMarket } from "./chart/tapeSettings";

describe("the smallest trade shown is remembered for each market", () => {
  it("shows each market its own, and nothing hidden until one is set", () => {
    const kept = { "tape.min@BTC": 50_000, "tape.big": 200_000 };
    expect(forMarket(kept, "BTC")["tape.min"]).toBe(50_000);
    expect(forMarket(kept, "SOL")["tape.min"]).toBeUndefined();
    const changed = fromMarket({ ...forMarket(kept, "SOL"), "tape.min": 1500 }, "SOL");
    expect(changed).toEqual({ "tape.min@BTC": 50_000, "tape.min@SOL": 1500, "tape.big": 200_000 });
    const reset = fromMarket({ ...changed }, "BTC");   // the box was put back to its usual value
    expect(reset).toEqual({ "tape.min@SOL": 1500, "tape.big": 200_000 });
  });

  it("keeps sound per-market values through saving and drops the rest", () => {
    expect(cleanTape({ "tape.min@BTC": 5000, "tape.min@ETH": "x", "tape.min": 700, "nonsense@BTC": 1 })).toEqual({ "tape.min@BTC": 5000, "tape.min": 700 });
  });
});
