/**
 * The desktop's state (D-123, D-193): one desktop on screen with at most six windows, each with a market, a function and a
 * colour. "Main" starts empty every time; saved desktops keep every change by themselves. Used by the command line (on
 * every tab) and the Terminal; kept in this browser.
 */
import { cleanWorkspace, defaultCell, presetById, savedTiles, STORAGE_KEY, type CellSettings, type ChartType } from "../chart/layouts";
import { placeNew } from "../chart/snap";
import { reading, tilesOf, type Tile } from "../chart/tiles";
import { cleanTabs, TABS_KEY } from "../chart/workspaceTabs";
import type { Command } from "./command";
import { DESKS, marketFor } from "./desks";
import { FN, findFn } from "./functions";
import { isTool, type ToolId } from "./tools";
import { cleanFloats, raise, type Float } from "../chart/windows";

export const TERMINAL_KEY = "terminal.v1";
/** What the version before stored, kept once, untouched. */
export const BACKUP_KEY = "terminal.backup.v1";
export const MAIN = "main";
/** Windows open at once. A window's number stays below PANELS, so that stored desktops keep their numbers. */
export const MAX_WINDOWS = 6;
const PANELS = 12, MAX_DESKTOPS = 30;
export const FULL = "6 windows are open, which is the most. Close one first.";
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
/** What is on a desktop: its windows from back to front, what each shows, which is in front, and whether it fills the desktop. */
export interface Arrangement { floats: Float[]; panels: Panel[]; active: number; full: boolean }
export interface Desktop { id: string; name: string; workspace: Arrangement }
/** A named list of markets. */
export interface WatchList { name: string; coins: string[] }
/** A saved question to the screener (EQS). */
export interface SavedScreen { name: string; arg: string }
export interface TerminalState extends Arrangement {
  /** The desktop on screen: the fields above are its windows. */
  current: string;
  /** Main's windows while another desktop is on screen; never stored. */
  main: Arrangement;
  desktops: Desktop[];
  /** The coin and, by function, the chart settings used last: what a new window starts with. */
  kept: { symbol: string; charts: Record<string, unknown> };
  recent: string[];
  lists: WatchList[];
  screens: SavedScreen[];
}

const KEEP = 20, MAX_WATCH = 60, MAX_LISTS = 12, MAX_SCREENS = 20;
const panel = (fn: string, symbol: string, group: Group, arg = ""): Panel => ({ fn, arg, symbol, group, back: [], forward: [] });
const firstPanels = (symbol = "BTC"): Panel[] => [panel("W", symbol, "a"), panel("GP", symbol, "a", "5M"), panel("DES", symbol, "a"), panel("N", symbol, "a"), panel("MOST", symbol, "a"), panel("ECO", symbol, "a"),
  ...Array.from({ length: PANELS - 6 }, () => panel("HELP", symbol, "a"))];
const empty = (symbol = "BTC"): Arrangement => ({ floats: [], panels: firstPanels(symbol), active: 0, full: false });
export const defaultTerminal = (): TerminalState => ({ ...empty(), current: MAIN, main: empty(), desktops: [], kept: { symbol: "BTC", charts: {} }, recent: [], screens: [],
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

/** Accepts only known values: at most six windows, each with a panel. */
export function cleanArrangement(raw: unknown): Arrangement {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Arrangement>;
  const floats = cleanFloats(r.floats, new Set(), PANELS).slice(-MAX_WINDOWS), seen = floats.map((f) => f.cell);
  return { floats, panels: cleanPanels(r.panels), active: seen.includes(r.active as number) ? r.active! : seen[seen.length - 1] ?? 0, full: r.full === true && seen.length > 0 };
}

/** The stored form (no windows of Main), made safe. What is read starts on Main, which is empty. */
export function cleanTerminal(raw: unknown): TerminalState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<TerminalState>, d = defaultTerminal();
  const kept = (r.kept && typeof r.kept === "object" ? r.kept : {}) as Partial<TerminalState["kept"]>, symbol = symbolOf(kept.symbol) ?? "BTC";
  const desktops: Desktop[] = [];
  for (const x of Array.isArray(r.desktops) ? r.desktops as Partial<Desktop>[] : []) {
    const id = text(x?.id, 40), name = text(x?.name, 40)?.trim();
    if (id && name && id !== MAIN && !desktops.some((y) => y.id === id) && desktops.length < MAX_DESKTOPS) desktops.push({ id, name, workspace: cleanArrangement(x.workspace) });
  }
  return {
    ...empty(symbol), current: MAIN, main: empty(symbol), desktops,
    kept: { symbol, charts: kept.charts && typeof kept.charts === "object" ? { ...kept.charts } : {} },
    recent: (Array.isArray(r.recent) ? r.recent : []).filter((x): x is string => !!text(x, 80)).slice(0, KEEP),
    screens: (Array.isArray(r.screens) ? r.screens : []).filter((x): x is SavedScreen => !!x && !!text(x.name, 40) && !!text(x.arg, 240)).slice(0, MAX_SCREENS).map((x) => ({ name: x.name, arg: x.arg })),
    lists: r.lists ? cleanLists(r.lists, (r as { watch?: unknown }).watch) : cleanLists(null, (r as { watch?: unknown }).watch) ?? d.lists,
  };
}

/** An arrangement of the version before: docked windows keep their rectangles, windows put away come back. */
function fromOld(raw: unknown): Arrangement {
  const r = (raw && typeof raw === "object" ? raw : {}) as { layout?: unknown; tiles?: unknown; floats?: unknown; panels?: unknown; active?: unknown; full?: unknown };
  const docked = Array.isArray(r.tiles) || typeof r.layout === "string" ? savedTiles(r, "4", PANELS).tiles : [];
  const floating = cleanFloats(r.floats, new Set(docked.map((t: Tile) => t.cell)), PANELS);
  const all = [...reading(docked), ...floating].slice(0, MAX_WINDOWS);
  return cleanArrangement({ floats: all, panels: r.panels, active: r.active, full: r.full });
}
/** The version before: desktop tabs and saved views become saved desktops. */
export function upgrade(raw: unknown): Record<string, unknown> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown> & { spaces?: unknown; views?: unknown; lists?: unknown; watch?: unknown };
  const desktops: Desktop[] = [];
  const add = (name: string, a: Arrangement) => {
    if (!a.floats.length || desktops.length >= MAX_DESKTOPS) return;
    let free = name.slice(0, 40), n = 2;
    while (desktops.some((d) => d.name === free)) free = `${name.slice(0, 36)} ${n++}`;
    desktops.push({ id: `d${desktops.length + 1}`, name: free, workspace: a });
  };
  const spaces = cleanTabs<unknown>(r.spaces, (x) => x ?? null);
  for (const tab of spaces.tabs) add(["Main", "Terminal"].includes(tab.name) ? "My desktop" : tab.name, fromOld(tab.id === spaces.active ? r : tab.workspace));
  if (!r.spaces) add("My desktop", fromOld(r));
  for (const v of Array.isArray(r.views) ? r.views as { name?: unknown }[] : []) if (text(v?.name, 40)) add(v.name as string, fromOld(v));
  return { desktops, recent: r.recent, screens: r.screens, lists: r.lists, watch: r.watch };
}

const CHART_CODE: Record<ChartType, string> = { candles: "GP", footprint: "FPC", liveheat: "HEAT", livescreen: "MDM", tape: "GP" };
const blankCells = (): CellSettings[] => Array.from({ length: 8 }, () => defaultCell({ symbol: "BTC", interval: "5m", source: "binance", days: 20 }));

/** The charts of one saved chart tab as windows of a desktop tab; null when it had none. */
function fromCharts(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;
  const w = cleanWorkspace(raw, blankCells()), open = [...w.tiles, ...w.floats];
  if (!open.length) return null;
  const panels = firstPanels(w.cells[0]!.selection.symbol);
  w.cells.forEach((c, i) => { panels[i] = { ...panel(CHART_CODE[c.chartType], c.selection.symbol, w.link ? "a" : "none", c.selection.interval.toUpperCase()), chart: c }; });
  return { layout: w.layout, tiles: w.tiles, floats: w.floats, panels, full: w.maximized !== null, active: w.maximized ?? reading(w.tiles)[0]?.cell ?? w.floats[w.floats.length - 1]!.cell };
}

/** Before there was one desktop, the charts had tabs of their own: each becomes a saved desktop, beside the terminal's windows. */
function migrateCharts(kept: unknown, charts: unknown, tabs: unknown): Record<string, unknown> {
  const base = upgrade(kept);
  const found = cleanTabs<unknown>(tabs, (raw) => raw ?? null);
  const made = found.tabs.flatMap((t) => { const a = fromCharts(t.id === found.active ? charts : t.workspace); return a ? [{ name: t.name, a }] : []; });
  const desktops = made.map((m, k) => ({ id: `c${k + 1}`, name: m.name === "Main" ? "My desktop" : m.name, workspace: fromOld(m.a) }));
  return { ...base, desktops: [...desktops, ...base.desktops as Desktop[]] };
}

let state: TerminalState | null = null;
const listeners = new Set<() => void>();
const read = (key: string): string | null => { try { return localStorage.getItem(key); } catch { return null; } };
const parsed = (raw: string | null): unknown => { try { return JSON.parse(raw ?? "null"); } catch { return null; } };
export function terminal(): TerminalState {
  if (!state) {
    const raw = read(TERMINAL_KEY), kept = parsed(raw) as { desktops?: unknown; spaces?: unknown } | null;
    if (kept?.desktops) state = cleanTerminal(kept);
    else {
      if (raw !== null && read(BACKUP_KEY) === null) try { localStorage.setItem(BACKUP_KEY, raw); } catch { /* no room: the old entry stays until a change is made */ }
      state = cleanTerminal(kept?.spaces ? upgrade(kept) : migrateCharts(kept, parsed(read(STORAGE_KEY)), parsed(read(TABS_KEY))));
      store(state);
    }
  }
  return state;
}
const windows = (s: Arrangement): Arrangement => ({ floats: s.floats, panels: s.panels, active: s.active, full: s.full });
/** The saved desktops with the one on screen as it is now. */
const desktopsNow = (s: TerminalState): Desktop[] => s.desktops.map((d) => (d.id === s.current ? { ...d, workspace: windows(s) } : d));
function store(s: TerminalState): void {
  const { desktops, kept, recent, lists, screens } = s;
  if (!desktops.length && !recent.length && !Object.keys(kept.charts).length && kept.symbol === "BTC" && read(TERMINAL_KEY) === null
    && JSON.stringify(lists) === JSON.stringify(defaultTerminal().lists) && !screens.length) return;   // a newcomer has nothing to keep yet
  try { localStorage.setItem(TERMINAL_KEY, JSON.stringify({ desktops: desktopsNow(s), kept, recent, lists, screens })); } catch { /* kept until the page closes */ }
}
export function patchTerminal(p: Partial<TerminalState>): void {
  state = { ...terminal(), ...p };
  state = { ...state, desktops: desktopsNow(state) };
  store(state);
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
export const loadSymbol = (i: number, symbol: string): void => patchTerminal({ panels: withSymbol(terminal().panels, i, symbol), kept: { ...terminal().kept, symbol } });

/** A click on a market in a list: linked panels follow. If none could show it, this panel opens its chart. */
export function pickSymbol(i: number, symbol: string): void {
  const s = terminal(), g = s.panels[i]!.group, open = new Set(openCells(s));
  const partner = !s.full && g !== "none" && s.panels.some((p, k) => k !== i && open.has(k) && p.group === g && FN(p.fn).market);
  if (partner) loadSymbol(i, symbol);
  else runIn(i, { symbol, fn: FN("GP"), arg: "" });
}

export function setChart(i: number, chart: unknown): void {
  const s = terminal(), fn = s.panels[i]!.fn;
  patchTerminal({ panels: s.panels.map((p, k) => (k === i ? { ...p, chart } : p)), ...(CHART_FNS.includes(fn) ? { kept: { ...s.kept, charts: { ...s.kept.charts, [fn]: chart } } } : {}) });
}
export const setPage = (i: number, to: Partial<Page>): void => change(i, (p) => turn(p, { ...here(p), ...to }));

/** Writes out what the page shows, without a step back: "STRADDLE" becomes its strikes. */
export const replaceArg = (i: number, arg: string): void => change(i, (p) => ({ ...p, arg }));

export const openCells = (s: Pick<Arrangement, "floats">): number[] => s.floats.map((t) => t.cell).sort((a, b) => a - b);
export const CHART_FNS = ["GP", "FPC", "HEAT", "MDM"];
/** The chart window that the Academy plays in and that keeps the plain element ids: the first one. */
export const primaryChart = (s: TerminalState): number | null => openCells(s).find((i) => CHART_FNS.includes(s.panels[i]!.fn)) ?? null;

/** Panel `i` gets a window, if it has none and there is room. */
function ensure(i: number): boolean {
  const s = terminal();
  if (s.floats.some((f) => f.cell === i)) return true;
  if (s.floats.length >= MAX_WINDOWS) return false;
  patchTerminal({ floats: [...s.floats, { cell: i, ...placeNew(s.floats, false) }], active: i, full: false });
  return true;
}

/** Runs a command in panel `i`. A market alone keeps the function if it shows one market, else opens the description. */
export function runIn(i: number, c: Command): void {
  if (!ensure(i)) return;
  const s = terminal(), old = s.panels[i]!, moved = c.symbol ? withSymbol(s.panels, i, c.symbol) : s.panels;
  const fn = c.fn ?? (FN(old.fn).market ? FN(old.fn) : FN("DES"));
  const to: Page = { fn: fn.code, arg: c.fn ? c.arg : moved[i]!.arg, symbol: moved[i]!.symbol };
  // From the old page straight to the new one: market and function changed together are one step back.
  patchTerminal({ active: i, panels: moved.map((p, k) => (k === i ? turn(old, to) : p)), ...(c.symbol ? { kept: { ...s.kept, symbol: c.symbol } } : {}) });
}

/** A lesson opens a page: on Main, so that no saved desktop changes, and shown alone. The same page again is not a step for "back". */
export function showAlone(c: Command): void {
  openDesktop(MAIN);
  const s = terminal(), open = openCells(s), front = open.includes(s.active) ? s.panels[s.active]! : null;
  if (c.fn && (!front || front.fn !== c.fn.code)) {
    const have = open.find((i) => s.panels[i]!.fn === c.fn!.code);
    if (have !== undefined) restorePanel(have);
    // With every window taken, the lesson uses one that shows a page rather than a chart.
    else if (openWindow(c.fn.code, "", c.symbol ?? undefined) === null) restorePanel([...open].reverse().find((i) => !CHART_FNS.includes(s.panels[i]!.fn)) ?? s.active);
  }
  const t = terminal(), now = t.panels[t.active]!;
  if (now.fn !== c.fn?.code || now.arg !== c.arg || (c.symbol && now.symbol !== c.symbol)) runIn(t.active, c);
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
 * A new window in the middle of the desktop, linked to nothing, with the market in front unless another is given. A new
 * chart takes over the look of the chart in front, or of the last one used. Returns its number, or null when six are open.
 */
export function openWindow(fn: string, arg = "", symbol?: string): number | null {
  const s = terminal(), open = openCells(s);
  if (open.length >= MAX_WINDOWS) return null;
  const free = s.panels.findIndex((_, i) => !open.includes(i)), front = open.includes(s.active) ? s.panels[s.active]! : null, market = symbol ?? front?.symbol ?? s.kept.symbol;
  const chart = !CHART_FNS.includes(fn) ? undefined : front && CHART_FNS.includes(front.fn) && front.chart ? front.chart : s.kept.charts[fn];
  patchTerminal({ full: false, active: free, floats: [...s.floats, { cell: free, ...placeNew(s.floats, !!FN(fn).tab) }],
    panels: s.panels.map((p, i) => (i === free ? { ...panel(fn, market, "none", arg), ...(chart ? { chart } : {}) } : p)), ...(symbol ? { kept: { ...s.kept, symbol } } : {}) });
  return free;
}
/** Runs a command: in a window of its own when `fresh`, else in the window in front. Returns what stands in the way, or null. */
export function place(c: Command, fresh: boolean): string | null {
  if (isTool(c.fn?.tab)) return openTool(c.fn!.tab as ToolId, c.fn!.code);
  const s = terminal(), now = openCells(s).includes(s.active) ? s.panels[s.active]! : null;
  if (!c.fn) {
    // A coin alone: the window in front changes its coin; a page without one gets a description beside it.
    if (now && FN(now.fn).market) runIn(s.active, c);
    else if (openWindow(now ? "DES" : "GP", "", c.symbol ?? undefined) === null) return FULL;
    return null;
  }
  // A help window is used up by the next command.
  if (now && (!fresh || now.fn === "HELP")) { runIn(s.active, c); return null; }
  return openWindow(c.fn.code, c.arg, c.symbol ?? undefined) === null ? FULL : null;
}
/** A tool has one window: it is brought to the front, or opened. */
export function openTool(tool: ToolId, code?: string): string | null {
  const have = openCells(terminal()).find((i) => FN(terminal().panels[i]!.fn).tab === tool);
  if (have !== undefined) {
    restorePanel(have);
    // Another part of the same tool keeps its window.
    if (code) patchTerminal({ panels: terminal().panels.map((p, i) => (i === have ? { ...p, fn: code } : p)) });
    return null;
  }
  return openWindow(code ?? FUNCTION_OF[tool]) === null ? FULL : null;
}
const FUNCTION_OF: Record<ToolId, string> = { news: "NEWS", research: "SIG", builder: "BLD", backtest: "BTST", optimize: "OPT", robustness: "ROB", portfolio: "PORT" };
/** A page asks for a tool while six windows are open: the window in front turns into it, and its back arrow returns. */
export function turnTo(tool: ToolId): void {
  if (openTool(tool) !== null) runIn(terminal().active, { fn: FN(FUNCTION_OF[tool]), arg: "", symbol: null });
}

/** A lesson shows a tool, like showAlone: on Main, alone; with six windows open it takes one that shows a page, not a chart. */
export function showTool(tool: ToolId): void {
  openDesktop(MAIN);
  const s = terminal(), open = openCells(s);
  if (open.length >= MAX_WINDOWS && !open.some((i) => FN(s.panels[i]!.fn).tab === tool)) restorePanel([...open].reverse().find((i) => !CHART_FNS.includes(s.panels[i]!.fn)) ?? s.active);
  turnTo(tool);
  patchTerminal({ full: true });
}

/** The tools whose windows are in sight, the one in front first. */
export function shownTools(s: TerminalState = terminal()): string {
  const seen = openCells(s).filter((i) => !s.full || i === s.active).sort((a, b) => Number(b === s.active) - Number(a === s.active));
  return seen.map((i) => FN(s.panels[i]!.fn).tab).filter(isTool).join();
}
export const frontTool = (s: TerminalState = terminal()): ToolId | null => {
  const tab = openCells(s).includes(s.active) ? FN(s.panels[s.active]!.fn).tab : undefined;
  return isTool(tab) ? tab : null;
};

/** Brings a window to the front. */
export function restorePanel(i: number): void {
  const s = terminal();
  patchTerminal({ floats: raise(s.floats, i), active: i });
}
export function setGroup(i: number, group: Group): void {
  // Joining a colour takes over its market, so that linked panels always agree.
  const mate = group === "none" ? undefined : terminal().panels.find((p, k) => k !== i && p.group === group);
  change(i, (p) => ({ ...(mate ? turn(p, { ...here(p), symbol: mate.symbol }) : p), group }));
}
export const setActive = (i: number): void => { if (terminal().active !== i) patchTerminal({ active: i }); };
/** Closes a window; closing the last one leaves the empty desktop. */
export function closePanel(i: number): void {
  const s = terminal(), floats = s.floats.filter((f) => f.cell !== i);
  patchTerminal({ full: false, floats, active: s.active === i ? floats[floats.length - 1]?.cell ?? i : s.active });
}

/** Shows another desktop. Main keeps its windows until the page is loaded again. */
export function openDesktop(id: string): void {
  const s = terminal();
  if (id === s.current) return;
  const next = id === MAIN ? s.main : s.desktops.find((d) => d.id === id)?.workspace;
  if (!next) return;
  patchTerminal({ ...(s.current === MAIN ? { main: windows(s) } : {}), desktops: desktopsNow(s), ...next, current: id });
}
/** Keeps what is on screen as a desktop with this name; one of the same name is replaced. Windows saved from Main move there. */
export function saveAsDesktop(name: string): void {
  const n = name.trim().slice(0, 40).trim(), s = terminal();
  if (!n || n.toLowerCase() === "main") return;
  const have = s.desktops.find((d) => d.name.toLowerCase() === n.toLowerCase());
  if (!have && s.desktops.length >= MAX_DESKTOPS) return;
  const id = have?.id ?? `d${Date.now().toString(36)}`, desktop = { id, name: n, workspace: windows(s) };
  patchTerminal({ current: id, desktops: have ? desktopsNow(s).map((d) => (d.id === id ? desktop : d)) : [...desktopsNow(s), desktop],
    ...(s.current === MAIN ? { main: empty(s.kept.symbol) } : {}) });
}
export function renameDesktop(id: string, name: string): void {
  const n = name.trim().slice(0, 40).trim();
  if (n && n.toLowerCase() !== "main") patchTerminal({ desktops: terminal().desktops.map((d) => (d.id === id ? { ...d, name: n } : d)) });
}
export function deleteDesktop(id: string): void {
  if (id === MAIN) return;
  if (terminal().current === id) openDesktop(MAIN);
  patchTerminal({ desktops: terminal().desktops.filter((d) => d.id !== id) });
}
/** One of the ready-made desktops: made for the coin in front the first time, afterwards as it was left. */
export function openReady(deskId: string): void {
  const d = DESKS.find((x) => x.id === deskId), s = terminal(), id = `ready-${deskId}`;
  if (!d) return;
  if (!s.desktops.some((x) => x.id === id)) {
    const front = openCells(s).includes(s.active) ? s.panels[s.active]!.symbol : s.kept.symbol, symbol = marketFor(d, front), rest = firstPanels(symbol);
    const floats = tilesOf(presetById(d.layout).tree).map((t) => ({ ...t }));
    const workspace: Arrangement = { floats, panels: rest.map((p, k) => { const x = d.pages[k]; return x ? panel(x[0], symbol, "a", x[1]) : p; }), active: 0, full: false };
    patchTerminal({ desktops: [...desktopsNow(s), { id, name: d.name, workspace }] });
  }
  openDesktop(id);
}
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
