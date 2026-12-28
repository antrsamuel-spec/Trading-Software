/** Locked tests: which candles count, what is kept and what the words say. */
import { beforeEach, expect, test } from "vitest";

import { ENOUGH, FORWARD_KEY, cleanLocked, daysFor, forgetLocked, forwardWords, lockOf, locked, sameRule, saveLocked, sinceWhen } from "./forward";
import type { EventsResponse, ForwardBlock } from "./lab";
import { STORAGE_KEYS } from "./legal/access";

const HOUR = 3_600_000, now = Date.parse("2026-12-28T12:30:00Z");
const out = (at: string): EventsResponse => ({ interval: "1h", condition: "RSI is below 30", section: { mode: "all", rules: [{ left: { kind: "number", value: 1 }, op: "gt", right: { kind: "number", value: 0 } }] },
  hold: 12, direction: "up", compare: "any", count: "every", trials: 3, now: [{ market: "BTC", at, on: false, since: null, share: 0.1 }],
  main: { all: { count: 40, diff_bps: 12, net_bps: 4 } } }) as unknown as EventsResponse;
const asked = { selection: { symbol: "BTC", interval: "1h", source: "binance", days: 365 }, symbols: ["ETH"], oos: 0.3 };
const block = (more: Partial<ForwardBlock>): Omit<ForwardBlock, "cases"> => ({ since: "2026-01-01T00:00:00Z", candles: 500, count: 20, running: 0, mean_bps: 30, any_bps: 5, diff_bps: 25, low_bps: 5, high_bps: 45, net_bps: 14, right_share: 0.6, ...more });

const bag = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } };
beforeEach(() => { bag.clear(); forgetLocked(); });

test("only candles that close after the lock count", () => {
  // The newest candle of the result opened at 11:00 and was complete: it must not count, so cases start after it.
  expect(sinceWhen(out("2026-12-28T11:00:00Z"), now)).toBe("2026-12-28T11:30:00.000Z");
  // An old result locked much later: candles that closed before the lock were on the screen or could have been, so they do not count either.
  expect(sinceWhen(out("2026-12-01T00:00:00Z"), now)).toBe(new Date(now - HOUR).toISOString());
  // A candle still ahead of now minus its length (a daily stock candle stamped at midnight) stays out.
  expect(sinceWhen(out("2026-12-28T12:00:00Z"), now)).toBe("2026-12-28T12:00:00.000Z");
});

test("a locked test keeps what was tested and what it said then", () => {
  const t = lockOf(out("2026-12-28T11:00:00Z"), asked, now);
  expect(t).toMatchObject({ hold: 12, direction: "up", trials: 3, symbols: ["ETH"], found: { cases: 40, diff_bps: 12, net_bps: 4 }, checked: null });
  expect(sameRule(t, lockOf(out("2026-12-01T00:00:00Z"), asked, now + HOUR))).toBe(true);
  expect(sameRule(t, { ...t, hold: 24 })).toBe(false);
  expect(saveLocked([t])).toBe(true);
  forgetLocked();
  expect(locked()).toEqual([t]);
  expect(STORAGE_KEYS).toContain(FORWARD_KEY);
});

test("broken entries are left out", () => {
  const good = lockOf(out("2026-12-28T11:00:00Z"), asked, now);
  const bad: unknown[] = [null, 7, { ...good, id: "a", since: "never" }, { ...good, id: "b", direction: "auto" }, { ...good, id: "c", section: { mode: "all", rules: [] } }, { ...good, id: "d", selection: null }];
  expect(cleanLocked([...bad, good, good])).toEqual([good]);
  expect(cleanLocked("nothing")).toEqual([]);
});

test("enough days are loaded to reach back to the lock", () => {
  const since = new Date(now - 40 * 24 * HOUR).toISOString();
  expect(daysFor([30, 90, 365, 730], 90, since, now)).toEqual({ days: 365, short: false });
  expect(daysFor([30, 90], 90, since, now)).toEqual({ days: 90, short: false });
  expect(daysFor([7, 30], 30, since, now)).toEqual({ days: 30, short: true });
});

test("the words say how much is known", () => {
  expect(forwardWords(block({ count: 0, diff_bps: null }), "up").title).toBe("No new case yet");
  expect(forwardWords(block({ count: ENOUGH - 1 }), "up").level).toBe("few");
  expect(forwardWords(block({}), "up").level).toBe("promising");
  expect(forwardWords(block({ low_bps: -5 }), "up").level).toBe("open");
  expect(forwardWords(block({}), "down").level).toBe("against");
  expect(forwardWords(block({ diff_bps: -25, low_bps: -45, high_bps: -5 }), "down").level).toBe("promising");
  expect(forwardWords(block({ net_bps: -2 }), "up").text).toContain("did not pay for its costs");
});
