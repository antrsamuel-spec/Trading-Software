import { describe, expect, it } from "vitest";

import { correlationColor } from "./components/PortfolioTab";

describe("portfolio display", () => {
  it("colours high correlation red and negative correlation green", () => {
    expect(correlationColor(0.9)).toMatch(/^rgba\(239,83,80/);
    expect(correlationColor(-0.9)).toMatch(/^rgba\(38,166,154/);
    expect(correlationColor(null)).toMatch(/^rgba\(120/);
  });
});
