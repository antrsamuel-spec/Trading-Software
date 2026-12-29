/** The prop firm guard: the owner's own rules against the trades in the journal (brief item 27). */
import { expect, test } from "vitest";

import type { Trade } from "./journal";
import { NO_RULES, cleanRules, guard } from "./prop";

const day = Date.parse("2026-12-20T12:00:00Z"), DAY = 86_400_000;
const t = (pnl: number | null, k: number, more: Partial<Trade> = {}): Trade => ({ id: `t${k}`, symbol: "BTC", side: "long", entry: 100, stop: 98, exit: 101, opened: day + k * DAY, closed: day + k * DAY + 1000, setup: "", cost: 0, risked: null, followed: true, note: "", pnl, ...more });
const rules = { ...NO_RULES, start: 10_000, dailyLoss: 500, maxLoss: 1000, trailing: "none" as const };
const room = (g: ReturnType<typeof guard>, key: string) => g.rows.find((r) => r.key === key);

test("nothing is shown for rules that are not filled in", () => {
  expect(guard(NO_RULES, [t(5, 0)], day).rows).toEqual([]);
  expect(cleanRules({ start: "x", dailyLoss: -3 })).toEqual(NO_RULES);
});

test("today's loss and the fall from the start, with warnings before and after a limit", () => {
  const list = [t(200, 0), t(-400, 1)];
  const now = day + DAY + 5000, g = guard(rules, list, now);
  expect(g.balance).toBe(9800);
  expect(room(g, "daily")).toMatchObject({ left: 100, level: "close" });
  expect(room(g, "max")).toMatchObject({ left: 800, level: "fine" });
  expect(room(guard(rules, [...list, t(-100, 1, { id: "x" })], now), "daily")).toMatchObject({ left: 0, level: "broken" });
  // the next day starts again, at the hour the firm resets
  expect(room(guard(rules, list, now + DAY), "daily")).toMatchObject({ left: 500 });
});

test("a trailing floor follows the highest balance, after each trade or at the end of each day", () => {
  const list = [t(600, 0), t(-200, 0, { id: "b", closed: day + 2000 }), t(-100, 1)];
  const g = guard({ ...rules, trailing: "trade" }, list, day + 2 * DAY);
  expect(g.balance).toBe(10_300);
  expect(room(g, "max")).toMatchObject({ left: 700 }); // floor 10,600 - 1,000
  expect(room(guard({ ...rules, trailing: "day" }, list, day + 2 * DAY), "max")).toMatchObject({ left: 900 }); // day one ended at 10,400
});

test("a floor that was touched stays broken, however far the balance comes back", () => {
  expect(room(guard(rules, [t(-1000, 0), t(900, 1)], day + 2 * DAY), "max")).toMatchObject({ level: "broken" });
});

test("consistency, profit target, risk per trade and open trades without a stop", () => {
  const full = { ...rules, target: 1000, consistency: 50, maxRisk: 100, stopMinutes: 5 };
  const open = t(null, 2, { id: "o", exit: null, closed: null, stop: null });
  const g = guard(full, [t(300, 0), t(100, 1), t(-10, 2, { id: "big", risked: 250 }), open], open.opened + 60_000);
  expect(room(g, "target")).toMatchObject({ left: 610 });
  expect(room(g, "consistency")!.level).toBe("broken"); // 300 of 390 is more than half
  expect(g.warnings.join(" ")).toContain("250.00");
  expect(g.warnings.join(" ")).toContain("4 minutes to set a stop");
  expect(g.unknown).toBe(0);
});

test("closed trades with no money figure are counted out, and said", () => {
  expect(guard(rules, [t(null, 0, { pnl: null })], day + 5000).unknown).toBe(1);
});
