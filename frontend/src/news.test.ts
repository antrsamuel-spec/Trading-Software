import { describe, expect, it } from "vitest";

import type { SymbolInfo } from "./api";
import { isAsset } from "./assets";
import type { FeedDeps } from "./live/feed";
import { classify, sameStory } from "./news/classify";
import { NewsFeed, safeUrl, SOURCES, toItem } from "./news/feed";
import { MoveWatch } from "./news/moves";
import { forgetAll, readHealth } from "./live/health";
import { MORE_NAMES, newsNames } from "./news/names";

let last: FakeWS | null = null;
class FakeWS {
  onmessage = null; onopen: (() => void) | null = null; onclose = null;
  constructor(readonly url: string) { last = this; }
  close() { /* nothing */ }
}
const deps = (now: () => number, body: unknown = { feed: [] }): FeedDeps =>
  ({ WebSocket: FakeWS as never, fetch: (async () => ({ ok: true, status: 200, json: async () => body })) as never, now });
const settle = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0)); };
const REUTERS = SOURCES[0]!.did, NBC = SOURCES.find((s) => s.name === "NBC News")!.did;
const post = (did: string, rkey: string, text: string, title = "", extra = {}) => JSON.stringify({ payload: { did, rkey, operation: "create", collection: "app.bsky.feed.post",
  record: { text, embed: title ? { external: { uri: "https://example.com/a", title, description: "First lines." } } : undefined, ...extra } } });

describe("news rules (D-101)", () => {
  it("marks breaking market news as major, and nothing else", () => {
    expect(classify("Nvidia reinstates Jensen Huang as CEO", "BREAKING: Nvidia reinstates Jensen Huang as CEO")).toMatchObject({ level: 2, affects: ["NVDA"] });
    expect(classify("", "BREAKING: Fed cuts interest rates by a quarter point")).toMatchObject({ level: 2, affects: ["market"] });
    expect(classify("", "BREAKING: Florida carries out its 21st execution").level).toBe(0);
    expect(classify("", "Record-breaking rains hit California").level).toBe(0);
    expect(classify("Meta is stuck in a trading range", "")).toMatchObject({ level: 1, event: false });
    expect(classify("Why Tesla fired its board", "")).toMatchObject({ level: 1, event: false });
  });

  it("knows more companies, metals and energy, but only alerts for the largest names (D-145)", () => {
    expect(classify("Coca-Cola raises its dividend by 5%", "")).toMatchObject({ level: 1, event: false, affects: ["KO"] });
    expect(classify("", "BREAKING: Boeing supplier and SpaceX sign a $2 billion deal")).toMatchObject({ level: 1, affects: ["SPCX"] });
    expect(classify("Review: the new Disney film is a delight", "").level).toBe(0);                    // not about business
    expect(classify("Gold hits a record as investors seek safety", "")).toMatchObject({ level: 1, affects: ["XAU"] });
    expect(classify("Norway wins gold in the relay before a crowd of millions", "").level).toBe(0);
    expect(classify("Oil prices jump after OPEC+ cuts output", "")).toMatchObject({ level: 1, affects: ["market", "CL"] });
    expect(classify("JPMorgan launches a stablecoin for its clients", "")).toMatchObject({ level: 1, affects: ["market", "JPM"] });
    expect(classify("Micron shares fall 8% after weak outlook", "").affects).toEqual(["MU"]);
    expect(classify("Micron-thick layers make better batteries", "").affects).toEqual([]);
    const s = (symbol: string, x = {}) => ({ symbol, base_asset: symbol, underlying: "EQUITY", ...x }) as SymbolInfo;
    expect(newsNames(s("TSLL"))).toEqual(["TSLL", "TSLA"]);
    expect(newsNames(s("SKHY"))).toEqual(["SKHY", "SKHYNIX"]);
    expect(newsNames(s("BZ"))).toEqual(["BZ", "CL"]);
    expect(newsNames(s("TQQQ"))).toEqual(["TQQQ", "QQQ", "market"]);
    for (const [ticker] of MORE_NAMES) expect(isAsset(ticker), ticker).toBe(true);
  });

  it("recognises the same story, but not another one about the same person", () => {
    expect(sameStory("Nvidia reinstates Jensen Huang as CEO", "Nvidia board reinstates Jensen Huang as CEO")).toBe(true);
    expect(sameStory("Nvidia reinstates Jensen Huang as CEO", "Arm chief executive Rene Haas stays after he was approached to replace Jensen Huang as boss of Nvidia")).toBe(false);
  });
});

describe("news feed (D-101)", () => {
  it("alerts once per story, ignores strangers and replies, drops deleted posts", async () => {
    let now = 1_800_000_000_000;
    const f = new NewsFeed(deps(() => now));
    const alerts: string[] = [];
    f.onAlert((i) => alerts.push(i.source));
    const off = f.subscribe(() => { /* */ });
    await settle();
    expect(f.live()).toBe(false);
    last!.onopen!();
    expect(f.live()).toBe(true);
    const huang = post(NBC, "1", "BREAKING: Nvidia reinstates Jensen Huang as CEO", "Nvidia reinstates Jensen Huang as CEO");
    f.onMessage(huang);
    f.onMessage(huang);
    f.onMessage(post(REUTERS, "2", "BREAKING: Nvidia board reinstates CEO Jensen Huang"));
    expect(alerts).toEqual(["NBC News"]);
    expect(f.items).toHaveLength(2);
    expect(f.items.find((i) => i.source === "NBC News")).toMatchObject({ url: "https://example.com/a", summary: expect.stringContaining("First lines.") });
    f.onMessage(JSON.stringify({ payload: { did: NBC, rkey: "1", operation: "delete", collection: "app.bsky.feed.post" } }));
    f.onMessage(post("did:plc:someoneelse", "3", "BREAKING: Bitcoin is banned"));
    f.onMessage(post(REUTERS, "4", "BREAKING: Bitcoin is banned", "", { reply: {} }));
    f.onMessage("not json");
    expect(f.items.map((i) => i.source)).toEqual(["Reuters"]);
    now += 61_000;
    expect(f.live()).toBe(false);
    off();
  });

  it("two newsrooms reporting the same event make it major; old posts never alert", async () => {
    const now = 1_800_000_000_000;
    const old = { feed: [{ post: { uri: "at://x/app.bsky.feed.post/9", indexedAt: new Date(now - 600_000).toISOString(), record: { text: "BREAKING: Bitcoin exchange hacked, millions stolen" } } }] };
    const f = new NewsFeed(deps(() => now, old));
    const alerts: string[] = [];
    f.onAlert((i) => alerts.push(i.reason));
    const off = f.subscribe(() => { /* */ });
    await settle();
    expect(f.items.length).toBe(SOURCES.length);
    f.onMessage(post(REUTERS, "1", "Tesla acquires robot maker Figure"));
    expect(alerts).toEqual([]);
    f.onMessage(post(NBC, "2", "Tesla acquires robot maker Figure for $10 billion"));
    expect(alerts).toEqual(["Reuters reported it too"]);
    off();
  });

  it("counts as current while the newsrooms answer, even when nobody posts (D-183)", async () => {
    const now = 1_800_000_000_000;
    forgetAll();
    const f = new NewsFeed(deps(() => now));
    const off = f.subscribe(() => { /* */ });
    await settle();
    // No message on the stream at all: the answered questions are what was heard.
    expect(readHealth(now, true).rows.find((r) => r.id === "news")).toMatchObject({ heard: true, stale: false });
    off();
  });

  it("never opens anything but web links", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("https://a.com/x")).toBe("https://a.com/x");
    expect(toItem(NBC, "5", { text: "Hello", embed: { external: { uri: "javascript:alert(1)", title: "T" } } }, 0)!.url).toMatch(/^https:\/\/bsky\.app\//);
  });
});

describe("sudden moves (D-101)", () => {
  const tick = (s: string, c: number) => JSON.stringify({ data: { e: "24hrMiniTicker", s, c: `${c}` } });

  it("fires once when the limit is crossed within 60 s, not for a slow move", () => {
    let now = 1_800_000_000_000;
    const w = new MoveWatch(deps(() => now));
    const moves: string[] = [];
    const off = w.onMove((m) => moves.push(`${m.coin} ${m.change.toFixed(3)}`));
    for (let i = 0; i <= 610; i++) { now += 1000; w.onMessage(tick("BTCUSDT", 100 + i * 0.01)); }
    expect(moves).toEqual([]);
    expect(w.change("BTC")).toBeGreaterThan(0.05);
    for (let i = 0; i < 10; i++) { now += 1000; w.onMessage(tick("NVDAUSDT", 136)); }
    now += 1000; w.onMessage(tick("NVDAUSDT", 138));
    expect(moves).toEqual([]);
    now += 1000; w.onMessage(tick("NVDAUSDT", 140));
    now += 1000; w.onMessage(tick("NVDAUSDT", 149));
    expect(moves).toEqual(["NVDA 0.029"]);
    off();
  });

  it("compares a quiet contract with its last price, but nothing across a lost connection", () => {
    let now = 1_800_000_000_000;
    const w = new MoveWatch(deps(() => now));
    const moves: string[] = [];
    const off = w.onMove((m) => moves.push(m.coin));
    w.onMessage(tick("TSLAUSDT", 100));
    for (let i = 0; i < 200; i++) { now += 1000; w.onMessage(tick("BTCUSDT", 100)); }
    w.onMessage(tick("TSLAUSDT", 104));
    expect(moves).toEqual(["TSLA"]);
    now += 120_000;
    w.onMessage(tick("BTCUSDT", 110));
    expect(moves).toEqual(["TSLA"]);
    expect(w.change("BTC")).toBeNull();
    off();
  });
});
