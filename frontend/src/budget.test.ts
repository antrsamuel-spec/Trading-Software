import { afterEach, describe, expect, it, vi } from "vitest";

import { banEnd, Budget, budget, BULK_LIMIT, costOf, FULL_LIMIT, meteredFetch } from "./live/budget";

const K = (limit: number) => `https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=1h&limit=${limit}`;
/** A clock that moves only while somebody waits. */
const clock = () => { const t = { now: 0 }; return { t, b: new Budget(() => t.now, async (ms) => { t.now += ms; }) }; };

describe("what the page may still ask Binance (F-117)", () => {
  it("knows the price of a request", () => {
    expect([99, 100, 500, 1000, 1500].map((n) => costOf(K(n)))).toEqual([1, 2, 5, 5, 10]);
    expect(costOf("https://fapi.binance.com/fapi/v1/ticker/24hr")).toBe(40);
    expect(costOf("https://fapi.binance.com/futures/data/openInterestHist?symbol=BTCUSDT")).toBe(0);
    expect(costOf("https://api.example.com/klines")).toBeNull();
  });
  it("lets large loads wait, never above the limit, and in order", async () => {
    const { t, b } = clock(), done: number[] = [];
    let most = 0;
    await Promise.all(Array.from({ length: 400 }, (_, k) => b.take(10).then(() => { done.push(k); most = Math.max(most, b.used()); })));
    expect(most).toBeLessThanOrEqual(BULK_LIMIT);
    expect(done).toEqual([...done].sort((x, y) => x - y));
    expect(t.now).toBeGreaterThan(2 * 60_000 - 1);       // 4,000 points at 1,400 a minute
    expect(t.now).toBeLessThan(4 * 60_000);
  });
  it("says while it is holding a load back", async () => {
    const t = { now: 0 }, seen: boolean[] = [];
    const b: Budget = new Budget(() => t.now, async (ms) => { seen.push(b.waiting); t.now += ms; });
    await b.take(10);
    expect(seen).toEqual([]);
    b.add(BULK_LIMIT);
    await b.take(10);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every(Boolean)).toBe(true);
    expect(b.waiting).toBe(false);
  });
  it("keeps a reserve for prices and small requests", async () => {
    const { t, b } = clock();
    b.add(BULK_LIMIT);
    await b.take(1);
    expect(t.now).toBe(0);
    b.add(FULL_LIMIT);
    await b.take(1);
    expect(t.now).toBeGreaterThanOrEqual(60_000);
  });
  it("asks nothing during a pause and tells the engine", async () => {
    const { t, b } = clock(), told: number[] = [];
    b.onClose((u) => told.push(u));
    b.close(90_000); b.close(50_000);
    expect(told).toEqual([90_000]);
    await expect(b.take(1)).rejects.toThrow("Binance asks for a pause until");
    await expect(b.room(10)).rejects.toThrow("pause");
    t.now = 90_001;
    await b.take(1);
  });
  it("reads the end of a ban from the answer", () => {
    expect(banEnd('{"code":-1003,"msg":"Way too many requests; IP banned until 1798405734424. Please"}', 1798404900000)).toBe(1798405734424);
    expect(banEnd("", 1000)).toBe(61_000);
  });
});

describe("the metered fetch", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("stops after a refusal, and leaves other servers alone", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (u: string) => { asked.push(u); return new Response(`banned until ${Date.now() + 60_000}`, { status: u.includes("binance") ? 418 : 200 }); });
    await expect(meteredFetch(K(500))).rejects.toThrow("pause");
    await expect(meteredFetch(K(500))).rejects.toThrow("pause");
    expect((await meteredFetch("https://api.example.com/x")).status).toBe(200);
    expect(asked).toHaveLength(2);
    expect(budget.used()).toBe(5);
  });
});
