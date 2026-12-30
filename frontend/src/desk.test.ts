/** The desktop: a main desktop that starts empty, saved desktops that keep themselves, at most six windows, and what was stored before. */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { cleanWorkspace, defaultCell, type Workspace } from "./chart/layouts";
import { DESKS } from "./terminal/desks";
import { FN } from "./terminal/functions";
import {
  BACKUP_KEY, closePanel, deleteDesktop, frontTool, MAIN, MAX_WINDOWS, openCells, openDesktop, openReady, openTool, openWindow, place, primaryChart,
  renameDesktop, resetTerminalStore, saveAsDesktop, setChart, showAlone, showTool, shownTools, terminal, TERMINAL_KEY,
} from "./terminal/store";

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } });
  resetTerminalStore();
});
const command = (symbol: string | null, fn: string | null) => ({ symbol, fn: fn ? FN(fn) : null, arg: "" });
const shown = () => openCells(terminal()).map((i) => terminal().panels[i]!.fn);
const reload = () => resetTerminalStore();

describe("the main desktop", () => {
  it("is empty at the start, and empty again after a reload", () => {
    expect([terminal().current, shown()]).toEqual([MAIN, []]);
    openWindow("GP");
    reload();
    expect(shown()).toEqual([]);
  });

  it("cannot be deleted or renamed", () => {
    deleteDesktop(MAIN);
    renameDesktop(MAIN, "x");
    expect([terminal().current, terminal().desktops]).toEqual([MAIN, []]);
  });

  it("keeps its windows while another desktop is open", () => {
    openWindow("GP");
    saveAsDesktop("Scalp");
    expect([terminal().current === MAIN, shown()]).toEqual([false, ["GP"]]);
    openDesktop(MAIN);
    expect(shown()).toEqual([]);   // its windows moved to the new desktop
    openWindow("MAP");
    openDesktop(terminal().desktops[0]!.id);
    openDesktop(MAIN);
    expect(shown()).toEqual(["MAP"]);
  });
});

describe("saved desktops", () => {
  it("keep every change by themselves, also over a reload", () => {
    openWindow("GP");
    saveAsDesktop("Scalp");
    openWindow("MDM");
    closePanel(openCells(terminal())[0]!);
    const id = terminal().current;
    reload();
    expect(terminal().current).toBe(MAIN);
    openDesktop(id);
    expect(shown()).toEqual(["MDM"]);
  });

  it("can be renamed and deleted; deleting the one on screen goes to Main", () => {
    openWindow("GP");
    saveAsDesktop("Scalp");
    const id = terminal().current;
    renameDesktop(id, "Morning");
    expect(terminal().desktops.map((d) => d.name)).toEqual(["Morning"]);
    saveAsDesktop("Morning");   // the same name replaces
    expect(terminal().desktops).toHaveLength(1);
    deleteDesktop(terminal().current);
    expect([terminal().current, terminal().desktops]).toEqual([MAIN, []]);
  });

  it("come ready-made too, for the coin in front, and keep their changes", () => {
    openReady("world");
    expect([terminal().current, shown()]).toEqual(["ready-world", ["GLOB", "SHIP", "ENRG"]]);
    closePanel(openCells(terminal())[2]!);
    openDesktop(MAIN);
    openReady("world");
    expect(shown()).toEqual(["GLOB", "SHIP"]);
    for (const d of DESKS) expect(d.pages.length).toBeLessThanOrEqual(MAX_WINDOWS);
  });

  it("remembers how a chart was set for the next new one, also after a reload", () => {
    const i = openWindow("GP")!;
    setChart(i, { chartType: "candles", mark: 7 });
    reload();
    const j = openWindow("GP")!;
    expect(terminal().panels[j]!.chart).toEqual({ chartType: "candles", mark: 7 });
  });
});

describe("at most six windows", () => {
  const fill = () => { for (let k = 0; k < MAX_WINDOWS; k++) openWindow("DES"); };
  it("refuses a seventh and says why", () => {
    fill();
    expect(openWindow("MAP")).toBeNull();
    expect(place(command(null, "FUND"), true)).toMatch(/6 windows/);
    expect(openTool("backtest")).toMatch(/6 windows/);
    expect(openCells(terminal())).toHaveLength(6);
  });

  it("lets a lesson use the window in front when all are taken", () => {
    saveAsDesktop("full"); fill();
    showAlone(command(null, "HP"));
    expect(terminal().current).toBe(MAIN);   // lessons never change a saved desktop
    expect(shown()).toContain("HP");
  });

  it("lets a lesson show a tool when all windows are taken", () => {
    fill();   // on Main itself
    showTool("portfolio");
    expect(terminal().current).toBe(MAIN);
    expect(shownTools()).toBe("portfolio");
    expect(openCells(terminal())).toHaveLength(6);
  });
});

describe("commands", () => {
  it("open a window of their own; a coin alone changes the window in front", () => {
    place(command("ETH", "GP"), true);
    place(command("SOL", "GP"), true);
    expect(openCells(terminal()).map((i) => terminal().panels[i]!.symbol)).toEqual(["ETH", "SOL"]);
    place(command("XRP", null), true);
    expect(shown()).toEqual(["GP", "GP"]);
    expect(terminal().panels[terminal().active]!.symbol).toBe("XRP");
    place(command(null, "MAP"), false);
    expect(shown()).toEqual(["GP", "MAP"]);
  });

  it("open a price chart for a coin typed on an empty desktop", () => {
    place(command("ETH", null), true);
    expect([shown(), terminal().panels[terminal().active]!.symbol]).toEqual([["GP"], "ETH"]);
  });

  it("give each tool one window", () => {
    place(command(null, "BTST"), true);
    const i = terminal().active;
    place(command(null, "SIG"), true);
    place(command(null, "WHEN"), false);
    expect(shown()).toEqual(["BTST", "WHEN"]);
    expect(terminal().floats.find((f) => f.cell === i)!.w).toBeGreaterThan(0.6);
    openTool("research");
    expect([frontTool(), shownTools()]).toEqual(["research", "research,backtest"]);
  });

  it("keep plain ids on the first chart window", () => {
    openWindow("MAP");
    const chart = openWindow("GP")!;
    expect(primaryChart(terminal())).toBe(chart);
  });

  it("do not let a lesson's page replace a chart", () => {
    const chart = openWindow("GP")!;
    showAlone(command(null, "MAP"));
    expect(terminal().panels[chart]!.fn).toBe("GP");
    expect(terminal().panels[terminal().active]!.fn).toBe("MAP");
  });
});

describe("what the version before stored", () => {
  const cells = Array.from({ length: 8 }, () => defaultCell({ symbol: "BTC", interval: "5m", source: "binance", days: 20 }));
  const tile = { cell: 0, x: 0, y: 0, w: 1, h: 1 }, float = { cell: 1, x: 0.1, y: 0.1, w: 0.5, h: 0.5 };
  const panels = [{ fn: "MAP", symbol: "BTC", arg: "", group: "a" }, { fn: "GP", symbol: "ETH", arg: "15M", group: "none", chart: { chartType: "candles", mark: 1 } }];
  const old = { layout: "custom", tiles: [tile], floats: [float], active: 1, full: false, min: [], panels,
    spaces: { v: 1, active: "t0", tabs: [{ id: "t0", name: "Main" }, { id: "t1", name: "Scalping", workspace: { layout: "custom", tiles: [], floats: [float], panels, active: 1 } }], closed: [] },
    views: [{ name: "Evening", layout: "custom", tiles: [tile], floats: [], panels }],
    lists: [{ name: "Mine", coins: ["SOL"] }], recent: ["BTC GP"], screens: [] };

  it("becomes saved desktops, with a copy of the old data kept aside", () => {
    const raw = JSON.stringify(old);
    kept.set(TERMINAL_KEY, raw);
    expect([terminal().current, shown()]).toEqual([MAIN, []]);
    expect(kept.get(BACKUP_KEY)).toBe(raw);
    expect(terminal().desktops.map((d) => d.name)).toEqual(["My desktop", "Scalping", "Evening"]);
    expect([terminal().lists[0]!.name, terminal().recent]).toEqual(["Mine", ["BTC GP"]]);
    openDesktop(terminal().desktops[0]!.id);
    expect(shown()).toEqual(["MAP", "GP"]);
    expect(terminal().floats[0]).toEqual(tile);   // docked windows keep their places
    expect((terminal().panels[1]!.chart as { mark: number }).mark).toBe(1);
  });

  it("takes over chart tabs from before there was one desktop", () => {
    const w = cleanWorkspace(null, cells);
    const charts: Workspace = { ...w, tiles: [{ cell: 0, x: 0, y: 0, w: 1, h: 1 }], floats: [], link: true };
    kept.set("chart.workspace.v1", JSON.stringify(charts));
    expect(terminal().desktops.map((d) => d.name)).toEqual(["My desktop"]);
  });

  it("starts a newcomer with Main only", () => {
    expect([terminal().desktops, shown()]).toEqual([[], []]);
    expect(kept.has(BACKUP_KEY)).toBe(false);
  });
});
