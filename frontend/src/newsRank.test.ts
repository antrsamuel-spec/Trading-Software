/** Brief item 39: the chosen market first, then the big news, and words the owner muted are gone. */
import { describe, expect, it } from "vitest";

import type { NewsItem } from "./news/classify";
import { cleanFilter, isMuted, rankNews } from "./news/rank";

const HOUR = 3_600_000, NOW = 1_000 * HOUR;
const item = (id: string, hoursAgo: number, affects: string[], level: 0 | 1 | 2 = 1, event = false, title = id): NewsItem =>
  ({ id, source: "Reuters", time: NOW - hoursAgo * HOUR, title, summary: "", url: "", level, event, affects, reason: "" });

describe("ranking the headlines", () => {
  const list = [item("stocks", 0.1, ["market"]), item("btc", 3, ["BTC"]), item("fed", 5, ["market"], 1, true), item("oldbtc", 30, ["BTC"]), item("older", 2, ["market"])];
  it("puts the chosen market first, then the big news, then the rest, newest first within each", () => {
    expect(rankNews(list, ["BTC"], NOW).map((n) => n.id)).toEqual(["btc", "fed", "stocks", "older", "oldbtc"]);
  });
  it("can be left in order of time", () => {
    expect(rankNews(list, ["BTC"], NOW, true).map((n) => n.id)).toEqual(["stocks", "older", "btc", "fed", "oldbtc"]);
  });
});

describe("muted words", () => {
  const n = item("a", 0, [], 1, false, "Tesla shares jump as Musk speaks");
  it("hide a headline that has one, as a whole word or phrase, whatever its case", () => {
    expect(isMuted(n, ["musk"])).toBe(true);
    expect(isMuted(n, ["shares jump"])).toBe(true);
    expect(isMuted(n, ["share"])).toBe(false);
    expect(isMuted(n, [])).toBe(false);
  });
  it("are kept tidy", () => {
    expect(cleanFilter({ muted: [" Musk ", "musk", "", 3, "x".repeat(60)], newest: "yes" })).toEqual({ muted: ["musk"], newest: false });
    expect(cleanFilter(null)).toEqual({ muted: [], newest: false });
  });
});
