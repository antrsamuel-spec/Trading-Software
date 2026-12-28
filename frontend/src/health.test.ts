// OBRIUM item 2: one place that knows whether the data on screen is current.
import { afterEach, describe, expect, it, vi } from "vitest";

import { LiveFeed } from "./live/feed";
import { beat, expectFeed, forgetAll, gap, quit, readHealth } from "./live/health";

const T = Date.UTC(2026, 11, 28, 12);

afterEach(() => { forgetAll(); vi.useRealTimers(); });

describe("data health", () => {
  it("says nothing is running when no feed is expected", () => {
    expect(readHealth(T, true).state).toBe("idle");
  });

  it("is waiting until a feed speaks, then current, then silent after its own limit", () => {
    expectFeed("prices", "prices", "Binance prices", undefined, T);
    expect(readHealth(T + 3000, true).state).toBe("waiting");
    beat("prices", T + 3000);
    expect(readHealth(T + 5000, true)).toMatchObject({ state: "ok", age: 2000 });
    expect(readHealth(T + 14_000, true)).toMatchObject({ state: "stale", age: 11_000 });
    // News arrives rarely: eleven quiet seconds are nothing there.
    forgetAll();
    expectFeed("news", "news", "Headlines", undefined, T);
    beat("news", T);
    expect(readHealth(T + 11_000, true).state).toBe("ok");
  });

  it("goes stale when one of several feeds stops, also one that never spoke", () => {
    expectFeed("a", "prices", "A", undefined, T);
    expectFeed("b", "options", "B", undefined, T);
    beat("a", T + 19_000);
    const h = readHealth(T + 20_000, true);
    expect(h.state).toBe("stale");
    expect(h.rows.map((r) => [r.label, r.stale, r.heard])).toEqual([["A", false, true], ["B", true, false]]);
  });

  it("is offline whatever the feeds last said, and counts gaps", () => {
    expectFeed("a", "trades", "A", undefined, T);
    beat("a", T);
    gap("a");
    expect(readHealth(T + 1000, false).state).toBe("offline");
    expect(readHealth(T + 1000, true).rows[0]!.gaps).toBe(1);
  });

  it("forgets a feed that was closed on purpose, and keeps its age over a reconnect", () => {
    expectFeed("a", "trades", "A", undefined, T);
    beat("a", T);
    expectFeed("a", "trades", "A", undefined, T + 60_000);
    expect(readHealth(T + 60_000, true).age).toBe(60_000);
    quit("a");
    expect(readHealth(T + 60_000, true).state).toBe("idle");
  });

  it("measures the computer's clock against the exchange by the least delayed message", () => {
    expectFeed("a", "prices", "A", undefined, T);
    beat("a", T, T + 1500);
    beat("a", T + 100, T + 100 + 900);
    expect(readHealth(T + 200, true).clockOffset).toBeGreaterThan(1400);
  });
});

describe("the trade list's own state (audit: 'not live' above listed trades)", () => {
  it("is live while trades arrive, whether or not the order book has synced", () => {
    let now = T;
    const Silent = class { close() {} } as unknown as typeof WebSocket;
    vi.useFakeTimers();
    const feed = new LiveFeed("BTCUSDT", 0.1, { WebSocket: Silent, fetch: (() => new Promise(() => {})) as typeof fetch, now: () => now });
    feed.subscribe(() => {});
    expect(feed.tradesLive()).toBe(false);
    feed.onTrade(JSON.stringify({ e: "aggTrade", E: T, a: 5, p: "100", q: "1", T, m: false }));
    expect(feed.status.state).not.toBe("live");
    expect(feed.tradesLive()).toBe(true);
    now += 16_000;
    expect(feed.tradesLive()).toBe(false);
    feed.stop();
  });
});

describe("gaps in the trade stream", () => {
  it("counts a jump between two streamed trades, not the join with the downloaded ones", () => {
    const Silent = class { close() {} } as unknown as typeof WebSocket;
    vi.useFakeTimers();
    const trade = (a: number) => ({ e: "aggTrade", E: T, a, p: "100", q: "1", T, m: false });
    const feed = new LiveFeed("BTCUSDT", 0.1, { WebSocket: Silent, fetch: (async () => new Response(JSON.stringify([trade(1)]))) as typeof fetch, now: () => T });
    feed.subscribe(() => {});
    const gaps = () => readHealth(T, true).rows.find((r) => r.label === "BTCUSDT trades")!.gaps;
    return feed.seedTrades().then(() => {
      feed.onTrade(JSON.stringify(trade(10)));
      expect(gaps()).toBe(0);
      feed.onTrade(JSON.stringify(trade(20)));
      expect(gaps()).toBe(1);
      feed.stop();
    });
  });
});
