/** Reading the recorder's saved order book into the heatmap (OBRIUM item 4). */
import { describe, expect, it, vi } from "vitest";

import { STORAGE_KEYS } from "./legal/access";
import { HALF_ROWS, HeatStore } from "./live/heatStore";
import { loadRecorder, RECORDER_KEY, saveRecorder } from "./live/recorderSettings";
import { BACKUP_KEYS } from "./terminal/backup";
import { addHistory, columnsFrom, fetchRows, recorderUrl } from "./live/recorderHistory";

// [time, price step, bids [price, quantity], asks]
const row = (t: number, bid = 100, ask = 102) => [t, 2, [[bid - 2, 5], [bid, 3]], [[ask, 4]]];

describe("recorded order book", () => {
  it("becomes heat columns that keep the resting quantity, spread over the finer rows", () => {
    const [c] = columnsFrom([row(1000)], 1);
    expect([c!.t, c!.bid, c!.ask, c!.coverLo, c!.coverHi]).toEqual([1000, 100, 102, 98, 104]);
    const at = (price: number) => c!.qty[price - c!.lo];
    expect([at(98), at(99), at(100), at(101), at(102), at(103)]).toEqual([2.5, 2.5, 1.5, 1.5, 2, 2]);
    expect(c!.qty.reduce((a, b) => a + b, 0)).toBe(12);
  });

  it("leaves a hole where nothing was recorded", () => {
    const cols = columnsFrom([row(0), row(10_000), row(20_000), row(600_000)], 1);
    expect(cols.map((c) => c.dt)).toEqual([10_000, 10_000, 10_000, 10_000]);
  });

  it("drops rows that make no sense", () => {
    expect(columnsFrom([[1, 0, [], []], [2, 2, "x", []], [3, 2, [[1, 1]], []], "junk" as never], 1)).toEqual([]);
  });

  it("goes in front of what is already on screen, never over it", () => {
    const store = new HeatStore(1);
    store.columns.push(...columnsFrom([row(30_000)], 1));
    expect(addHistory(store, columnsFrom([row(0), row(10_000), row(30_000)], 1))).toBe(2);
    expect(store.columns.map((c) => c.t)).toEqual([0, 10_000, 30_000]);
  });

  it("asks the recorder page by page, with the token in the header only", async () => {
    const asked: [string, string][] = [];
    const fake = (async (url: string, init: { headers: Record<string, string> }) => {
      asked.push([url, init.headers.Authorization!]);
      return { ok: true, status: 200, json: async () => (asked.length === 1 ? { rows: [row(5)], more: true } : { rows: [row(9)], more: false }) };
    }) as unknown as typeof fetch;
    const rows = await fetchRows("http://127.0.0.1:8200/", "secret-token-123456", "book", "BTCUSDT", 0, 100, fake);
    expect(rows.map((r) => r[0])).toEqual([5, 9]);
    expect(asked[1]![0]).toContain("from=6");
    expect(asked.every(([url, auth]) => !url.includes("secret") && auth === "Bearer secret-token-123456")).toBe(true);
  });

  it("says why it cannot read, and takes only web addresses", async () => {
    const no = (async () => ({ ok: false, status: 401 })) as unknown as typeof fetch;
    await expect(fetchRows("http://127.0.0.1:8200", "t", "book", "BTCUSDT", 0, 1, no)).rejects.toThrow("token");
    expect(recorderUrl("127.0.0.1:8200")).toBeNull();
    expect(recorderUrl("javascript:alert(1)")).toBeNull();
    expect(recorderUrl("http://127.0.0.1:8200/x?y=1")).toBe("http://127.0.0.1:8200");
  });
});

describe("connecting the recorder", () => {
  it("keeps far-off orders out, and older columns as long as they were asked for", () => {
    const [c] = columnsFrom([[1000, 2, [[2, 9], [100_000, 1]], [[100_002, 1], [900_000, 9]]]], 1);
    expect(c!.qty.length).toBeLessThanOrEqual(2 * HALF_ROWS + 1);
    expect(c!.qty.reduce((a, b) => a + b, 0)).toBeCloseTo(2);
    const store = new HeatStore(1);
    store.keepMs = 24 * 3_600_000;
    store.columns.push(...columnsFrom([row(0)], 1));
    store.compact(5 * 3_600_000);
    expect(store.columns).toHaveLength(1);
  });

  it("keeps the address and token in the browser, out of every backup", () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } });
    saveRecorder({ url: "http://127.0.0.1:8787", token: "secret-token-123456" });
    expect(loadRecorder()).toEqual({ url: "http://127.0.0.1:8787", token: "secret-token-123456" });
    kept.set(RECORDER_KEY, "{broken");
    expect(loadRecorder()).toEqual({ url: "http://127.0.0.1:8787", token: "" });
    expect(STORAGE_KEYS).toContain(RECORDER_KEY);
    expect(BACKUP_KEYS).not.toContain(RECORDER_KEY);
    vi.unstubAllGlobals();
  });
});
