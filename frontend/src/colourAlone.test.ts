/** Brief item 41: a buy and a sell are never told apart by colour alone. */
import { describe, expect, it } from "vitest";

import { bubbleMarks } from "./chart/bubbles";
import { sideMark } from "./chart/tapeSettings";

describe("buys and sells", () => {
  it("have their own mark in a list of trades", () => {
    expect(sideMark(false)).toBe("▲");
    expect(sideMark(true)).toBe("▼");
  });
  it("have their own shape as bubbles on the price chart", () => {
    const [buy, sell] = bubbleMarks([{ t: 1_000_000, p: 1, usd: 10, sell: false }, { t: 2_000_000, p: 1, usd: 10, sell: true }], "1m", 1, "a", "b");
    expect(buy!.shape).toBe("circle");
    expect(sell!.shape).toBe("square");
  });
});
