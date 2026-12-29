/** One desktop for charts and every tool: what was saved before is taken over, windows open, shrink and come back. */
import { beforeEach, describe, expect, it } from "vitest";

import { cleanWorkspace, defaultCell, type Workspace } from "./chart/layouts";
import { FN } from "./terminal/functions";
import {
  addSpace, closePanel, closeSpace, frontTool, migrateDesk, minimizePanel, openCells, openTool, openWindow, patchTerminal, place, primaryChart, shownTools,
  cleanTerminal, evenPanels, openView, resetTerminalStore, restorePanel, saveView, setLayout, showAlone, switchSpace, terminal,
} from "./terminal/store";

const cells = Array.from({ length: 8 }, () => defaultCell({ symbol: "BTC", interval: "5m", source: "binance", days: 20 }));
const charts = (patch: Partial<Workspace>, symbol = "ETH", type: "candles" | "footprint" = "candles"): Workspace => {
  const w = cleanWorkspace(null, cells);
  return { ...w, ...patch, cells: w.cells.map((c, k) => (k === 0 ? { ...c, chartType: type, selection: { ...c.selection, symbol, interval: "15m" } } : c)) };
};
const tile = { cell: 0, x: 0, y: 0, w: 1, h: 1 }, float = { cell: 1, x: 0.1, y: 0.1, w: 0.5, h: 0.5 };
const command = (symbol: string | null, fn: string | null) => ({ symbol, fn: fn ? FN(fn) : null, arg: "" });

beforeEach(() => { globalThis.localStorage?.clear(); resetTerminalStore(); });

describe("taking over what was saved before", () => {
  it("turns each chart tab into a desktop tab with the same windows and charts", () => {
    const got = migrateDesk(null, charts({ tiles: [tile], floats: [float], link: true }, "ETH", "footprint"), {
      v: 1, active: "t0", tabs: [{ id: "t0", name: "Main" }, { id: "t1", name: "Scalping", workspace: charts({ tiles: [tile] }, "SOL") }], closed: [],
    });
    expect(got.spaces.tabs.map((t) => t.name)).toEqual(["Main", "Scalping"]);
    expect(got.tiles).toEqual([tile]);
    expect(got.floats).toEqual([float]);
    expect([got.panels[0]!.fn, got.panels[0]!.symbol, got.panels[0]!.arg, got.panels[0]!.group]).toEqual(["FPC", "ETH", "15M", "a"]);
    expect((got.panels[0]!.chart as { chartType: string }).chartType).toBe("footprint");
    const other = got.spaces.tabs[1]!.workspace!;
    expect([other.panels[0]!.fn, other.panels[0]!.symbol, other.panels[0]!.group]).toEqual(["GP", "SOL", "none"]);
  });

  it("keeps the terminal's panels in a tab of their own, beside the charts", () => {
    const kept = { layout: "custom", tiles: [tile], floats: [], active: 0, panels: [{ fn: "MAP", symbol: "BTC", arg: "", group: "a" }] };
    const got = migrateDesk(kept, charts({ tiles: [tile] }), null);
    expect(got.spaces.tabs.map((t) => t.name)).toEqual(["Main", "Terminal"]);
    expect(got.panels[0]!.fn).toBe("GP");
    expect(got.spaces.tabs[1]!.workspace!.panels[0]!.fn).toBe("MAP");
  });

  it("shows the terminal's panels alone when there were no charts, and starts empty for a newcomer", () => {
    const kept = { layout: "custom", tiles: [tile], floats: [], active: 0, panels: [{ fn: "MAP", symbol: "BTC", arg: "", group: "a" }] };
    expect(migrateDesk(kept, null, null).panels[0]!.fn).toBe("MAP");
    const fresh = migrateDesk(null, null, null);
    expect([openCells(fresh), fresh.spaces.tabs.length]).toEqual([[], 1]);
  });
});

describe("windows on the desktop", () => {
  it("opens a new floating window that is linked to nothing", () => {
    const first = openWindow("GP", "", "ETH")!, second = openWindow("FPC")!;
    expect(terminal().floats.map((f) => f.cell)).toEqual([first, second]);
    expect([terminal().panels[second]!.symbol, terminal().panels[second]!.group, terminal().active]).toEqual(["ETH", "none", second]);
  });

  it("gives a command a window of its own, unless asked to use the one in front", () => {
    place(command("ETH", "GP"), true);
    place(command("SOL", "GP"), true);
    expect(openCells(terminal()).map((i) => terminal().panels[i]!.symbol)).toEqual(["ETH", "SOL"]);
    place(command("XRP", null), true); // a market alone changes the window in front
    place(command(null, "MAP"), false);
    expect(openCells(terminal()).map((i) => terminal().panels[i]!.fn)).toEqual(["GP", "MAP"]);
    expect(terminal().panels[terminal().active]!.symbol).toBe("XRP");
  });

  it("puts a window away and brings it back where it was", () => {
    const i = openWindow("GP")!, j = openWindow("MAP")!, where = terminal().floats.find((f) => f.cell === j);
    minimizePanel(j);
    expect([terminal().min, terminal().active]).toEqual([[{ cell: j, docked: false }], i]);
    restorePanel(j);
    expect([terminal().min, terminal().active, terminal().floats.find((f) => f.cell === j)]).toEqual([[], j, where]);
    minimizePanel(j);
    closePanel(j);
    expect([terminal().min, openCells(terminal())]).toEqual([[], [i]]);
  });

  it("docks a minimized window again that was docked", () => {
    patchTerminal({ tiles: [{ cell: 0, x: 0, y: 0, w: 0.5, h: 1 }, { cell: 1, x: 0.5, y: 0, w: 0.5, h: 1 }], floats: [] });
    minimizePanel(1);
    expect(terminal().tiles.map((t) => t.cell)).toEqual([0]);
    restorePanel(1);
    expect(terminal().tiles.map((t) => t.cell).sort()).toEqual([0, 1]);
  });

  it("arranges the open windows into a layout and puts the rest away", () => {
    for (const fn of ["GP", "MAP", "DES"]) openWindow(fn);
    setLayout("2v");
    expect([terminal().tiles.map((t) => t.cell), terminal().floats.map((f) => f.cell), terminal().min.map((m) => m.cell)]).toEqual([[0, 1], [2], [2]]);
  });

  it("keeps plain ids on the first chart window", () => {
    openWindow("MAP");
    const chart = openWindow("GP")!;
    expect(primaryChart(terminal())).toBe(chart);
  });

  it("does not let a lesson's page replace a chart", () => {
    const chart = openWindow("GP")!;
    showAlone(command(null, "MAP"));
    expect(terminal().panels[chart]!.fn).toBe("GP");
    expect(terminal().panels[terminal().active]!.fn).toBe("MAP");
  });

  it("keeps each desktop tab's windows to itself", () => {
    openWindow("GP");
    addSpace();
    expect(openCells(terminal())).toEqual([]);
    openWindow("MAP");
    const [one, two] = terminal().spaces.tabs;
    switchSpace(one!.id);
    expect(openCells(terminal()).map((i) => terminal().panels[i]!.fn)).toEqual(["GP"]);
    closeSpace(one!.id);
    expect([terminal().spaces.active, openCells(terminal()).map((i) => terminal().panels[i]!.fn)]).toEqual([two!.id, ["MAP"]]);
  });
});

describe("tools as windows", () => {
  it("gives each tool one window, large, whichever of its functions asks", () => {
    place(command(null, "BTST"), true);
    const i = terminal().active;
    expect([terminal().panels[i]!.fn, terminal().floats[0]!.w]).toEqual(["BTST", 0.9]);
    place(command(null, "SIG"), true);
    place(command(null, "WHEN"), false);
    expect(openCells(terminal()).map((k) => terminal().panels[k]!.fn)).toEqual(["BTST", "WHEN"]);
    minimizePanel(terminal().active);
    openTool("research");
    expect([terminal().min, terminal().panels[terminal().active]!.fn]).toEqual([[], "WHEN"]);
    expect([frontTool(), shownTools()]).toEqual(["research", "research,backtest"]);
  });
});

describe("saved views", () => {
  it("keep a window that was put away, also after a reload", () => {
    const a = openWindow("GP")!, b = openWindow("DES")!;
    minimizePanel(b);
    saveView("mine");
    restorePanel(b);
    patchTerminal(cleanTerminal(JSON.parse(JSON.stringify(terminal()))));
    openView("mine");
    expect(terminal().min.map((m) => m.cell)).toEqual([b]);
    expect(terminal().active).toBe(a);
  });
});

describe("with every window taken", () => {
  const charts = () => openCells(terminal()).filter((i) => terminal().panels[i]!.fn === "GP").length;
  const full = () => {
    openWindow("GP");
    for (let k = 1; k < 12; k++) openWindow("DES");
    restorePanel(primaryChart(terminal())!);
  };

  it("gives up a page, not the chart in front", () => {
    for (const open of [() => showAlone(command(null, "HP")), () => openTool("backtest"), () => place(command(null, "FUND"), true)]) {
      resetTerminalStore();
      full();
      open();
      expect(charts()).toBe(1);
      expect(openCells(terminal()).length).toBe(12);
      expect(["HP", "BTST", "FUND"]).toContain(terminal().panels[terminal().active]!.fn);
    }
  });
});

describe("floating windows and the chosen layout", () => {
  it("leave the layout of the docked windows chosen", () => {
    setLayout("2v");
    const i = openWindow("DES")!;
    expect(terminal().layout).toBe("2v");
    minimizePanel(i);
    expect(terminal().layout).toBe("2v");
    restorePanel(i);
    closePanel(i);
    expect(terminal().layout).toBe("2v");
  });
});

describe("equal sizes after a preset", () => {
  it("keeps the same windows in their places", () => {
    openWindow("GP"); openWindow("DES"); openWindow("HP");
    closePanel(openCells(terminal())[0]!);
    setLayout("2v");
    const before = terminal().tiles.map((t) => t.cell);
    evenPanels();
    expect(terminal().tiles.map((t) => t.cell)).toEqual(before);
  });
});
