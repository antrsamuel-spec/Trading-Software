/**
 * The desktop's state (D-123, one desktop for charts and tools): up to twelve windows per desktop tab, floating or docked
 * in set areas (D-130), each with a market, a function and a colour. Windows of one colour share their market. Used by the
 * command line (on every tab) and the Desktop tab; kept in this browser.
 */
import { cleanWorkspace, CUSTOM, defaultCell, MAX_PANELS, presetById, savedTiles, STORAGE_KEY, type CellSettings, type ChartType } from "../chart/layouts";
import { evenTiles, reading, removeTile, tilesOf, type Tile } from "../chart/tiles";
import { addTab, cleanTabs, closeTab, duplicateTab, moveTab, renameTab, reopenTab, switchTab, TABS_KEY, type Switched, type TabsState } from "../chart/workspaceTabs";
import type { Command } from "./command";
import { DESKS, marketFor, type Desk } from "./desks";
import { FN, findFn } from "./functions";
import { isTool, type ToolId } from "./tools";
import { cleanFloats, dock, openFloat, raise, undock, type Float } from "../chart/windows";

export const TERMINAL_KEY = "terminal.v1";
export const GROUPS = ["none", "a", "b", "c", "d"] as const;
export type Group = (typeof GROUPS)[number];
export const GROUP_NAMES: Record<Group, string> = { none: "On its own", a: "Group A", b: "Group B", c: "Group C", d: "Group D" };

export interface Page { fn: string; arg: string; symbol: string }
export interface Panel extends Page {
  group: Group;
  back: Page[];
  forward: Page[];
  /** Chart settings of this panel (indicators, style ...); cleaned by the chart when it opens. */
  chart?: unknown;
}
export interface View { name: string; layout: string; tiles: Tile[]; floats?: Float[]; panels: Panel[]; min?: Minimized[] }
/** A window put away into the taskbar; `docked`: it goes back into the tiled area. */
export interface Minimized { cell: number; docked: boolean }
/** Everything one desktop tab holds. */
export interface Arrangement { layout: string; tiles: Tile[]; floats: Float[]; panels: Panel[]; active: number; full: boolean; min: Minimized[] }
type Saved = Omit<View, "name">;
/** A named list of markets. */
export interface WatchList { name: string; coins: string[] }
/** A saved question to the screener (EQS). */
export interface SavedScreen { name: string; arg: string }
export interface TerminalState {
  /** The starting layout chosen last, or "custom". */
  layout: string;
  /** Where each open panel is. */
  tiles: Tile[];
  /** Panels floating over the tiled area, the last one on top (D-178). */
  floats: Float[];
  /** Every panel, also closed ones; a panel's number is its place in this list plus one. */
  panels: Panel[];
  active: number;
  /** The active panel is shown alone. */
  full: boolean;
  /** Windows that are floating but out of sight. */
  min: Minimized[];
  /** The desktop tabs; the one on screen is the fields above. */
  spaces: TabsState<Arrangement>;
  views: View[];
  /** What was open before another view was chosen. */
  before: Saved | null;
  recent: string[];
  lists: WatchList[];
  screens: SavedScreen[];
}

const KEEP = 20, MAX_WATCH = 60, MAX_VIEWS = 12, MAX_LISTS = 12, MAX_SCREENS = 20;
const panel = (fn: string, symbol: string, group: Group, arg = ""): Panel => ({ fn, arg, symbol, group, back: [], forward: [] });
const firstPanels = (symbol = "BTC"): Panel[] => [panel("W", symbol, "a"), panel("GP", symbol, "a", "5M"), panel("DES", symbol, "a"), panel("N", symbol, "a"), panel("MOST", symbol, "a"), panel("ECO", symbol, "a"),
  ...Array.from({ length: MAX_PANELS - 6 }, () => panel("HELP", symbol, "a"))];
/** A desktop with nothing on it. */
const emptySpace = (): Arrangement => ({ layout: CUSTOM, tiles: [], floats: [], panels: firstPanels(), active: 0, full: false, min: [] });
export const defaultTerminal = (): TerminalState => ({ layout: "4", tiles: tilesOf(presetById("4").tree), floats: [], active: 1, full: false, min: [], views: [], before: null, recent: [], screens: [],
  spaces: cleanTabs<Arrangement>(null, cleanArrangement), panels: firstPanels(),
  lists: [{ name: "My list", coins: ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "LINK", "AVAX", "SUI"] }] });

const text = (v: unknown, max: number): string | null => (typeof v === "string" && v.length > 0 && v.length <= max ? v : null);
const symbolOf = (v: unknown): string | null => (typeof v === "string" && /^[\p{L}\p{N}_]{1,24}$/u.test(v) ? v : null);
const page = (raw: unknown): Page | null => {
  const r = (raw ?? {}) as Partial<Page>, f = typeof r.fn === "string" ? findFn(r.fn) : undefined, symbol = symbolOf(r.symbol);
  return f && (!f.tab || isTool(f.tab)) && symbol ? { fn: f.code, arg: text(r.arg, 240) ?? "", symbol } : null;
};
function cleanPanels(raw: unknown): Panel[] {
  const list = Array.isArray(raw) ? raw : [];
  return firstPanels().map((d, i) => {
    const r = (list[i] ?? {}) as Partial<Panel>, p = page(r);
    if (!p) return d;
    const pages = (v: unknown) => (Array.isArray(v) ? v : []).map(page).filter((x): x is Page => !!x).slice(-KEEP);
    return { ...p, group: GROUPS.includes(r.group as Group) ? r.group! : "none", back: pages(r.back), forward: pages(r.forward),
      ...(r.chart && typeof r.chart === "object" ? { chart: r.chart } : {}) };
  });
}

const coinsOf = (raw: unknown): string[] | null => (Array.isArray(raw) ? [...new Set(raw.map(symbolOf).filter((x): x is string => !!x))].slice(0, MAX_WATCH) : null);
/** Lists with different names. Before D-124 there was one list, stored as `watch`. */
function cleanLists(raw: unknown, single: unknown): WatchList[] {
  const out: WatchList[] = [];
  for (const x of Array.isArray(raw) ? raw as Partial<WatchList>[] : []) {
    const name = text(x?.name, 24)?.trim(), coins = coinsOf(x?.coins);
    if (name && coins && !out.some((l) => l.name.toUpperCase() === name.toUpperCase())) out.push({ name, coins });
  }
  const first = defaultTerminal().lists[0]!;
  return out.length ? out.slice(0, MAX_LISTS) : [{ name: first.name, coins: coinsOf(single) ?? first.coins }];
}

const floatsOf = (r: { floats?: unknown }, tiles: Tile[]): Float[] => cleanFloats(r.floats, new Set(tiles.map((t) => t.cell)), MAX_PANELS);
const arrangement = (v: Partial<Saved>): Saved => {
  const s = savedTiles(v, "4", MAX_PANELS);
  const floats = floatsOf(v, s.tiles);
  return { ...s, floats, panels: cleanPanels(v.panels), min: minOf(v.min, floats) };
};

const minOf = (raw: unknown, floats: Float[]): Minimized[] => (Array.isArray(raw) ? raw as Partial<Minimized>[] : [])
  .filter((m, k, all) => floats.some((f) => f.cell === m?.cell) && all.findIndex((x) => x?.cell === m!.cell) === k).map((m) => ({ cell: m.cell!, docked: m.docked === true }));
/** The window in front: the saved one if it is in sight, else one that is. */
function activeOf(wanted: unknown, tiles: Tile[], floats: Float[], min: Minimized[]): number {
  const seen = [...tiles, ...floats].map((t) => t.cell).filter((c) => !min.some((m) => m.cell === c));
  return seen.includes(wanted as number) ? wanted as number : seen.includes(1) ? 1 : seen[0] ?? 0;
}
/** A desktop tab as stored; nothing stored is an empty desktop. */
function cleanArrangement(raw: unknown): Arrangement {
  if (!raw || typeof raw !== "object") return emptySpace();
  const r = raw as Partial<Arrangement>, s = arrangement(r), floats = s.floats ?? [], min = minOf(r.min, floats);
  return { layout: s.layout, tiles: s.tiles, floats, panels: s.panels, min, active: activeOf(r.active, s.tiles, floats, min), full: r.full === true };
}

/** Accepts only known values: an old or edited entry cannot break the page. */
export function cleanTerminal(raw: unknown): TerminalState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<TerminalState>, d = defaultTerminal();
  const { layout, tiles } = savedTiles(r, d.layout, MAX_PANELS), floats = floatsOf(r, tiles), min = minOf(r.min, floats);
  return {
    layout, tiles, floats, min, panels: cleanPanels(r.panels), full: r.full === true, active: activeOf(r.active, tiles, floats, min),
    spaces: cleanTabs<Arrangement>(r.spaces, cleanArrangement),
    views: (Array.isArray(r.views) ? r.views : []).filter((v): v is View => !!v && !!text(v.name, 40) && typeof v.layout === "string").slice(0, MAX_VIEWS)
      .map((v) => ({ name: v.name, ...arrangement(v) })),
    before: r.before && typeof r.before.layout === "string" ? arrangement(r.before) : null,
    recent: (Array.isArray(r.recent) ? r.recent : []).filter((x): x is string => !!text(x, 80)).slice(0, KEEP),
    screens: (Array.isArray(r.screens) ? r.screens : []).filter((x): x is SavedScreen => !!x && !!text(x.name, 40) && !!text(x.arg, 240)).slice(0, MAX_SCREENS).map((x) => ({ name: x.name, arg: x.arg })),
    lists: cleanLists(r.lists, (r as { watch?: unknown }).watch),
  };
}

let state: TerminalState | null = null;
const listeners = new Set<() => void>();
const CHART_CODE: Record<ChartType, string> = { candles: "GP", footprint: "FPC", liveheat: "HEAT", livescreen: "MDM", tape: "GP" };
const blankCells = (): CellSettings[] => Array.from({ length: 8 }, () => defaultCell({ symbol: "BTC", interval: "5m", source: "binance", days: 20 }));

/** The charts of one saved chart tab as windows of a desktop tab; null when it had none. */
function fromCharts(raw: unknown): Arrangement | null {
  if (!raw || typeof raw !== "object") return null;
  const w = cleanWorkspace(raw, blankCells()), open = [...w.tiles, ...w.floats];
  if (!open.length) return null;
  const panels = firstPanels(w.cells[0]!.selection.symbol);
  w.cells.forEach((c, i) => { panels[i] = { ...panel(CHART_CODE[c.chartType], c.selection.symbol, w.link ? "a" : "none", c.selection.interval.toUpperCase()), chart: c }; });
  return { layout: w.layout, tiles: w.tiles, floats: w.floats, panels, min: [], full: w.maximized !== null, active: w.maximized ?? reading(w.tiles)[0]?.cell ?? w.floats[w.floats.length - 1]!.cell };
}

/**
 * The first start with one desktop: each chart tab becomes a desktop tab, the terminal's own panels another one. What was
 * stored for the charts stays where it was.
 */
export function migrateDesk(kept: unknown, charts: unknown, tabs: unknown): TerminalState {
  // A new installation starts on the empty screen (D-177); a saved arrangement comes back as it was.
  const base = kept ? cleanTerminal(kept) : { ...cleanTerminal(null), layout: CUSTOM, tiles: [], floats: [], active: 0 };
  const old = cleanTabs<unknown>(tabs, (raw) => raw ?? null);
  const found = old.tabs.flatMap((t) => { const a = fromCharts(t.id === old.active ? charts : t.workspace); return a ? [{ id: t.id, name: t.name, workspace: a, shown: t.id === old.active }] : []; });
  if (!found.length) return base;
  const own: Arrangement = { layout: base.layout, tiles: base.tiles, floats: base.floats, panels: base.panels, active: base.active, full: base.full, min: base.min };
  const front = found.find((t) => t.shown) ?? found[0]!;
  const list: TabsState<Arrangement>["tabs"] = found.map((t) => (t === front ? { id: t.id, name: t.name } : { id: t.id, name: t.name, workspace: t.workspace }));
  if (own.tiles.length || own.floats.length) list.push({ id: "desk", name: "Terminal", workspace: own });
  return { ...base, ...front.workspace, spaces: { v: 1, active: front.id, tabs: list, closed: [] } };
}

const stored = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; } };
export function terminal(): TerminalState {
  if (!state) {
    const kept = stored(TERMINAL_KEY) as { spaces?: unknown } | null;
    state = kept?.spaces ? cleanTerminal(kept) : migrateDesk(kept, stored(STORAGE_KEY), stored(TABS_KEY));
  }
  return state;
}
export function patchTerminal(p: Partial<TerminalState>): void {
  state = { ...terminal(), ...p };
  try { localStorage.setItem(TERMINAL_KEY, JSON.stringify(state)); } catch { /* kept until the page closes */ }
  for (const fn of listeners) fn();
}
export function subscribeTerminal(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
/** For tests: forget the copy in memory. */
export function resetTerminalStore(): void { state = null; }

const here = ({ fn, arg, symbol }: Page): Page => ({ fn, arg, symbol });
const same = (a: Page, b: Page) => a.fn === b.fn && a.arg === b.arg && a.symbol === b.symbol;
/** Shows a page in a panel; the old one goes on its back list. */
const turn = (p: Panel, to: Page): Panel => (same(p, to) ? p : { ...p, ...to, back: [...p.back, here(p)].slice(-KEEP), forward: [] });
const change = (i: number, fn: (p: Panel) => Panel): void => patchTerminal({ panels: terminal().panels.map((p, k) => (k === i ? fn(p) : p)) });

/** The panels with a market loaded into panel `i` and every panel of the same colour. A search in the news ends, and strikes of another coin mean nothing. */
function withSymbol(panels: Panel[], i: number, symbol: string): Panel[] {
  const g = panels[i]!.group;
  return panels.map((p, k) => (k === i || (g !== "none" && p.group === g)
    ? turn(p, { fn: p.fn, symbol, arg: p.symbol !== symbol && ["N", "ALRT", "OVME"].includes(p.fn) ? "" : p.arg }) : p));
}
export const loadSymbol = (i: number, symbol: string): void => patchTerminal({ panels: withSymbol(terminal().panels, i, symbol) });

/** A click on a market in a list: linked panels follow. If none could show it, this panel opens its chart. */
export function pickSymbol(i: number, symbol: string): void {
  const s = terminal(), g = s.panels[i]!.group, open = new Set(openCells(s));
  const partner = !s.full && g !== "none" && s.panels.some((p, k) => k !== i && open.has(k) && p.group === g && FN(p.fn).market);
  if (partner) loadSymbol(i, symbol);
  else runIn(i, { symbol, fn: FN("GP"), arg: "" });
}

export const setChart = (i: number, chart: unknown): void => change(i, (p) => ({ ...p, chart }));
export const setPage = (i: number, to: Partial<Page>): void => change(i, (p) => turn(p, { ...here(p), ...to }));

/** Writes out what the page shows, without a step back: "STRADDLE" becomes its strikes. */
export const replaceArg = (i: number, arg: string): void => change(i, (p) => ({ ...p, arg }));

/** On the empty screen, whatever is asked for gets panel `i` to show it in. */
const ensure = (i: number): void => { const s = terminal(); if (!s.tiles.length && !s.floats.length) patchTerminal({ layout: CUSTOM, floats: openFloat([], i), active: i, full: false, min: [] }); };
export const openCells = (s: Pick<TerminalState, "tiles" | "floats">): number[] => [...s.tiles, ...s.floats].map((t) => t.cell).sort((a, b) => a - b);
export const CHART_FNS = ["GP", "FPC", "HEAT", "MDM"];
/** The chart window that the Academy plays in and that keeps the plain element ids: the first one. */
export const primaryChart = (s: TerminalState): number | null => openCells(s).find((i) => CHART_FNS.includes(s.panels[i]!.fn)) ?? null;

/** Runs a command in panel `i`. A market alone keeps the function if it shows one market, else opens the description. */
export function runIn(i: number, c: Command): void {
  ensure(i);
  const s = terminal(), old = s.panels[i]!, moved = c.symbol ? withSymbol(s.panels, i, c.symbol) : s.panels;
  const fn = c.fn ?? (FN(old.fn).market ? FN(old.fn) : FN("DES"));
  const to: Page = { fn: fn.code, arg: c.fn ? c.arg : moved[i]!.arg, symbol: moved[i]!.symbol };
  // From the old page straight to the new one: market and function changed together are one step back.
  patchTerminal({ active: i, panels: moved.map((p, k) => (k === i ? turn(old, to) : p)) });
}

/** A lesson opens a page: in the active panel, which is shown alone. The same page again is not a step for "back". */
export function showAlone(c: Command): void {
  ensure(terminal().active);
  // A chart in front is not given up for another page.
  const front = terminal();
  if (c.fn && CHART_FNS.includes(front.panels[front.active]!.fn) && !CHART_FNS.includes(c.fn.code)) {
    const have = openCells(front).find((i) => front.panels[i]!.fn === c.fn!.code);
    if (have !== undefined) restorePanel(have);
    else if (openWindow(c.fn.code) === null) spare();
  }
  const s = terminal(), now = s.panels[s.active]!;
  if (now.fn !== c.fn?.code || now.arg !== c.arg || (c.symbol && now.symbol !== c.symbol)) runIn(s.active, c);
  patchTerminal({ full: true });
}

/** Numbered lines of what a panel shows; their numbers can be typed on the command line. */
const menus = new Map<number, (n: number) => boolean>();
export function setMenu(i: number, run: ((n: number) => boolean) | null): void { if (run) menus.set(i, run); else menus.delete(i); }
export const pickMenu = (i: number, n: number): boolean => menus.get(i)?.(n) ?? false;

export function remember(command: string): void {
  const c = command.trim().toUpperCase().slice(0, 80);
  if (c) patchTerminal({ recent: [c, ...terminal().recent.filter((r) => r !== c)].slice(0, KEEP) });
}

export function goBack(i: number, forward = false): void {
  change(i, (p) => {
    const from = forward ? p.forward : p.back, to = from[from.length - 1];
    if (!to) return p;
    const rest = from.slice(0, -1), other = [...(forward ? p.back : p.forward), here(p)].slice(-KEEP);
    return { ...p, ...to, back: forward ? other : rest, forward: forward ? rest : other };
  });
}

/**
 * A new floating window showing `fn`, linked to nothing, with the market in front unless another is given. A new chart
 * takes over the look of the chart in front. Returns its number, or null when the desktop is full.
 */
export function openWindow(fn: string, arg = "", symbol?: string): number | null {
  const s = terminal(), open = openCells(s), free = s.panels.findIndex((_, i) => !open.includes(i)), now = s.panels[s.active]!;
  if (free < 0) return null;
  const chart = CHART_FNS.includes(fn) && CHART_FNS.includes(now.fn) && open.includes(s.active) ? now.chart : undefined;
  patchTerminal({ layout: s.tiles.length ? s.layout : CUSTOM, full: false, active: free, floats: openFloat(s.floats, free),
    panels: s.panels.map((p, i) => (i === free ? { ...panel(fn, symbol ?? now.symbol, "none", arg), ...(chart ? { chart } : {}) } : p)) });
  return free;
}
/** With every window taken, a page gives up its place before a chart does: brings one to the front to be used. */
function spare(): void {
  const s = terminal(), open = openCells(s);
  if (open.length < MAX_PANELS || !CHART_FNS.includes(s.panels[s.active]!.fn)) return;
  const other = [...open].reverse().find((i) => !CHART_FNS.includes(s.panels[i]!.fn));
  if (other !== undefined) restorePanel(other);
}
/** Runs a command: in a window of its own when `fresh`, else in the window in front. */
export function place(c: Command, fresh: boolean): void {
  if (isTool(c.fn?.tab)) { openTool(c.fn!.tab as ToolId, c.fn!.code); return; }
  const s = terminal(), now = s.panels[s.active]!, wanted = c.fn ?? (FN(now.fn).market ? null : FN("DES"));
  if (fresh && wanted && now.fn !== "HELP" && openCells(s).length && openWindow(wanted.code, c.arg, c.symbol ?? undefined) !== null) return;
  if (fresh && wanted && !CHART_FNS.includes(wanted.code)) spare();
  runIn(terminal().active, c);
}
/** A tool has one window: it is brought to the front, or opened large. */
export function openTool(tool: ToolId, code?: string): void {
  const have = openCells(terminal()).find((i) => FN(terminal().panels[i]!.fn).tab === tool);
  if (have !== undefined) {
    restorePanel(have);
    // Another part of the same tool keeps its window.
    if (code) patchTerminal({ panels: terminal().panels.map((p, i) => (i === have ? { ...p, fn: code } : p)) });
    return;
  }
  const fn = code ?? FUNCTION_OF[tool], i = openWindow(fn);
  if (i === null) { spare(); runIn(terminal().active, { symbol: null, fn: FN(fn), arg: "" }); return; }
  patchTerminal({ floats: terminal().floats.map((f) => (f.cell === i ? { cell: i, x: 0.05, y: 0.02, w: 0.9, h: 0.95 } : f)) });
}
const FUNCTION_OF: Record<ToolId, string> = { news: "NEWS", research: "SIG", builder: "BLD", backtest: "BTST", optimize: "OPT", robustness: "ROB", portfolio: "PORT" };
/** The tools whose windows are in sight, the one in front first. */
export function shownTools(s: TerminalState = terminal()): string {
  const seen = openCells(s).filter((i) => !s.min.some((m) => m.cell === i) && (!s.full || i === s.active)).sort((a, b) => Number(b === s.active) - Number(a === s.active));
  return seen.map((i) => FN(s.panels[i]!.fn).tab).filter(isTool).join();
}
export const frontTool = (s: TerminalState = terminal()): ToolId | null => {
  const tab = openCells(s).includes(s.active) ? FN(s.panels[s.active]!.fn).tab : undefined;
  return isTool(tab) ? tab : null;
};

export function minimizePanel(i: number): void {
  const s = terminal(), docked = s.tiles.some((t) => t.cell === i);
  if (s.min.some((m) => m.cell === i) || !openCells(s).includes(i)) return;
  const next = docked ? undock(s.tiles, s.floats, i) : { tiles: s.tiles, floats: s.floats }, min = [...s.min, { cell: i, docked }];
  patchTerminal({ ...next, layout: docked || !s.tiles.length ? CUSTOM : s.layout, full: false, min, active: activeOf(s.active === i ? undefined : s.active, next.tiles, next.floats, min) });
}
/** Brings a window to the front, out of the taskbar if it is there. */
export function restorePanel(i: number, ratio = 2): void {
  const s = terminal(), away = s.min.find((m) => m.cell === i), min = s.min.filter((m) => m.cell !== i);
  if (away?.docked) patchTerminal({ ...dock(s.tiles, s.floats, i, ratio), layout: CUSTOM, min, active: i });
  else patchTerminal({ floats: raise(s.floats, i), min, active: i });
}

export function setGroup(i: number, group: Group): void {
  // Joining a colour takes over its market, so that linked panels always agree.
  const mate = group === "none" ? undefined : terminal().panels.find((p, k) => k !== i && p.group === group);
  change(i, (p) => ({ ...(mate ? turn(p, { ...here(p), symbol: mate.symbol }) : p), group }));
}
export const setActive = (i: number): void => { if (terminal().active !== i) patchTerminal({ active: i }); };
/** The open windows take the layout's areas, in the order of their numbers; further areas get windows, further windows are put away. */
export function setLayout(id: string): void {
  const { tree, cells } = presetById(id), s = terminal(), open = openCells(s), taken = [...open];
  for (let i = 0; taken.length < cells && i < MAX_PANELS; i++) if (!taken.includes(i)) taken.push(i);
  const placed = taken.slice(0, cells).sort((a, b) => a - b), tiles = tilesOf(tree).map((t) => ({ ...t, cell: placed[t.cell]! }));
  const floats = taken.slice(cells).reduce<Float[]>((f, cell) => openFloat(f, cell), []);
  patchTerminal({ layout: id, tiles, floats, min: floats.map((f) => ({ cell: f.cell, docked: false })), full: false, active: placed.includes(s.active) ? s.active : placed[0]! });
}
/** Every panel the same size: a starting layout as it was, an own arrangement in rows. */
export function evenPanels(): void {
  const { layout, tiles } = terminal(), cells = tiles.map((t) => t.cell).sort((a, b) => a - b);
  const preset = layout !== CUSTOM && presetById(layout).cells === cells.length ? tilesOf(presetById(layout).tree).map((t) => ({ ...t, cell: cells[t.cell]! })) : null;
  patchTerminal({ full: false, tiles: preset ?? evenTiles(reading(tiles).map((t) => t.cell)) });
}
/** Docks a floating panel into the tiled area, or lets a docked one float. */
export function floatPanel(i: number, ratio: number): void {
  const s = terminal();
  patchTerminal({ layout: CUSTOM, full: false, active: i, ...(s.floats.some((f) => f.cell === i) ? dock(s.tiles, s.floats, i, ratio) : undock(s.tiles, s.floats, i)) });
}
/** Closes a panel; its neighbours fill the space. Closing the last one leaves the empty screen. */
export function closePanel(i: number): void {
  const s = terminal();
  const tiles = !s.tiles.some((t) => t.cell === i) ? s.tiles : s.tiles.length > 1 ? removeTile(s.tiles, i) : [], floats = s.floats.filter((f) => f.cell !== i), min = s.min.filter((m) => m.cell !== i);
  const seen = floats.filter((f) => !min.some((m) => m.cell === f.cell));
  patchTerminal({ layout: tiles === s.tiles && tiles.length ? s.layout : CUSTOM, full: false, tiles, floats, min, active: s.active === i ? seen[seen.length - 1]?.cell ?? reading(tiles)[0]?.cell ?? i : s.active });
}
export function saveView(name: string): void {
  const s = terminal(), n = name.trim().slice(0, 40);
  if (!n) return;
  const v: View = { name: n, layout: s.layout, tiles: s.tiles, floats: s.floats, min: s.min, panels: s.panels.map((p) => ({ ...p, back: [], forward: [] })) };
  patchTerminal({ views: [v, ...s.views.filter((x) => x.name !== n)].slice(0, MAX_VIEWS) });
}
const tilesFor = (d: Desk): Tile[] => tilesOf(presetById(d.layout).tree);
/** A ready-made desk with its own pages in their places; what the pages show does not matter. */
const isDesk = (s: Saved): boolean => !s.floats?.length && DESKS.some((d) => JSON.stringify(s.tiles) === JSON.stringify(tilesFor(d)) && d.pages.every(([fn], k) => s.panels[k]!.fn === fn));
/** Going from desk to desk keeps what was there before the first one: that is the user's own work. `swap`: going back, which can itself be taken back. */
function arrange(v: Saved, swap = false): void {
  const s = terminal(), now = { layout: s.layout, tiles: s.tiles, floats: s.floats, min: s.min, panels: s.panels.map((p) => ({ ...p, back: [], forward: [] })) };
  const floats = v.floats ?? [], min = v.min ?? [], seen = [...reading(v.tiles), ...floats].map((t) => t.cell).filter((c) => !min.some((m) => m.cell === c));
  patchTerminal({ layout: v.layout, tiles: v.tiles, floats, min, panels: v.panels, active: seen[0] ?? s.active, full: false, before: swap || !s.before || !isDesk(s) ? now : s.before });
}
export function openView(name: string): void {
  const v = terminal().views.find((x) => x.name === name);
  if (v) arrange(v);
}
export const openBefore = (): void => { const { before } = terminal(); if (before) arrange(before, true); };
/** One of the ready-made desks, for the market of the active panel. */
export function openDesk(id: string): void {
  const d = DESKS.find((x) => x.id === id), s = terminal();
  if (!d) return;
  const symbol = marketFor(d, s.panels[s.active]!.symbol), rest = defaultTerminal().panels;
  arrange({ layout: d.layout, tiles: tilesFor(d), panels: rest.map((p, k) => { const x = d.pages[k]; return x ? panel(x[0], symbol, "a", x[1]) : { ...p, symbol }; }) });
}
export const deleteView = (name: string): void => patchTerminal({ views: terminal().views.filter((v) => v.name !== name) });
/** A screen with the same name is replaced. */
export function saveScreen(name: string, arg: string): void {
  const n = name.trim().slice(0, 40), { screens } = terminal();
  if (n && arg) patchTerminal({ screens: [{ name: n, arg }, ...screens.filter((x) => x.name !== n)].slice(0, MAX_SCREENS) });
}
export const deleteScreen = (name: string): void => patchTerminal({ screens: terminal().screens.filter((x) => x.name !== name) });
/** The list with this name, or the first one. */
export const listNamed = (name: string, lists = terminal().lists): WatchList => lists.find((l) => l.name.toUpperCase() === name.trim().toUpperCase()) ?? lists[0]!;
/** Adds a market to a list or takes it off; a market is never in a list twice. */
export function toggleWatch(name: string, symbol: string): void {
  const at = listNamed(name);
  patchTerminal({ lists: terminal().lists.map((l) => (l !== at ? l : { ...l, coins: l.coins.includes(symbol) ? l.coins.filter((x) => x !== symbol) : [...l.coins, symbol].slice(0, MAX_WATCH) })) });
}
/** Returns the name of the new list, or of the one that has this name already; null if there is no room or no name. */
export function addList(name: string, coins: string[] = []): string | null {
  const n = name.trim().slice(0, 24).trim(), { lists } = terminal(), have = lists.find((l) => l.name.toUpperCase() === n.toUpperCase());
  if (have) return have.name;
  if (!n || lists.length >= MAX_LISTS) return null;
  patchTerminal({ lists: [...lists, { name: n, coins }] });
  return n;
}
export function deleteList(name: string): void {
  const { lists } = terminal();
  if (lists.length > 1) patchTerminal({ lists: lists.filter((l) => l.name !== name) });
}

/* Desktop tabs: the one on screen lives in the state, the others wait in `spaces`. */
const now = (s: TerminalState): Arrangement => ({ layout: s.layout, tiles: s.tiles, floats: s.floats, panels: s.panels, active: s.active, full: s.full, min: s.min });
const show = (next: Switched<Arrangement>): void => patchTerminal({ ...next.ws, spaces: next.state });
export const switchSpace = (id: string): void => { const s = terminal(); show(switchTab(s.spaces, id, now(s), cleanArrangement)); };
/** A new, empty desktop; the market in front is taken along. */
export function addSpace(): void {
  const s = terminal();
  show(addTab(s.spaces, now(s), { ...emptySpace(), panels: firstPanels(s.panels[s.active]!.symbol) }));
}
export const duplicateSpace = (id: string): void => { const s = terminal(); show(duplicateTab(s.spaces, id, now(s), cleanArrangement)); };
export const closeSpace = (id: string): void => { const s = terminal(); show(closeTab(s.spaces, id, now(s), cleanArrangement)); };
export const reopenSpace = (): void => { const s = terminal(); show(reopenTab(s.spaces, now(s), cleanArrangement)); };
export const renameSpace = (id: string, name: string): void => patchTerminal({ spaces: renameTab(terminal().spaces, id, name) });
export const moveSpace = (id: string, to: number): void => patchTerminal({ spaces: moveTab(terminal().spaces, id, to) });
