/** The trade journal: R, the numbers of the lesson, groups and storage. */
import { beforeEach, expect, test } from "vitest";

import { STORAGE_KEYS } from "../legal/access";
import { JOURNAL_KEY, cleanTrades, deleteTrade, forgetTrades, groups, journalTable, judgement, keepTrade, numbers, problem, resultR, trades, type Draft, type Trade } from "./journal";

const bag = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } };
beforeEach(() => { bag.clear(); forgetTrades(); });

const day = Date.parse("2026-12-21T10:00:00Z"); // a Monday
const draft = (more: Partial<Draft> = {}): Draft => ({ symbol: "BTC", side: "long", entry: 100, stop: 98, exit: 104, opened: day, closed: day + 3_600_000, setup: "break", cost: 0, risked: null, followed: true, note: "", ...more });
const made = (results: number[]): Trade[] => results.map((r, k) => ({ ...draft({ exit: 100 + 2 * r, opened: day + k * 86_400_000, closed: day + k * 86_400_000 + 1000 }), id: `t${k}` }));
/** The twenty results of the lesson. */
const LESSON = [1.9, -1.1, -1.1, 1.9, -1.1, 0.2, -1.1, 1.9, -1.1, -1.1, 1.9, -1.1, 1.9, -1.1, -0.4, 1.9, -1.1, 1.9, -1.1, -1.1];

test("R is the move in the direction of the trade, less costs, divided by the planned risk", () => {
  expect(resultR(draft())).toBeCloseTo(2);
  expect(resultR(draft({ cost: 0.1 }))).toBeCloseTo((4 - 0.1) / 2);
  expect(resultR(draft({ side: "short", stop: 102, exit: 96 }))).toBeCloseTo(2);
  expect(resultR(draft({ side: "short", stop: 102, exit: 103 }))).toBeCloseTo(-1.5);
  expect(resultR(draft({ exit: null }))).toBeNull();
});

test("mistakes in a trade are named", () => {
  expect(problem(draft())).toBeNull();
  expect(problem(draft({ stop: 101 }))).toContain("below the entry");
  expect(problem(draft({ side: "short" }))).toContain("above the entry");
  expect(problem(draft({ stop: NaN }))).toContain("stop price");
  expect(problem(draft({ exit: -1 }))).toContain("exit price");
  expect(problem(draft({ closed: day - 1 }))).toContain("before it was opened");
  expect(problem(draft({ symbol: "" }))).toBe("Which market?");
});

test("the numbers of the lesson come out as the lesson says", () => {
  const s = numbers(made(LESSON))!;
  expect(s.count).toBe(20);
  expect(s.wins).toBe(8);
  expect(s.sum).toBeCloseTo(1);
  expect(s.mean).toBeCloseTo(0.05);
  expect(s.avgWin).toBeCloseTo(13.5 / 8);
  expect(s.avgLoss).toBeCloseTo(12.5 / 12);
  expect(s.profitFactor).toBeCloseTo(1.08);
  expect((s.high! - s.low!) / 4).toBeCloseTo(0.31, 1);
  expect(judgement(s).level).toBe("open");
  expect(judgement(s).text).toMatch(/about [\d,]+ trades/);
});

test("the running total and its largest fall", () => {
  const s = numbers(made([2, -1, -1, -1, 3]))!;
  expect(s.sum).toBeCloseTo(2);
  expect(s.fall).toBeCloseTo(3);
  expect(judgement(s).level).toBe("few");
  expect(numbers([])).toBeNull();
  expect(judgement(numbers(made(Array.from({ length: 30 }, (_, k) => (k % 3 ? 1 : -0.5))))!).level).toBe("good");
  expect(judgement(numbers(made(Array.from({ length: 30 }, (_, k) => (k % 3 ? -1 : 0.5))))!).level).toBe("bad");
});

test("open trades are not counted, and money only where an amount was given", () => {
  const [a, b] = made([2, -1]);
  const s = numbers([{ ...a!, risked: 50 }, b!, { ...draft({ exit: null, closed: null }), id: "open" }])!;
  expect(s.count).toBe(2);
  expect(s.money).toBeCloseTo(100);
});

test("the groups split the same trades", () => {
  const list = made([1, -1, 1]).map((t, k) => ({ ...t, followed: k !== 1, setup: k ? "break" : "fade" }));
  const by = Object.fromEntries(groups(list, "UTC").map((g) => [g.name, g.rows.map((r) => [r.label, r.count])]));
  expect(by["Setup"]).toEqual([["break", 2], ["fade", 1]]);
  expect(by["Rules"]).toEqual([["followed", 2], ["broken", 1]]);
  expect(by["Weekday"]).toEqual([["Mon", 1], ["Tue", 1], ["Wed", 1]]);
  expect(by["Time of day"]).toEqual([["08-12", 3]]);
});

test("trades are kept, changed and deleted; broken entries are left out", () => {
  expect(keepTrade(draft({ stop: 101 }))).toContain("below");
  expect(trades()).toEqual([]);
  expect(keepTrade(draft({ exit: null, closed: null }), undefined, day)).toBeNull();
  const [t] = trades();
  expect(keepTrade({ ...draft(), closed: null }, t!.id, day + 7_200_000)).toBeNull();
  expect(trades()).toHaveLength(1);
  expect(trades()[0]).toMatchObject({ exit: 104, closed: day + 7_200_000 });
  forgetTrades();
  expect(trades()).toHaveLength(1);
  deleteTrade(t!.id);
  expect(trades()).toEqual([]);
  expect(cleanTrades([null, { id: "x" }, { ...draft(), id: "y", stop: 200 }, { ...draft(), id: "z" }])).toHaveLength(1);
  expect(STORAGE_KEYS).toContain(JOURNAL_KEY);
  expect(journalTable(made([2])).rows[0]).toContain("2.000");
});
