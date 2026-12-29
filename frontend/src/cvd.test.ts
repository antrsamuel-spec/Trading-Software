/** The running total behind the CVD window. */
import { describe, expect, it } from "vitest";

import { joined, running } from "./chart/cvd";

const DAY = 86_400;

describe("cumulative volume delta", () => {
  const delta = new Map([[DAY - 120, 5], [DAY - 60, -2], [DAY, 4], [DAY + 60, -10]]);

  it("adds up oldest first and starts again at midnight UTC", () => {
    expect(running(delta, "day").map((p) => p.value)).toEqual([5, 3, 4, -6]);
    expect(running(delta, "all").map((p) => p.value)).toEqual([5, 3, 7, -3]);
    expect(running(new Map([...delta].reverse()), "all").map((p) => p.time)).toEqual([DAY - 120, DAY - 60, DAY, DAY + 60]);
  });

  it("takes newer candles over older ones, and asks for everything when some are missing", () => {
    const old = new Map([[0, 1], [60, 2]]);
    expect([...joined(old, new Map([[60, 7], [120, 3]]))!]).toEqual([[0, 1], [60, 7], [120, 3]]);
    expect(joined(old, new Map([[600, 3]]))).toBeNull();
    expect([...joined(old, new Map())!]).toEqual([...old]);
  });
});
