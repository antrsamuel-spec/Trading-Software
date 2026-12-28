import { beforeEach, describe, expect, it, vi } from "vitest";
import { DailyStore } from "./live/dailyStore";
import type { MarketRow } from "./live/allMarkets";
import { AUTHOR_URL, NewsFeed, SOURCES } from "./news/feed";
import { cleanSearches, emptyQuery, matchesNews, parseNews, resetSearches, searchFor, searches, toggleSearch } from "./news/search";
import type { NewsItem } from "./news/classify";
import type { Candle } from "./terminal/compare";
import { BACKUP_KEYS, readBackup, writeBackup } from "./terminal/backup";
import { cellValue, fileName, toCsv, toTabs } from "./terminal/export";
import { addNote, cleanNotes, deleteNote, editNote, findNotes, notes, resetNotes } from "./terminal/notes";
import { dailyOf, EXAMPLES, FIELD, fits, parseScreen, writeScreen } from "./terminal/screen";
import { cleanTerminal, deleteScreen, resetTerminalStore, saveScreen, terminal } from "./terminal/store";

const bag = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } };
const DAY = 86_400, T0 = 1_700_006_400;   // midnight UTC
const days = (close: readonly number[], volume = 100): Candle[] => close.map((c, k) => ({ time: T0 + k * DAY, open: k ? close[k - 1]! : c, high: c * 1.01, low: c * 0.99, close: c, volume }));
const row = (p: Partial<MarketRow>): MarketRow => ({ price: 100, change: 0, high: 110, low: 90, volume: 1e6, trades: 1, mark: 100, index: 100, funding: 0.0001, nextFunding: 1, time: 1, ...p });
const get = (id: string, r: MarketRow, d: ReturnType<typeof dailyOf> = null) => FIELD(id)!.get(r, d);

describe("the screener (D-128)", () => {
  it("reads conditions however they are typed, and names what it does not know", () => {
    const { screen, wrong } = parseScreen("chg7d > 10 and VOLUME>=50m rsi<30 fund<-0.01 sector=ai sort=-rsi banana chg7d>");
    expect(screen.conditions).toEqual([{ field: "CHG7D", op: ">", value: 10 }, { field: "VOL", op: ">", value: 50e6 }, { field: "RSI", op: "<", value: 30 }, { field: "FUND", op: "<", value: -0.01 }]);
    expect([screen.sector, screen.sort]).toEqual(["AI", { by: "RSI", down: true }]);
    expect(wrong).toEqual(["BANANA", "CHG7D>"]);
    expect(writeScreen(screen)).toBe("CHG7D>10 VOL>50M RSI<30 FUND<-0.01 SECTOR=AI SORT=-RSI");
    // A bare sector or class, as MOST, MAP and PERF accept it (D-145).
    expect(parseScreen("chips vol>1m").screen.sector).toBe("CHIPS"); expect(parseScreen("STOCKS").wrong).toEqual([]);
    for (const t of [writeScreen(screen), ...EXAMPLES.map((e) => e.arg), "VOL>1234567"]) { const p = parseScreen(t); expect(p.wrong).toEqual([]); expect(writeScreen(p.screen)).toBe(t); }
  });
  it("includes the value itself and never takes an unknown number for a small one", () => {
    expect(fits({ field: "RSI", op: "<", value: 30 }, 30)).toBe(true);
    expect(fits({ field: "RSI", op: "<", value: 30 }, null)).toBe(false);
  });
  it("measures from finished days, with the price of now", () => {
    const close = Array.from({ length: 366 }, (_, k) => 100 + k), d = dailyOf(days(close), days(close))!;
    // Seven days before the running day: that day opened at the close of the day before it.
    expect(get("CHG7D", row({ price: 500 }), d)).toBeCloseTo((500 / close[365 - 8]! - 1) * 100, 9);
    expect(d.avg50).toBeCloseTo(close.slice(315, 365).reduce((a, b) => a + b) / 50, 9);
    expect(d.avg200).toBeCloseTo(close.slice(165, 365).reduce((a, b) => a + b) / 200, 9);
    expect(d.rsi).toBe(100);
    expect(d.corr).toBeCloseTo(1, 9);
    expect(get("RELVOL", row({ volume: 250 }), d)).toBe(2.5);
    // A new high of today counts although the candle was loaded earlier.
    expect(get("HIGH", row({ price: 900, high: 1000 }), d)).toBeCloseTo(-10, 9);
    expect(get("HIGH", row({ price: 465 * 1.01, high: 465 }), d)).toBeCloseTo(0, 9);
  });
  it("the running day changes neither RSI nor averages nor volatility", () => {
    const wave = Array.from({ length: 200 }, (_, k) => 100 + 10 * Math.sin(k)), a = dailyOf(days([...wave, 100]), days([...wave, 100]))!, b = dailyOf(days([...wave, 900]), days([...wave, 3]))!;
    for (const k of ["rsi", "avg50", "vol", "usual", "corr", "beta"] as const) expect(b[k], k).toBe(a[k]);
    expect(a.avg200).toBeCloseTo(wave.reduce((x, y) => x + y) / 200, 9);
  });
  it("leaves out what a young market cannot have", () => {
    const d = dailyOf(days(Array.from({ length: 20 }, (_, k) => 100 + k)), days(Array.from({ length: 366 }, (_, k) => 100 + (k % 3))))!;
    expect([d.rsi, d.vol, d.avg50, d.usual, d.corr, d.open[30]]).toEqual([null, null, null, null, null, null]);
    expect(get("CHG7D", row({}), d)).not.toBe(null);
    expect(get("CHG30D", row({}), d)).toBe(null);
  });
  it("keeps screens, replaces one of the same name and survives a reload", () => {
    bag.clear(); resetTerminalStore();
    saveScreen("Calm", "VOLA<40"); saveScreen("Calm", "VOLA<30"); saveScreen(" ", "RSI<30");
    resetTerminalStore();
    expect(terminal().screens).toEqual([{ name: "Calm", arg: "VOLA<30" }]);
    deleteScreen("Calm");
    expect(terminal().screens).toEqual([]);
    expect(cleanTerminal({ screens: [null, { name: 3, arg: "x" }, { name: "a" }] }).screens).toEqual([]);
  });
});

describe("loading many markets", () => {
  const settle = async () => { for (let k = 0; k < 8; k++) await Promise.resolve(); };
  it("asks for each once, a few at a time and at a pace, and stops when nobody needs them", async () => {
    vi.useFakeTimers({ now: T0 * 1000 });
    const asked: string[] = [], open: (() => void)[] = [];
    const s = new DailyStore({ load: (b) => { asked.push(b); return new Promise((ok) => { open.push(() => ok(days([1, 2]))); }); }, now: () => Date.now(), wait: (fn, ms) => setTimeout(fn, ms) });
    s.want("a", ["A", "B", "C", "D", "E", "F"]); s.want("b", ["B"]);
    expect(asked).toEqual(["A"]);
    await vi.advanceTimersByTimeAsync(2000);
    expect(asked).toEqual(["A", "B", "C", "D"]);
    open[0]!(); await settle(); await vi.advanceTimersByTimeAsync(200);
    expect(asked).toEqual(["A", "B", "C", "D", "E"]);
    s.want("a", []); for (const f of open) f(); await settle(); await vi.advanceTimersByTimeAsync(2000);
    expect(asked).toHaveLength(5);
    expect(s.get("A")).toHaveLength(2);
    vi.setSystemTime((T0 + DAY) * 1000);
    expect(s.get("A")).toBe(null);   // another day: the finished days are others
    vi.useRealTimers();
  });
  it("rests for a minute when the exchange asks for a pause, then tries the same market again", async () => {
    vi.useFakeTimers({ now: T0 * 1000 });
    let n = 0;
    const s = new DailyStore({ load: async () => { if (++n === 1) throw new Error("Binance asks for a pause (too many requests)."); return days([1, 2]); }, now: () => Date.now(), wait: (fn, ms) => setTimeout(fn, ms) });
    s.want("a", ["A"]); await settle();
    await vi.advanceTimersByTimeAsync(59_000);
    expect(n).toBe(1);
    await vi.advanceTimersByTimeAsync(2_000);
    expect([n, s.get("A")?.length, s.failed.size]).toEqual([2, 2, 0]);
    vi.useRealTimers();
  });
});

const item = (title: string, source = "Reuters", summary = ""): NewsItem => ({ id: title, source, time: 1, title, summary, url: "https://x.y", level: 1, event: false, affects: [], reason: "" });
const found = (q: string, n: NewsItem) => matchesNews(parseNews(q), n);
describe("searching the news (D-128)", () => {
  const cut = item("Fed announces rate cut", "Reuters", "Banks welcome it"), japan = item("Bank of Japan: no rate cut", "Wall Street Journal");
  it("combines words, phrases, OR, exclusions and newsrooms", () => {
    expect([found("rate bank", cut), found("rate bank", japan)]).toEqual([true, true]);
    expect([found('"rate cut" -japan', cut), found('"rate cut" -japan', japan)]).toEqual([true, false]);
    expect([found("ETF OR japan", cut), found("etf or japan", japan)]).toEqual([false, true]);
    expect([found("rate from:wsj", cut), found("rate from:WSJ", japan)]).toEqual([false, true]);
    expect([found('"bank"', cut), found('"bank"', japan)]).toEqual([false, true]);   // "Banks" is another word
    expect(found("reuters", cut)).toBe(true);
    expect([found("from:official", cut), found("from:official", item("Rates unchanged", "European Central Bank")), found("rates from:ecb", item("Rates unchanged", "European Central Bank"))]).toEqual([false, true, true]);
    expect([emptyQuery(parseNews("  OR ")), emptyQuery(parseNews('"'))]).toEqual([true, true]);
    expect(found("“rate cut”", cut)).toBe(true);
  });
  it("keeps searches once and finds the one a headline belongs to", () => {
    bag.clear(); resetSearches();
    toggleSearch("etf"); toggleSearch(' "rate cut" -japan ');
    resetSearches();
    expect(searches()).toEqual(['"rate cut" -japan', "etf"]);
    expect([searchFor(cut), searchFor(japan)]).toEqual(['"rate cut" -japan', null]);
    toggleSearch("etf");
    expect(searches()).toHaveLength(1);
    expect(cleanSearches(["a", "a", 3, "", "x".repeat(99)])).toEqual(["a"]);
  });
  it("looks further back page by page, without alerts for old headlines, and tells about every new one", async () => {
    const now = Date.parse("2026-12-16T12:00:00Z"), did = SOURCES[0]!.did, asked: string[] = [];
    const post = (rkey: string, title: string, at: string, reason?: unknown) => ({ ...(reason ? { reason } : {}), post: { uri: `at://${did}/app.bsky.feed.post/${rkey}`, indexedAt: at, record: { text: title } } });
    const f = new NewsFeed({ WebSocket: class {} as never, now: () => now, fetch: (async (u: string) => {
      asked.push(u);
      const mine = u.includes(did), page2 = u.includes("cursor=");
      return { ok: true, json: async () => (!mine ? { feed: [] } : page2 ? { feed: [post("c", "An even older one", "2026-12-14T08:00:00Z")] }
        : { cursor: "next page", feed: [post("a", "BREAKING: Bitcoin crashes", "2026-12-15T08:00:00Z"), post("b", "Passed on", "2026-12-15T07:00:00Z", {})] }) };
    }) as never });
    const alerts: string[] = [], fresh: string[] = [];
    f.onAlert((n) => alerts.push(n.title)); f.onFresh((n) => fresh.push(n.title));
    await f.digOlder();
    expect(asked).toContain(AUTHOR_URL(did, 100));
    expect(f.dugOut).toBe(false);
    await f.digOlder();
    expect(asked).toHaveLength(SOURCES.length + 1);   // newsrooms without more pages are not asked again
    expect(f.items.map((n) => n.title)).toEqual(["BREAKING: Bitcoin crashes", "An even older one"]);
    expect([f.dugOut, alerts, fresh]).toEqual([true, [], []]);
    f.onMessage(JSON.stringify({ payload: { did, operation: "create", collection: "app.bsky.feed.post", rkey: "z", record: { text: "Cat wins prize" } } }));
    expect([alerts, fresh]).toEqual([[], ["Cat wins prize"]]);
  });
});

describe("notes (D-128)", () => {
  beforeEach(() => { bag.clear(); resetNotes(); });
  it("keeps, changes, finds and deletes notes", () => {
    expect(addNote("BTC", "  ", 1)).not.toBe(null);
    expect(addNote("BTC", "Funding is high", 43_000, 1000)).toBe(null);
    expect(addNote(null, "Sleep more", null, 2000)).toBe(null);
    resetNotes();
    expect(notes().map((n) => [n.symbol, n.text, n.price])).toEqual([[null, "Sleep more", null], ["BTC", "Funding is high", 43_000]]);
    expect(findNotes(notes(), "btc HIGH")).toHaveLength(1);
    const id = notes()[1]!.id;
    expect(editNote(id, "Funding fell", 3000)).toBe(null);
    expect(notes()[1]).toMatchObject({ text: "Funding fell", created: 1000, edited: 3000, price: 43_000 });
    deleteNote(id);
    expect(notes()).toHaveLength(1);
  });
  it("says so when there is no room, and loses nothing", () => {
    addNote("BTC", "first", 1);
    const store = globalThis.localStorage as unknown as { setItem: (k: string, v: string) => void }, before = store.setItem;
    store.setItem = () => { throw new Error("full"); };
    expect(addNote("BTC", "second", 1)).toMatch(/no room/);
    store.setItem = before;
    expect(notes().map((n) => n.text)).toEqual(["first"]);
  });
  it("repairs what is stored", () => {
    expect(cleanNotes([{ id: "a", text: "x", created: 5, symbol: "<b>", price: -1 }, { id: "a", text: "y", created: 6 }, { id: "b", text: "", created: 1 }, null, 7])).toEqual([{ id: "a", text: "x", created: 5, edited: null, symbol: null, price: null }]);
    expect(cleanNotes("no")).toEqual([]);
  });
});

describe("saving to files (D-128)", () => {
  it("turns what is on screen into numbers a spreadsheet reads", () => {
    expect(["42,793.10", "+2.60%", "−0.8 %", "1.2B", "…", "–", "in 1 day", "Volume ▾", "BTC"].map(cellValue)).toEqual(["42793.10", "2.60%", "-0.8%", "1.2B", "", "", "in 1 day", "Volume", "BTC"]);
    // Commas that do not group thousands are not thrown away.
    expect(cellValue("1,2,3")).toBe("1,2,3");
  });
  it("quotes, and never hands a formula to the spreadsheet", () => {
    const t = [{ head: ["a", "b"], rows: [['say "hi", now', "-5"], ["=1+1", "@cmd"], ["-2x50000C", "-0.8%"]] }];
    expect(toCsv(t, ["BTC", "source, licence"])).toBe('a,b\r\n"say ""hi"", now",-5\r\n\'=1+1,\'@cmd\r\n\'-2x50000C,-0.8%\r\n\r\n# BTC\r\n"# source, licence"\r\n');
    // Tiny numbers stay numbers, texts that look like one do not run as a formula.
    expect(toCsv([{ head: ["v"], rows: [["-3.2e-58"], ["6.02963199e-61"], ["-1e5+A1"], ["-2+3"]] }], [])).toBe("v\r\n-3.2e-58\r\n6.02963199e-61\r\n'-1e5+A1\r\n'-2+3\r\n\r\n");
    expect(toTabs(t)).toBe("a\tb\nsay \"hi\", now\t-5\n'=1+1\t'@cmd\n'-2x50000C\t-0.8%");
  });
  it("names files so that every system accepts them", () => {
    expect(fileName(["BTC", "EQS", "VOL>10M RSI<30", ""], new Date("2026-12-16T18:30:00Z"), "csv")).toBe("OBRIUM_BTC_EQS_VOL-10M-RSI-30_2026-12-16_1830.csv");
  });
  it("reads its own backup and refuses or cleans anything else", () => {
    const b = { saved: "2026-12-16T18:30:00.000Z", settings: { "notes.v1": "[]", "academy.guideSide": "left" }, strategies: [{ slug: "my-one", name: "My one", content: { name: "My one" } }], portfolios: [] };
    expect(readBackup(writeBackup(b))).toEqual(b);
    // Files saved before the rename to OBRIUM still load; new ones carry the new mark.
    expect(JSON.parse(writeBackup(b)).kind).toBe("obrium-backup");
    expect(readBackup(writeBackup(b).replace("obrium-backup", "trading-research-backup"))).toEqual(b);
    expect(() => readBackup("hello")).toThrow(/not a backup/);
    expect(() => readBackup("{}")).toThrow(/not a backup/);
    expect(() => readBackup(JSON.stringify({ kind: "trading-research-backup", version: 2 }))).toThrow(/newer/);
    const odd = readBackup(JSON.stringify({ kind: "trading-research-backup", version: 1, settings: { "legal.ack": "1", evil: "1", "notes.v1": "{broken", "risk.v1": 5 }, strategies: [{ slug: "../x", content: {} }, { slug: "ok" }] }));
    expect([odd.settings, odd.strategies, odd.saved]).toEqual([{}, [], ""]);
    expect(BACKUP_KEYS).not.toContain("legal.ack");
    // F-093: the sign-in must never be in the file, nor be taken from an older file that still holds it.
    expect(BACKUP_KEYS).not.toContain("account.v1");
    expect(readBackup(JSON.stringify({ kind: "trading-research-backup", version: 1, settings: { "account.v1": "{}" } })).settings).toEqual({});
  });
});
