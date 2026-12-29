import { describe, expect, it } from "vitest";
import type { Bar } from "./api";
import { NO_PRACTICE, REPLAY_HIDDEN, fill, order, replayPayload, startAt } from "./chart/replay";

const bar = (time: number, open: number, close: number) => ({ time, open, high: Math.max(open, close), low: Math.min(open, close), close, volume: 1 } as unknown as Bar);
const bars = [bar(100, 10, 11), bar(200, 12, 13), bar(300, 14, 9), bar(400, 8, 8)];

describe("replaying the past", () => {
  it("starts at the first candle of the date and gives out nothing after the cursor", () => {
    expect(startAt(bars, 200)).toBe(1); // candles before the date are shown, the date's are still to come
    expect(startAt(bars, 0)).toBe(1); // at least one candle
    const got = replayPayload({ symbol: "BTC", bars: [], rolls: [{ time: 100 }, { time: 400 }], observed_rolls: [{ time: 400 }] } as never, bars, 2) as never as { bars: unknown[]; rolls: unknown[]; observed_rolls: unknown[] };
    expect(got.bars).toEqual(bars.slice(0, 2));
    expect(got.rolls).toEqual([]);
    expect(got.observed_rolls).toEqual([]);
    for (const kind of ["liq", "bubbles", "spotdelta", "divergence", "expected"]) expect(REPLAY_HIDDEN).toContain(kind);
  });

  it("fills a practice order at the next candle's open, never at one already seen", () => {
    let p = order(NO_PRACTICE, "long");
    expect(p.position).toBeNull();
    p = fill(p, bars[1]!);
    expect(p.position).toEqual({ side: "long", entry: 12, time: 200 });
    p = fill(order(p, "close"), bars[2]!);
    expect(p.position).toBeNull();
    expect(p.trades).toEqual([{ side: "long", entry: 12, exit: 14, opened: 200, closed: 300, percent: (2 / 12) * 100 }]);
    p = fill(order(p, "short"), bars[3]!);
    expect(p.position!.side).toBe("short");
    p = fill(order(p, "long"), bars[3]!); // the other side closes and opens
    expect(p.trades.length).toBe(2);
    expect(p.position!.side).toBe("long");
  });
});
