import { beforeEach, describe, expect, it } from "vitest";
import type { SymbolInfo } from "./api";
import { LESSON_BY_ID } from "./academy/lessons";
import { AllMarkets } from "./live/allMarkets";
import { parseCommand, suggestCommands, timeframe, type Command } from "./terminal/command";
import { FN, FN_GROUPS, FUNCTIONS } from "./terminal/functions";
import { cleanTerminal, defaultTerminal, goBack, loadSymbol, openView, pickSymbol, resetTerminalStore, runIn, saveView, setGroup, setPage, terminal } from "./terminal/store";

const sym = (symbol: string): SymbolInfo => ({ symbol, name: `${symbol} perpetual`, base_asset: symbol, tags: [], binance_symbol: `${symbol}USDT` }) as unknown as SymbolInfo;
const SYMBOLS = ["BTC", "ETH", "SOL", "W", "HP", "1000PEPE"].map(sym);
const read = (t: string): Command => { const p = parseCommand(t, SYMBOLS); if (!p.ok || !("command" in p)) throw new Error(JSON.stringify(p)); return p.command; };
const short = (t: string) => { const c = read(t); return [c.symbol, c.fn?.code ?? null, c.arg]; };

const bag = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => { bag.set(k, v); }, removeItem: (k: string) => { bag.delete(k); } };

describe("the list of functions (D-123)", () => {
  it("has no word twice, known groups and existing lessons", () => {
    const words = FUNCTIONS.flatMap((f) => [f.code, ...f.also]);
    expect(new Set(words).size).toBe(words.length);
    for (const f of FUNCTIONS) {
      expect(FN_GROUPS).toContain(f.group);
      expect(f.about.length).toBeGreaterThan(10);
      if (f.lesson) expect(LESSON_BY_ID.has(f.lesson), `${f.code}: ${f.lesson}`).toBe(true);
    }
  });
});

describe("the command line", () => {
  it("reads market and function in either order, in any case", () => {
    expect(short("BTC GP")).toEqual(["BTC", "GP", ""]);
    expect(short("gp eth 5m")).toEqual(["ETH", "GP", "5m"]);
    expect(short("btcusdt perp des <GO>")).toEqual(["BTC", "DES", ""]);
    expect(short("bitcoin")).toEqual(["BTC", null, ""]);
    expect(short("eth chart")).toEqual(["ETH", "GP", ""]);
    expect(short("N spot etf")).toEqual([null, "N", "spot etf"]);
    expect(short("BTC ALRT 50000")).toEqual(["BTC", "ALRT", "50000"]);
    expect(timeframe("5M", ["1m", "5m"])).toBe("5m");
    expect(timeframe("7M", ["1m", "5m"])).toBe(null);
  });
  it("takes a word that is both ticker and function as the function, unless a function follows", () => {
    expect(short("W")).toEqual([null, "W", ""]);
    expect(short("W GP")).toEqual(["W", "GP", ""]);
    expect(short("HP HP 1H")).toEqual(["HP", "HP", "1H"]);
  });
  it("opens help pages and menu numbers, and explains what it does not know", () => {
    expect(short("GP HELP")).toEqual([null, "HELP", "GP"]);
    expect(short("help gp")).toEqual([null, "HELP", "GP"]);
    expect(short("HELP")).toEqual([null, "HELP", ""]);
    expect(parseCommand("3", SYMBOLS)).toEqual({ ok: true, pick: 3 });
    for (const bad of ["xyzzy", "BTC xyzzy", "  "]) expect(parseCommand(bad, SYMBOLS).ok).toBe(false);
  });
  it("suggests only commands that run", () => {
    expect(suggestCommands("", SYMBOLS, ["BTC GP"])[0]!.run).toBe("BTC GP");
    expect(suggestCommands("fund", SYMBOLS, [])[0]!.code).toBe("FUND");
    expect(suggestCommands("eth", SYMBOLS, [])[0]!.code).toBe("ETH");
    expect(suggestCommands("eth d", SYMBOLS, [])[0]!.run).toBe("ETH DES");
    for (const q of ["b", "g", "w", "eth ", "btc h", "pep"]) {
      const list = suggestCommands(q, SYMBOLS, []);
      expect(list.length).toBeGreaterThan(0);
      for (const s of list) expect(parseCommand(s.run, SYMBOLS).ok).toBe(true);
    }
  });
});

describe("panels", () => {
  beforeEach(() => { bag.clear(); resetTerminalStore(); });
  it("panels of one colour share their market; others keep theirs", () => {
    setGroup(3, "none");
    loadSymbol(0, "ETH");
    expect(terminal().panels.map((p) => p.symbol)).toEqual(["ETH", "ETH", "ETH", "BTC"]);
    setGroup(3, "a");
    expect(terminal().panels[3]!.symbol).toBe("ETH");
  });
  it("counts a market with a function as one step back", () => {
    runIn(1, { symbol: "ETH", fn: FN("DES"), arg: "" });
    expect(terminal().panels[1]).toMatchObject({ symbol: "ETH", fn: "DES" });
    goBack(1);
    expect(terminal().panels[1]).toMatchObject({ symbol: "BTC", fn: "GP", arg: "5M" });
    goBack(1, true);
    goBack(1, true);
    expect(terminal().panels[1]).toMatchObject({ symbol: "ETH", fn: "DES" });
  });
  it("keeps the function for a market alone, or describes it where a list was", () => {
    runIn(1, { symbol: "SOL", fn: null, arg: "" });
    expect(terminal().panels[1]).toMatchObject({ symbol: "SOL", fn: "GP", arg: "5M" });
    runIn(0, { symbol: "SOL", fn: null, arg: "" });
    expect(terminal().panels[0]!.fn).toBe("DES");
  });
  it("a click in a list moves the linked panels, or opens the chart if there are none", () => {
    pickSymbol(0, "SOL");
    expect(terminal().panels[0]).toMatchObject({ fn: "W", symbol: "SOL" });
    expect(terminal().panels[1]).toMatchObject({ fn: "GP", symbol: "SOL" });
    setGroup(0, "none");
    pickSymbol(0, "ETH");
    expect(terminal().panels[0]).toMatchObject({ fn: "GP", symbol: "ETH" });
    expect(terminal().panels[1]!.symbol).toBe("SOL");
  });
  it("saves and reopens a view, and survives a reload", () => {
    saveView("Morning");
    setPage(0, { fn: "MOST", arg: "UP" });
    openView("Morning");
    expect(terminal().panels[0]!.fn).toBe("W");
    resetTerminalStore();
    expect(terminal().views[0]!.name).toBe("Morning");
  });
  it("repairs anything stored that is unknown", () => {
    expect(cleanTerminal(null)).toEqual(defaultTerminal());
    const s = cleanTerminal({ layout: "99", active: 7, panels: [{ fn: "NOPE" }, { fn: "BTST", symbol: "BTC" }, { fn: "DES", symbol: "<b>" }, { fn: "hp", symbol: "ETH", group: "z" }],
      watch: ["BTC", "BTC", 3], views: [null, { name: 4 }] });
    expect(s.active).toBe(0);
    expect(s.panels.map((p) => p.fn)).toEqual(["W", "GP", "DES", "HP"]);
    expect(s.panels[3]).toMatchObject({ symbol: "ETH", group: "none" });
    expect(s.watch).toEqual(["BTC"]);
    expect(s.views).toEqual([]);
  });
});

describe("all markets, live", () => {
  it("joins the price and the funding feed and says when they stop", () => {
    let now = 100_000;
    const m = new AllMarkets({ WebSocket: class {} as unknown as typeof WebSocket, fetch: (() => {}) as unknown as typeof fetch, now: () => now });
    expect(m.silent()).toBe(true);
    const ticker = (c: string, P: string, n: number) => ({ e: "24hrTicker", s: "BTCUSDT", c, P, h: "110", l: "90", q: "5000000", n, E: n });
    m.onMessage(JSON.stringify({ data: [ticker("100", "-2.5", 12), { e: "24hrTicker", s: "BAD", c: "0", P: "1" }] }));
    m.onMessage(JSON.stringify({ data: [{ e: "markPriceUpdate", s: "BTCUSDT", p: "100.1", i: "100.2", r: "0.0001", T: 99 }, { e: "markPriceUpdate", s: "NEW", p: "1" }] }));
    expect([...m.rows.keys()]).toEqual(["BTCUSDT"]);
    expect(m.rows.get("BTCUSDT")).toEqual({ price: 100, change: -0.025, high: 110, low: 90, volume: 5e6, trades: 12, mark: 100.1, index: 100.2, funding: 0.0001, nextFunding: 99, time: 12 });
    m.onMessage(JSON.stringify({ data: [ticker("101", "-1.5", 13)] }));
    expect(m.rows.get("BTCUSDT")).toMatchObject({ price: 101, funding: 0.0001 });
    expect(m.silent()).toBe(false);
    now += 20_000;
    expect(m.silent()).toBe(true);
  });
});
