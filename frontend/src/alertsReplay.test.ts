/**
 * Item 7's "each type has a test ... and no alert fires twice for one event": messages in the exchange's format, made
 * up here (its data may not be republished), go through the real feed code, every message delivered twice, and the
 * rule is checked every second as the app does.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { CandleFeed } from "./live/candleFeed";
import { fresh, type Condition } from "./live/conditions";
import { DerivFeed } from "./live/derivFeed";
import type { FeedDeps } from "./live/feed";
import { KINDS, newCondition, pass, type Alert, type AlertState, type Sources } from "./live/watch";

const T0 = 1_800_000_000_000;   // the start of a minute
let now = T0;

class Socket { static last: Socket; onmessage: ((e: { data: string }) => void) | null = null; onclose: (() => void) | null = null; constructor() { Socket.last = this; } close() {} }
let answers: Record<string, unknown> = {};
const deps = (): FeedDeps => ({
  WebSocket: Socket as unknown as typeof WebSocket, now: () => now,
  fetch: (async (url: string) => ({ ok: true, json: async () => answers[Object.keys(answers).find((k) => url.includes(k)) ?? ""] ?? [] })) as unknown as typeof fetch,
});

const kline = (minute: number, close: number, volume = 10) => JSON.stringify({ data: { e: "kline", E: T0 + minute * 60_000 + 30_000, k: { t: T0 + minute * 60_000, o: "100", h: String(Math.max(100, close)), l: String(Math.min(100, close)), c: String(close), v: String(volume), x: false } } });
const quiet: Omit<Sources, "now"> = { bars: [], trades: [], book: null, news: [], events: [], funding: null, openInterest: [], liquidations: [], cumDelta: null, signals: [] };

afterEach(() => { vi.useRealTimers(); answers = {}; now = T0; });

/** Runs one rule: at each step the world changes (twice over, as after a reconnect), then ten seconds are checked. */
async function fires(condition: Condition, steps: (() => void | Promise<void>)[], sources: () => Omit<Sources, "now">): Promise<number> {
  const rule: Alert = { id: "a", symbol: "BTC", interval: "1m", conditions: [condition], join: "and", repeat: "always", cooldownMs: 0, expires: null, onClose: false, name: "", memory: fresh() };
  let state: AlertState = { v: 1, rules: [rule], log: [] }, count = 0;
  for (const [i, step] of steps.entries()) {
    now = T0 + i * 60_000 + 40_000;
    await step();
    await step();
    for (let s = 0; s < 10; s++, now += 1000) {
      const got = pass(state, () => ({ ...sources(), now }), () => 0.1);
      state = got.state;
      count += got.fired.length;
    }
  }
  return count;
}

/** Candles through the real candle feed. */
function candles(condition: Condition, closes: [number, number?][]) {
  const feed = new CandleFeed("BTCUSDT", "1m", deps());
  return fires(condition, closes.map(([close, volume], i) => () => { feed.onMessage(kline(i, close, volume)); }), () => ({ ...quiet, bars: [...feed.bars.values()] }));
}

/** Funding, forced orders, open interest and delta through the real feed for them. */
async function derivatives(condition: Condition, steps: ((send: (data: object) => void) => void)[], polled: (i: number) => Record<string, unknown> = () => ({})) {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "setTimeout", "clearTimeout"] });
  const feed = new DerivFeed("BTCUSDT", false, deps());
  const off = feed.subscribe(condition.kind === "oi", condition.kind === "cumdelta");
  const send = (data: object) => Socket.last.onmessage!({ data: JSON.stringify({ data }) });
  let i = 0;
  const count = await fires(condition, steps.map((step, k) => async () => {
    if (k !== i) i = k;
    answers = polled(k);
    step(send);
    await vi.advanceTimersByTimeAsync(60_000);   // the next poll
  }), () => ({ ...quiet, funding: feed.live() ? feed.funding : null, openInterest: feed.interestLive() ? feed.openInterest : [], liquidations: feed.liquidations, cumDelta: feed.cumDelta() }));
  off();
  return count;
}

const heartbeat = (send: (d: object) => void, rate = "0.0001") => send({ e: "markPriceUpdate", r: rate });
const listed = <T,>(steps: T[][], key: keyof Omit<Sources, "now">) => {
  let i = 0;
  return { steps: steps.map((_, k) => () => { i = k; }), sources: () => ({ ...quiet, [key]: steps[i] }) };
};

const replays: Record<Condition["kind"], () => Promise<number>> = {
  price: () => candles({ kind: "price", dir: "above", level: 105 }, [[100], [106], [107]]),
  level: () => {
    // Hourly candles: the whole day before reaches 110, then today comes up to it, twice.
    const feed = new CandleFeed("BTCUSDT", "1h", deps()), midnight = T0 - (T0 % 86_400_000);
    const hour = (h: number, high: number) => feed.onMessage(JSON.stringify({ data: { e: "kline", E: midnight + h * 3_600_000 + 1000, k: { t: midnight + h * 3_600_000, o: "100", h: String(high), l: "100", c: "100", v: "1", x: false } } }));
    for (let h = -24; h < 0; h++) hour(h, h === -5 ? 110 : 105);
    return fires({ kind: "level", line: "Previous day high" }, [108, 111, 112].map((high) => () => { hour(0, high); }), () => ({ ...quiet, bars: [...feed.bars.values()] }));
  },
  move: () => candles({ kind: "move", pct: 5, minutes: 2 }, [[100], [101], [102], [110]]),
  indicator: () => candles({ kind: "indicator", config: { id: "a", kind: "sma", params: { length: 2 } }, line: 0, dir: "above", level: 105 }, [[100], [100], [120], [120]]),
  volume: () => candles({ kind: "volume", times: 3, bars: 2 }, [[100], [100], [100], [100, 90]]),
  funding: () => derivatives({ kind: "funding", dir: "above", level: 0.05 }, [(s) => heartbeat(s), (s) => heartbeat(s, "0.001"), (s) => heartbeat(s, "0.001")]),
  liquidations: () => derivatives({ kind: "liquidations", minUsd: 5000, minutes: 10 }, [(s) => heartbeat(s), (s) => { heartbeat(s); s({ e: "forceOrder", o: { T: now, q: "1", ap: "4000" } }); }, (s) => heartbeat(s)]),
  oi: () => derivatives({ kind: "oi", pct: 10, minutes: 1 }, [(s) => heartbeat(s), (s) => heartbeat(s), (s) => heartbeat(s), (s) => heartbeat(s)], (i) => ({ "fapi/v1/openInterest?": { time: T0 + i * 60_000, openInterest: ["100", "101", "130", "130"][i] } })),
  cumdelta: () => derivatives({ kind: "cumdelta", dir: "above", level: 50 }, [(s) => heartbeat(s), (s) => heartbeat(s), (s) => heartbeat(s)], (i) => ({ klines: [[0, "", "", "", "", "100", 0, "", 0, i === 0 ? "50" : "90"]] })),
  trade: () => { const big = { t: T0 + 100_000, p: 100, q: 50, sell: false }; const x = listed([[], [{ id: 1, ...big }], [{ id: 1, ...big }]], "trades"); return fires({ kind: "trade", minUsd: 1000 }, x.steps, x.sources); },
  imbalance: () => { const x = listed([[{ bidUsd: 1, askUsd: 1 }], [{ bidUsd: 9, askUsd: 1 }], [{ bidUsd: 9, askUsd: 1 }]], "book"); return fires({ kind: "imbalance", side: "bids", ratio: 3 }, x.steps, () => ({ ...quiet, book: (x.sources().book as unknown as Sources["book"][])[0]! })); },
  news: () => { const n = { id: "1", time: T0 + 90_000, title: "SEC sues" }; const x = listed([[], [n], [n]], "news"); return fires({ kind: "news", keyword: "SEC" }, x.steps, x.sources); },
  event: () => { const e = { id: "cpi", time: T0 + 20 * 60_000, title: "US CPI" }; return fires({ kind: "event", minutes: 18 }, Array.from({ length: 4 }, () => () => {}), () => ({ ...quiet, events: [e] })); },
  strategy: () => { const sig = { id: "mine", time: T0 + 60_000, side: "long" as const }; const x = listed([[], [sig], [sig]], "signals"); return fires({ kind: "strategy", id: "mine", side: "long" }, x.steps, x.sources); },
};

describe("every kind of alert fires once for one event", () => {
  it("has a replay for every kind the form offers", () => {
    for (const { kind } of KINDS) { expect(replays[kind], kind).toBeTypeOf("function"); expect(newCondition(kind).kind).toBe(kind); }
  });
  for (const { kind, label } of KINDS) it(label, async () => { expect(await replays[kind]()).toBe(1); });
});
