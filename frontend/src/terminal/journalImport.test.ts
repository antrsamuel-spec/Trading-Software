/** Bringing trades in from a CSV file, and the money the journal can count with (brief item 26). */
import { beforeEach, expect, test } from "vitest";

import { guessColumns, importTrades, parseCsv, parseTime } from "./journalImport";
import { cleanTrades, forgetTrades, importDrafts, keepTrade, moneyOf, numbers, resultR, trades } from "./journal";

const bag = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } };
beforeEach(() => { bag.clear(); forgetTrades(); });
const known = (s: string) => (s === "BTCUSDT" ? "BTC" : null);

test("a CSV with quotes, a mark at the front and either separator", () => {
  expect(parseCsv('\ufeffa,b\r\n"1,5","say ""x"""\r\n\r\n2,3\n')).toEqual([["a", "b"], ["1,5", 'say "x"'], ["2", "3"]]);
  expect(parseCsv("a;b\n1,5;2")).toEqual([["a", "b"], ["1,5", "2"]]);
});

test("times: a zone given in the text wins, else the one chosen", () => {
  expect(parseTime("2026-12-01 10:00:00", true)).toBe(Date.parse("2026-12-01T10:00:00Z"));
  expect(parseTime("2026-12-01T10:00:00+01:00", false)).toBe(Date.parse("2026-12-01T09:00:00Z"));
  expect(parseTime("1796119200000", false)).toBe(1796119200000);
  expect(parseTime("01/02/2026 10:00", true)).toBeNaN(); // day and month cannot be told apart
});

test("columns are guessed from the names of a fills export", () => {
  expect(guessColumns(["Date(UTC)", "Symbol", "Side", "Price", "Quantity", "Fee", "Realized Profit"], "fills")).toEqual({ time: 0, symbol: 1, side: 2, price: 3, qty: 4, fee: 5, pnl: 6 });
});

test("fills are merged into trades: entries and exits averaged, fees taken off, a flip split", () => {
  const rows = [
    ["2026-12-01 12:00:00", "BTCUSDT", "SELL", "130", "3", "0.3"], // newest first, as exports are
    ["2026-12-01 11:00:00", "BTCUSDT", "SELL", "120", "1", "0.1"],
    ["2026-12-01 10:30:00", "BTCUSDT", "BUY", "110", "1", "0.1"],
    ["2026-12-01 10:00:00", "BTCUSDT", "BUY", "100", "1", "0.1"],
    ["not a time", "BTCUSDT", "BUY", "100", "1", "0"],
  ];
  const got = importTrades(rows, { time: 0, symbol: 1, side: 2, price: 3, qty: 4, fee: 5 }, "fills", true, known);
  expect(got.skipped).toEqual([{ line: 6, why: "no time that can be read" }]);
  // +2 at 105; the first sell closes 1, the second closes 1 and opens a short of 2
  expect(got.drafts.map((d) => [d.symbol, d.side, d.entry, d.exit])).toEqual([["BTC", "long", 105, 125], ["BTC", "short", 130, null]]);
  expect(got.drafts[0]!.pnl).toBeCloseTo((125 - 105) * 2 - 0.4);
  expect(got.drafts[0]!.fee).toBeCloseTo(0.4);
  expect(got.drafts[0]!.stop).toBeNull();
});

test("one row per trade, with a stop or without, and a second import adds nothing", () => {
  const rows = [["BTCUSDT", "long", "100", "110", "2026-12-01 10:00", "2026-12-01 11:00", "95", "20"], ["ETH", "sell", "50", "55", "2026-12-02 10:00", "2026-12-02 11:00", "", "-5"], ["", "long", "1", "1", "2026-12-02 10:00", "", "", ""]];
  const got = importTrades(rows, { symbol: 0, side: 1, entry: 2, exit: 3, opened: 4, closed: 5, stop: 6, pnl: 7 }, "trades", true, known);
  expect(got.drafts.length).toBe(2);
  expect(got.skipped.length).toBe(1);
  expect(importDrafts(got.drafts)).toEqual({ added: 2, already: 0 });
  expect(importDrafts(got.drafts)).toEqual({ added: 0, already: 2 });
  const [eth, btc] = trades();
  expect(resultR(btc!)).toBeCloseTo((10 - 0) / 5);
  expect(resultR(eth!)).toBeNull();
  expect(moneyOf(eth!)).toBe(-5);
  expect(moneyOf({ ...btc!, funding: -1.5 })).toBe(18.5);
  expect(numbers(trades())!.count).toBe(1); // only trades with an R are in the R numbers
});

test("a trade typed in still needs its stop, and journals saved before this load as they were", () => {
  expect(keepTrade({ symbol: "BTC", side: "long", entry: 100, stop: null, exit: null, opened: 1, closed: null, setup: "", cost: 0, risked: null, followed: true, note: "" })).toContain("stop price");
  const old = [{ id: "a", symbol: "BTC", side: "long", entry: 100, stop: 98, exit: 104, opened: 1, closed: 2, setup: "", cost: 0, risked: 50, followed: true, note: "" }];
  expect(cleanTrades(old)).toEqual(old);
  expect(moneyOf(cleanTrades(old)[0]!)).toBe(100);
});
