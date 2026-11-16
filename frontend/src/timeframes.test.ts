import { describe, expect, it } from "vitest";

import { intervalLabel } from "./components/DataSelector";
import { LIVE_WINDOWS, windowLabel } from "./components/FootprintPanel";

describe("timeframes and live windows", () => {
  it("labels the daily timeframe 1D", () => {
    expect(intervalLabel("1d")).toBe("1D");
    expect(intervalLabel("4h")).toBe("4h");
  });
  it("offers live footprint windows up to 24 hours", () => {
    expect(Math.max(...LIVE_WINDOWS)).toBe(1440);
    expect(windowLabel(1440)).toBe("24 hours");
    expect(windowLabel(60)).toBe("1 hour");
    expect(windowLabel(30)).toBe("30 minutes");
  });
});
