import { describe, expect, it } from "vitest";

import { liqBuckets } from "./chart/liquidations";
import { fetchRecordedLiq, mergeLiq } from "./chart/recordedLiq";

const bar = (time: number) => ({ time, open: 1, high: 1, low: 1, close: 1, volume: 1 });
const bars = [0, 60, 120, 180, 240].map(bar);
const answer = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
/** A recorder that ran from second 65 to 250 and was off from 110 to 190. */
const recorder = (async (url: string) => {
  if (url.includes("kind=trades")) return answer({ rows: [[65_000, 1, 1, 0]], more: true });
  if (url.includes("kind=liquidations")) return answer({ rows: [[70_000, 100, 5, 1], [200_000, 100, 3, 0]], more: false });
  if (url.includes("/gaps")) return answer([{ kind: "liquidations", symbol: "BTCUSDT", from: 110_000, to: 190_000 }, { kind: "trades", symbol: "BTCUSDT", from: 0, to: 9e9 }]);
  return answer({ streams: [{ kind: "liquidations", symbol: "BTCUSDT", lastSeen: 250_000 }] });
}) as unknown as typeof fetch;

describe("liquidations the recorder kept", () => {
  it("reads orders, the recorded span and the holes in it", async () => {
    const got = await fetchRecordedLiq("http://x", "t", "btcusdt", 0, 300_000, recorder);
    expect(got).toEqual({ from: 65_000, to: 250_000, holes: [[110_000, 190_000]], list: [{ time: 70_000, usd: 500, long: true }, { time: 200_000, usd: 300, long: false }] });
  });

  it("is nothing when the recorder does not keep this market", async () => {
    expect(await fetchRecordedLiq("http://x", "t", "xrpusdt", 0, 1, (async () => answer({ rows: [], more: false })) as unknown as typeof fetch)).toBeNull();
  });

  it("leaves candles it cannot know blank, never zero", async () => {
    const got = (await fetchRecordedLiq("http://x", "t", "btcusdt", 0, 300_000, recorder))!;
    const data = mergeLiq(got, { list: [], since: null });
    expect(liqBuckets(bars, 60, data.list, data.since, 0, data.recorded).perBar.map((c) => c && c.long + c.short)).toEqual([null, 500, null, 300, 0]);
  });

  it("does not count an order twice when both heard it", async () => {
    const got = (await fetchRecordedLiq("http://x", "t", "btcusdt", 0, 300_000, recorder))!;
    const data = mergeLiq(got, { list: [{ time: 200_000, usd: 300, long: false }], since: 195_000 });
    expect(data.list.length).toBe(2);
    expect(data.since).toBe(195_000);
  });
});
