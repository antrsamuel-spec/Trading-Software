import { beforeEach, describe, expect, it } from "vitest";
import type { SymbolInfo } from "./api";
import { pricePrecision } from "./format";
import { nextTry } from "./nextTry";
import { priceText } from "./terminal/parts";
import { LESSON_BY_ID } from "./academy/lessons";
import { AllMarkets } from "./live/allMarkets";
import { parseCommand, suggestCommands, timeframe, type Command } from "./terminal/command";
import { align, beta, compareAll, compareArgs, correlation, correlations, drawdown, performance, volatility, yearRange, type Candle } from "./terminal/compare";
import { coinOf, pickCoin, supplyOf } from "./live/coinFacts";
import { FN, FN_GROUPS, FUNCTIONS } from "./terminal/functions";
import { alarmLevel } from "./live/alarms";
import { foldStories } from "./news/classify";
import { bySector, sectorOf, summary, type Market } from "./terminal/sectors";
import { treemap } from "./terminal/treemap";
import { addList, cleanTerminal, closePanel, defaultTerminal, deleteList, goBack, listNamed, loadSymbol, openBefore, openWindow, openDesk, openView, pickSymbol, resetTerminalStore, runIn, saveView, setGroup, setLayout, setPage, terminal, toggleWatch } from "./terminal/store";
import { fills } from "./chart/tiles";
import { DESKS } from "./terminal/desks";
import { presetById } from "./chart/layouts";

const sym = (symbol: string): SymbolInfo => ({ symbol, name: `${symbol} perpetual`, base_asset: symbol, tags: [], binance_symbol: `${symbol}USDT` }) as unknown as SymbolInfo;
const SYMBOLS = ["BTC", "ETH", "SOL", "W", "HP", "1000PEPE", "ALL"].map(sym);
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

describe("very small prices (F-085)", () => {
  it("shows every decimal a market has, also below a millionth", () => {
    expect([0.1, 5, 0.25, 0.000001, 0.0000001, 0.00000025].map(pricePrecision)).toEqual([1, 0, 2, 6, 7, 8]);
    expect(priceText(0.0034567, { ...sym("1000PEPE"), tick_size: 0.0000001 })).toBe("0.0034567");
    expect(alarmLevel("-10%", 0.0034567, 0.0000001)).toBe(0.003111);
  });
});

describe("asking a source again after it failed", () => {
  const waits = (every: number) => { const out: number[] = []; for (let n = 1; n < 50; n++) { const w = nextTry(n, every); if (w === null) break; out.push(w / 60_000); } return out; };
  it("tries after a minute, then ever more rarely, and leaves the rest to the usual next time", () => {
    expect(waits(3_600_000)).toEqual([1, 3, 9, 27]);
    expect(waits(900_000)).toEqual([1, 3, 9]);
    expect(waits(60_000)).toEqual([]);
  });
  it("does not go on for ever where nothing is asked regularly", () => { expect(waits(0)).toEqual([1, 3, 9, 27]); });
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
    expect(short("BTC GIP")).toEqual(["BTC", "GP", "1M"]);
    expect(short("W BTC")).toEqual([null, "W", "BTC"]);
    expect(short("MOST UP AI")).toEqual([null, "MOST", "UP AI"]);
    expect(short("BTC COMP ETH SOL 90D")).toEqual(["BTC", "COMP", "ETH SOL 90D"]);
    expect(short("CORR BTC 1Y")).toEqual([null, "CORR", "BTC 1Y"]);
    expect(short("EQS RSI<30 VOL>10M")).toEqual([null, "EQS", "RSI<30 VOL>10M"]);
    expect(short("N bitcoin OR crypto -perp")).toEqual([null, "N", "bitcoin OR crypto -perp"]);
    expect(short("btc crypto N go live <GO>")).toEqual(["BTC", "N", "go live"]);
    expect(short("GP crypto btc go")).toEqual(["BTC", "GP", ""]);
    expect(short("btc note")).toEqual(["BTC", "NOTE", ""]);
    expect(short("NOTE ALL fees")).toEqual([null, "NOTE", "ALL fees"]);
    expect(short("ALL NOTE")).toEqual(["ALL", "NOTE", ""]);
    expect(short("JAPAN COUN")).toEqual([null, "COUN", "JAPAN"]);
    expect(short("coun jp 25y")).toEqual([null, "COUN", "jp 25y"]);
    expect(short("EUR FX JPY 5Y")).toEqual([null, "FX", "EUR JPY 5Y"]);
    expect(short("EUR JPY FX")).toEqual([null, "FX", "EUR JPY"]);
    expect(short("GC BOTH")).toEqual([null, "GC", "BOTH"]);
    expect(short("ECO RESULTS")).toEqual([null, "ECO", "RESULTS"]);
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
  // A new installation is empty (D-177): these start from the four panels.
  beforeEach(() => { bag.clear(); resetTerminalStore(); setLayout("4"); });
  it("panels of one colour share their market; others keep theirs", () => {
    setGroup(3, "none");
    loadSymbol(0, "ETH");
    expect(terminal().panels.slice(0, 4).map((p) => p.symbol)).toEqual(["ETH", "ETH", "ETH", "BTC"]);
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
  it("windows can be opened and closed; a window keeps its number (D-130)", () => {
    openWindow("HELP");
    expect(terminal()).toMatchObject({ active: 4, layout: "4" });   // it floats: the four docked ones are as they were
    closePanel(2);
    expect(terminal().tiles.map((t) => t.cell).sort()).toEqual([0, 1, 3]);
    expect(fills(terminal().tiles)).toBe(true);
    saveView("five"); setLayout("1"); openView("five");
    expect([terminal().tiles.length, terminal().floats.length]).toEqual([3, 1]);
    openWindow("HELP");
    expect(terminal().active).toBe(2);   // the free number is used again
    for (let i = 0; i < 20; i++) openWindow("HELP");
    expect(terminal().tiles.length + terminal().floats.length).toBe(12);
    for (let i = 0; i < 12; i++) closePanel(i);
    expect(terminal().tiles).toEqual([]);   // closing the last one leaves the empty screen (D-177)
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
  it("opens a ready-made desk for the market of the active panel, and goes back", () => {
    pickSymbol(0, "DOGE");
    const was = terminal().panels.map((p) => p.fn);
    openDesk("world");
    expect(terminal().tiles).toHaveLength(3);
    expect(terminal().panels.slice(0, 3).map((p) => [p.fn, p.symbol])).toEqual([["GLOB", "DOGE"], ["SHIP", "DOGE"], ["ENRG", "DOGE"]]);
    openBefore();
    expect(terminal().panels.map((p) => p.fn)).toEqual(was);
    openDesk("options");
    expect(terminal().panels.slice(0, 4).every((p) => p.symbol === "BTC" && p.group === "a")).toBe(true);   // DOGE has no options
    // From desk to desk, also after a reload, the way back leads to the arrangement of one's own.
    openDesk("economy"); setPage(0, { arg: "REAL" }); openDesk("chart"); resetTerminalStore(); openBefore();
    expect(terminal().panels.map((p) => p.fn)).toEqual(was);
    openBefore();
    expect(terminal().panels[1]!.fn).toBe("MDM");
    // A desk that was changed counts as one's own.
    setPage(1, { fn: "HP" }); openDesk("world"); openBefore();
    expect(terminal().panels[1]!.fn).toBe("HP");
    for (const d of DESKS) for (const [fn] of d.pages) expect(FUNCTIONS.some((f) => f.code === fn && !f.tab), `${d.name}: ${fn}`).toBe(true);
    for (const d of DESKS) expect(d.pages.length).toBe(presetById(d.layout).cells);
  });
  it("repairs anything stored that is unknown", () => {
    expect(cleanTerminal(null)).toEqual(defaultTerminal());
    const s = cleanTerminal({ layout: "99", active: 7, panels: [{ fn: "NOPE" }, { fn: "ACAD", symbol: "BTC" }, { fn: "DES", symbol: "<b>" }, { fn: "hp", symbol: "ETH", group: "z" }],
      watch: ["BTC", "BTC", 3], views: [null, { name: 4 }] });
    expect(s.active).toBe(0);
    expect(s.panels.slice(0, 4).map((p) => p.fn)).toEqual(["W", "GP", "DES", "HP"]);
    expect(s.panels[3]).toMatchObject({ symbol: "ETH", group: "none" });
    // The single list from before D-124 is kept.
    expect(s.lists).toEqual([{ name: "My list", coins: ["BTC"] }]);
    expect(s.views).toEqual([]);
  });
});

describe("watchlists (D-124)", () => {
  beforeEach(() => { bag.clear(); resetTerminalStore(); });
  it("keeps several lists apart, without doubles", () => {
    expect(addList(" Majors ", ["BTC"])).toBe("Majors");
    expect(addList("MAJORS")).toBe("Majors");
    expect(addList("  ")).toBe(null);
    toggleWatch("majors", "ETH");
    toggleWatch("Majors", "BTC");
    expect(listNamed("majors").coins).toEqual(["ETH"]);
    expect(listNamed("unknown").name).toBe("My list");
    resetTerminalStore();
    expect(terminal().lists.map((l) => l.name)).toEqual(["My list", "Majors"]);
    deleteList("My list"); deleteList("Majors");
    expect(terminal().lists).toHaveLength(1);
  });
});

describe("the market monitor (D-124)", () => {
  const market = (symbol: string, tags: string[], change: number, volume: number): Market => ({ s: { ...sym(symbol), tags }, r: { price: 1, change, high: 1, low: 1, volume, trades: 1, mark: null, index: null, funding: null, nextFunding: null, time: 1 } });
  it("counts every coin in exactly one sector", () => {
    const list = [market("BTC", ["PoW"], 0.01, 900), market("DOGE", ["Meme", "PoW"], 0.1, 100), market("ETH", ["Layer-1", "DeFi"], -0.02, 500), market("X", ["Alpha"], 0, 10)];
    expect(list.map((m) => sectorOf(m.s))).toEqual(["POW", "MEME", "DEFI", "REST"]);
    const rows = bySector(list);
    expect(rows.reduce((a, r) => a + r.count, 0)).toBe(list.length);
    expect(rows.reduce((a, r) => a + r.volume, 0)).toBe(1510);
  });
  it("weights the change by volume and finds the middle coin", () => {
    const s = summary("A", "A", [market("A", [], 0.1, 900), market("B", [], -0.02, 50), market("C", [], -0.04, 50)])!;
    expect(s.weighted).toBeCloseTo(0.087);
    expect(s.median).toBe(-0.02);
    expect([s.up, s.best.s.symbol, s.worst.s.symbol]).toEqual([1, "A", "C"]);
    expect(summary("A", "A", [])).toBe(null);
  });
  it("draws tiles whose areas match the values, inside the frame and without overlap", () => {
    const values = [500, 300, 120, 60, 10, 0, 7, 3], boxes = treemap(values, { x: 10, y: 20, w: 400, h: 250 });
    boxes.forEach((b, i) => {
      expect(b.w * b.h).toBeCloseTo(values[i]! * 100, 5);
      expect(b.x).toBeGreaterThanOrEqual(10 - 1e-6); expect(b.x + b.w).toBeLessThanOrEqual(410 + 1e-6);
      expect(b.y).toBeGreaterThanOrEqual(20 - 1e-6); expect(b.y + b.h).toBeLessThanOrEqual(270 + 1e-6);
      for (const o of boxes.slice(i + 1)) expect(Math.max(0, Math.min(b.x + b.w, o.x + o.w) - Math.max(b.x, o.x)) * Math.max(0, Math.min(b.y + b.h, o.y + o.h) - Math.max(b.y, o.y))).toBeLessThan(1e-6);
    });
    expect(treemap([], { x: 0, y: 0, w: 10, h: 10 })).toEqual([]);
  });
  it("reads alarm levels as prices or as distances", () => {
    expect(alarmLevel("50,000", 45000, 0.1)).toBe(50000);
    expect(alarmLevel("+5%", 45000, 0.1)).toBe(47250);
    expect(alarmLevel("-3 %", 0.04483, 0.00001)).toBe(0.04349);
    expect(alarmLevel("5%", null, 0.1)).toBeNaN();
    expect(alarmLevel("", 1, 0.1)).toBeNaN();
  });
  it("lists a story once and names the other newsrooms", () => {
    const n = (id: string, source: string, title: string, level: 0 | 1 | 2 = 1) => ({ id, source, title, level, time: 1000, summary: "", url: "", event: true, affects: [], reason: "" });
    const out = foldStories([n("1", "CNBC", "Federal Reserve cuts interest rates by a quarter point"), n("2", "Reuters", "Fed: Federal Reserve cuts rates a quarter point", 2), n("3", "CNBC", "Oil prices jump after OPEC meeting in Vienna")]);
    expect(out.map((x) => [x.item.id, x.also])).toEqual([["2", ["CNBC"]], ["3", []]]);
  });
});

describe("comparing coins (D-125)", () => {
  const DAY = 86_400;
  const row = (close: number[], from = 0, step = DAY): Candle[] => close.map((c, i) => ({ time: (from + i) * step, open: i ? close[i - 1]! : c, high: c * 1.1, low: c * 0.9, close: c }));
  // Changes of a repeatable zigzag; b moves twice as far as a in logarithms, c the opposite way.
  const zig = Array.from({ length: 40 }, (_, i) => Math.sin(i * 1.7) * 0.02), walk = (k: number) => { let p = 100; return zig.map((z) => (p *= Math.exp(z * k))); };
  it("measures correlation, beta, volatility and the deepest fall", () => {
    const a = row(walk(1)), b = row(walk(2)), c = row(walk(-1)), out = compareAll([a, b, c], DAY)!;
    expect(out.rows[0]).toMatchObject({ correlation: null, beta: null });
    expect(out.rows[1]!.correlation).toBeCloseTo(1); expect(out.rows[1]!.beta).toBeCloseTo(2);
    expect(out.rows[2]!.correlation).toBeCloseTo(-1); expect(out.rows[2]!.beta).toBeCloseTo(-1);
    expect(out.rows[1]!.volatility! / out.rows[0]!.volatility!).toBeCloseTo(2);
    expect(drawdown([100, 120, 60, 130])).toBeCloseTo(-0.5);
    expect(volatility([0.01, -0.01, 0.01, -0.01, 0.01, -0.01, 0.01, -0.01, 0.01, -0.01], DAY)).toBeCloseTo(0.01 * Math.sqrt(10 / 9) * Math.sqrt(365));
    expect(correlation([1, 2, 3], [1, 2, 3])).toBe(null);
    expect(correlation(Array(12).fill(0), Array(12).fill(1))).toBe(null);
    expect(beta([1], [1, 2])).toBe(null);
  });
  it("starts all at the same moment and ends at the live price, not in the future", () => {
    const old = row(walk(1)), young = row(walk(1).slice(0, 15), 25);
    expect(align([old, young]).map((s) => s.length)).toEqual([15, 15]);
    const out = compareAll([old, young], DAY, [null, 200])!;
    expect(out.start).toBe(25 * DAY);
    for (const r of out.rows) { expect(r.line[0]!.value).toBe(0); expect(r.line[r.line.length - 1]!.time).toBe(39 * DAY); }
    expect(out.rows[1]!.change).toBeCloseTo(200 / young[0]!.open - 1);
    expect(out.rows[1]!.line[14]!.value).toBeCloseTo(out.rows[1]!.change * 100);
    expect(compareAll([old, row([1, 2], 500)], DAY)).toBe(null);
  });
  it("leaves the forming candle out of correlation", () => {
    const a = row(walk(1)), b = row(walk(2)), shock = [...b.slice(0, -1), { ...b[39]!, close: 1 }];
    expect(correlations([a, shock])[0]![1]).toBeCloseTo(1);
    expect(compareAll([a, shock], DAY)!.rows[1]!.correlation).toBeCloseTo(1);
  });
  it("compares the price now with midnight N days ago, and leaves out what did not exist", () => {
    const d = row(Array.from({ length: 31 }, (_, i) => 100 + i));
    expect(performance(d, 260, [7, 30, 90])).toEqual([{ days: 7, since: 23 * DAY, change: 260 / 122 - 1 }, { days: 30, since: 0, change: 1.6 }]);
    expect(yearRange(d)).toMatchObject({ days: 31, low: 90 });
    expect(yearRange([])).toBe(null);
  });
  it("reads coins and period in any order, without the coin itself and without doubles", () => {
    const read = (arg: string, self = "BTC") => { const c = compareArgs(arg, SYMBOLS, self); return [c.others.map((o) => o.symbol).join(), c.span.id]; };
    expect(read("1y eth, BTC sol ETH")).toEqual(["ETH,SOL", "1Y"]);
    expect(read("")).toEqual(["ETH,SOL", "30D"]);
    expect(read("nonsense 7D", "SOL")).toEqual(["BTC", "7D"]);
  });
});

describe("supply of a coin (D-125)", () => {
  const wire = (id: string, price: string, supply: string | null) => ({ id, name: id, price_usd: price, circulating_supply: supply, total_supply: supply, max_supply: null });
  it("knows contracts on 1000 coins", () => {
    expect(coinOf("1000PEPE")).toEqual({ ticker: "PEPE", per: 1000 });
    expect(coinOf("1MBABYDOGE")).toEqual({ ticker: "BABYDOGE", per: 1e6 });
    expect(coinOf("1INCH")).toEqual({ ticker: "1INCH", per: 1 });
    expect(coinOf("BEAMX")).toEqual({ ticker: "BEAM", per: 1 });
  });
  it("accepts a coin only if its price agrees", () => {
    expect(pickCoin([wire("other", "0.0002", "5"), wire("right", "0.1830", "7")], 0.1822)?.id).toBe("right");
    expect(pickCoin([wire("other", "0.0002", "5")], 0.1822)).toBe(null);
    expect(pickCoin([wire("bare", "100", "0"), wire("listed", "101", "7")], 100)?.id).toBe("listed");
  });
  it("looks up by ticker, then checks the price, and never invents a number", async () => {
    const asked: string[] = [], real = globalThis.fetch;
    globalThis.fetch = (async (url: string) => {
      asked.push(url);
      const body = url.includes("/search/") ? { data: [{ id: "1", symbol: "TST" }, { id: "2", symbol: "TSTX" }] }
        : { data: [{ ...wire("1", "2.00", "100000000"), max_supply: "1.0E+9" }], meta: { synced_at: "2026-12-16T06:00:00Z" } };
      return { ok: true, status: 200, json: async () => body };
    }) as never;
    try {
      expect(await supplyOf("1000TST", 2010)).toEqual({ name: "1", circulating: 1e8, total: 1e8, max: 1e9, time: Date.parse("2026-12-16T06:00:00Z") / 1000 });
      expect(await supplyOf("1000TST", 3000)).toBe(null);
      expect(asked.map((u) => u.split("/v2")[1])).toEqual(["/search/?q=TST", "/ticker/?id=1", "/ticker/?id=1"]);
    } finally { globalThis.fetch = real; }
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
