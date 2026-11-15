import { describe, expect, it } from "vitest";

import { correlationColor } from "./components/PortfolioTab";
import { palette, rgb } from "./theme";

describe("portfolio display", () => {
  it("colours high correlation red and negative correlation green", () => {
    expect(correlationColor(0.9)).toContain(rgb(palette.down));
    expect(correlationColor(-0.9)).toContain(rgb(palette.up));
    expect(correlationColor(null)).toContain(rgb(palette.neutral));
  });
});
