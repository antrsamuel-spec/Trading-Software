import { describe, expect, it } from "vitest";

import type { GammaResponse } from "../api";
import { formatGex, gammaLines } from "./GammaPanel";

describe("gamma display", () => {
  it("labels every level line an estimate", () => {
    const g = { zero_gamma: 95000, call_wall: 110000, put_wall: null } as unknown as GammaResponse;
    const lines = gammaLines(g);
    expect(lines.map((l) => l.price)).toEqual([95000, 110000]);
    expect(lines.every((l) => l.title.includes("est."))).toBe(true);
  });
  it("formats dollar exposure", () => {
    expect(formatGex(2_340_000_000)).toBe("$2.34B");
    expect(formatGex(-5_500_000)).toBe("-$5.5M");
    expect(formatGex(12_000)).toBe("$12k");
  });
});
