import { describe, expect, it } from "vitest";
import { checkRun, chainOk, cleanRuns, compareRun, startRun } from "./forwardRun";

const body = { symbol: "BTC", interval: "5m", source: "binance", days: 20, strategy: "sma_cross", params: { fast: 10 }, risk: null };
const trade = (entry: string, entryPrice: number, exitPrice: number, reason = "signal") => ({ direction: "long" as const, quantity: 1, entry_time: entry, entry_price: entryPrice, exit_time: entry, exit_price: exitPrice, net_pnl: exitPrice - entryPrice - 0.1, exit_reason: reason });
const at = Date.parse("2026-12-20T00:00:00Z");
const before = trade("2026-12-19T23:00:00+00:00", 100, 101), one = trade("2026-12-20T01:00:00+00:00", 100, 102), two = trade("2026-12-20T02:00:00+00:00", 100, 99);
const run = () => startRun(body as never, "SMA cross", { trades: [before, trade("2026-12-18T00:00:00+00:00", 100, 103)], point: 1 }, at);

describe("a forward test", () => {
  it("logs only trades entered after the lock and finished, each one once", () => {
    let r = checkRun(run(), [before, one, trade("2026-12-20T03:00:00+00:00", 100, 100, "end of data")], 1, at + 1);
    expect(r.log.map((e) => e.entry_time)).toEqual([one.entry_time]);
    expect(r.log[0]!.percent).toBeCloseTo(1.9);
    r = checkRun(r, [one, two], 1, at + 2);
    expect(r.log.length).toBe(2);
    expect(r.changed).toBe(0);
  });

  it("keeps what was logged when a later check disagrees, and notices a log that was edited", () => {
    let r = checkRun(run(), [one], 1, at + 1);
    r = checkRun(r, [{ ...one, exit_price: 150 }], 1, at + 2);
    expect(r.log[0]!.exit_price).toBe(102);
    expect(r.changed).toBe(1);
    expect(chainOk(r)).toBe(true);
    expect(chainOk({ ...r, log: [{ ...r.log[0]!, exit_price: 150 }] })).toBe(false);
    expect(cleanRuns(JSON.parse(JSON.stringify([r])))).toEqual([r]);
  });

  it("says when there are too few trades, and when the average has left the backtest's range", () => {
    expect(compareRun(run()).level).toBe("few");
    const losers = Array.from({ length: 25 }, (_, k) => trade(`2026-12-21T${String(k % 24).padStart(2, "0")}:${k > 23 ? "30" : "00"}:00+00:00`, 100, 95));
    const bad = checkRun(run(), losers, 1, at + 9e8);
    expect(compareRun(bad).level).toBe("drift");
    expect(compareRun(bad).forward.trades).toBe(25);
  });
});
