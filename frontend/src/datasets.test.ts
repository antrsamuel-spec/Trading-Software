// DATA (D-144): the sets that can be saved as files.
import { describe, expect, it } from "vitest";

import { coinFor, DATASETS, MOST, periods, pieces, readWish, stamp, wide, windowFor } from "./terminal/datasets";

const work = () => { const told: number[] = []; return { told, k: { tell: (s: number) => { told.push(s); }, signal: new AbortController().signal } }; };
describe("data as files", () => {
  it("reads what was typed and never offers a file that is too long", () => {
    expect(readWish("")).toMatchObject({ set: { word: "CANDLES" }, interval: "1h", days: 30 });
    expect(readWish("candles 5m 90")).toMatchObject({ interval: "5m", days: 90 });
    expect(readWish("CANDLES 1M 365").days).toBe(30);   // 525,600 lines would be too many
    expect(readWish("CHAIN")).toMatchObject({ set: { word: "CHAIN" }, interval: "", days: 0 });
    expect(readWish("INTEREST 1M").interval).toBe("1h"); // open interest has no one-minute steps
    const c = DATASETS[0]!;
    expect(periods(c, "1m").filter((p) => p.fits).map((p) => p.days)).toEqual([1, 7, 30]);
    for (const d of DATASETS) for (const step of d.intervals ?? [""]) for (const p of periods(d, step)) if (p.fits && d.perDay) expect(d.perDay({ "1m": 60, "5m": 300, "15m": 900, "30m": 1800, "1h": 3600, "2h": 7200, "4h": 14_400 }[step as string] ?? 86_400) * p.days).toBeLessThanOrEqual(MOST);
  });
  it("has one word for each set, and says what every set is and where it comes from", () => {
    expect(new Set(DATASETS.map((d) => d.word)).size).toBe(DATASETS.length);
    for (const d of DATASETS) { expect(d.word).toMatch(/^[A-Z]{3,12}$/); expect(d.about.length).toBeGreaterThan(20); expect(d.source.length).toBeGreaterThan(5); expect(d.columns.length).toBeGreaterThan(0); expect(!!d.market && !!d.coin).toBe(false); }
  });
  it("asks for a long period in pieces without a gap or an overlap", async () => {
    const { told, k } = work(), asked: [number, number][] = [];
    const got = await pieces(1000, 1000 + 95, 20, async (a, b) => { asked.push([a, b]); return Array.from({ length: b - a + 1 }, (_, n) => a + n); }, k);
    expect(got).toEqual(Array.from({ length: 96 }, (_, n) => 1000 + n));
    expect(asked).toHaveLength(5); expect(told.at(-1)).toBe(1);
    const c = new AbortController(); c.abort(new Error("other choice"));
    await expect(pieces(0, 100, 10, async () => [1], { tell: () => {}, signal: c.signal })).rejects.toThrow("other choice");
  });
  it("puts series side by side by date", () => {
    const t = Date.UTC(2026, 0, 1) / 1000, day = 86_400;
    expect(wide("Date", [{ name: "A", points: [{ time: t, value: 1 }, { time: t + day, value: 2 }] }, { name: "B", points: [{ time: t + day, value: 9 }] }])).toEqual({ head: ["Date", "A", "B"], rows: [["2026-01-01", 1, null], ["2026-01-02", 2, 9]] });
    expect(stamp(t * 1000 + 61_000)).toBe("2026-01-01 00:01:01");
    expect(coinFor("ETH")).toBe("ETH"); expect(coinFor("DOGE")).toBe("BTC");
    expect(windowFor(7, 1e12)).toEqual({ from: 1e12 - 7 * 86_400_000, to: 1e12 });
  });
});
