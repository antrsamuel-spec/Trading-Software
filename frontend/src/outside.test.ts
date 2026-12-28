import { describe, expect, it } from "vitest";

import type { CotReports } from "./api";
import { inWords, signed } from "./terminal/CotScreen";
import { compareSpot, spotName } from "./terminal/SpotScreen";

describe("spot against the contract (D-152)", () => {
  it("names the spot market of a contract", () => {
    expect([spotName("BTCUSDT"), spotName("1000PEPEUSDT"), spotName("1MBABYDOGEUSDT")]).toEqual([["BTCUSDT", 1], ["PEPEUSDT", 1000], ["BABYDOGEUSDT", 1_000_000]]);
  });
  it("averages over a window, on candles that both have", () => {
    const perp = [1, 2, 3, 4].map((time) => ({ time, close: 101, volume: 300 }));
    const spot = [1, 2, 4].map((time) => ({ time, close: 100, volume: time === 4 ? 300 : 100, buy: time === 4 ? 300 : 50 }));
    const rows = compareSpot(perp, spot, 2);
    expect(rows.map((r) => r.time)).toEqual([2, 4]);
    expect(rows[0]!).toMatchObject({ share: 25, buy: 50 });
    expect(rows[1]!.share).toBeCloseTo(40, 9);
    expect(rows[1]!.buy).toBeCloseTo(87.5, 9);
    expect(rows[0]!.premium).toBeCloseTo(1, 9);
  });
});

describe("who holds the futures (D-151)", () => {
  const reports = (spec: number, z: number | null): CotReports => ({ name: "XAU", title: "Gold", kind: "commodity",
    rows: [{ report: "2026-12-15", published: Date.parse("2026-12-18T20:30:00Z") / 1000, oi: 1000, spec, inst: 0, dealer: 0, small: 0, spec_chg: -1.25, spec_z: z }] });
  it("says it in words, with the day it became public", () => {
    expect(inWords(reports(28.4, 0.2))).toBe("Funds (managed money) held 28.4% of all open contracts more long than short on 2026-12-15 (−1.3 points against the report before; public since 2026-12-18). That is within their usual range of the last twelve months (+0.2 deviations).");
    expect(inWords(reports(-3, -2.1))).toContain("more short than long");
    expect(inWords(reports(-3, -2.1))).toContain("unusually short for them: −2.1 deviations");
    expect(inWords(reports(3, null))).not.toContain("deviations");
  });
  it("writes signs that can be read", () => {
    expect([signed(1.26), signed(-0.04), signed(0), signed(null)]).toEqual(["+1.3", "0.0", "0.0", "–"]);
  });
});
