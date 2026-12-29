/**
 * The terminal's state (D-123): up to twelve panels in a free arrangement (D-130), each with a market, a function and a colour. Panels with the
 * same colour share their market. Used by the command line (on every tab) and the Terminal tab; kept in this browser.
 */
import { CUSTOM, MAX_PANELS, presetById, savedTiles } from "../chart/layouts";
import { addTile, evenTiles, reading, removeTile, tilesOf, type Tile } from "../chart/tiles";
import type { Command } from "./command";
import { DESKS, marketFor, type Desk } from "./desks";
import { FN, findFn } from "./functions";
import { cleanFloats, dock, openFloat, undock, type Float } from "../chart/windows";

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
export interface View { name: string; layout: string; tiles: Tile[]; floats?: Float[]; panels: Panel[] }
type Arrangement = Omit<View, "name">;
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
  views: View[];
  /** What was open before another view was chosen. */
  before: Arrangement | null;
  recent: string[];
  lists: WatchList[];
  screens: SavedScreen[];
}

const KEEP = 20, MAX_WATCH = 60, MAX_VIEWS = 12, MAX_LISTS = 12, MAX_SCREENS = 20;
const panel = (fn: string, symbol: string, group: Group, arg = ""): Panel => ({ fn, arg, symbol, group, back: [], forward: [] });
export const defaultTerminal = (): TerminalState => ({ layout: "4", tiles: tilesOf(presetById("4").tree), floats: [], active: 1, full: false, views: [], before: null, recent: [], screens: [],
  panels: [panel("W", "BTC", "a"), panel("GP", "BTC", "a", "5M"), panel("DES", "BTC", "a"), panel("N", "BTC", "a"), panel("MOST", "BTC", "a"), panel("ECO", "BTC", "a"),
    ...Array.from({ length: MAX_PANELS - 6 }, () => panel("HELP", "BTC", "a"))],
  lists: [{ name: "My list", coins: ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "LINK", "AVAX", "SUI"] }] });

const text = (v: unknown, max: number): string | null => (typeof v === "string" && v.length > 0 && v.length <= max ? v : null);
const symbolOf = (v: unknown): string | null => (typeof v === "string" && /^[\p{L}\p{N}_]{1,24}$/u.test(v) ? v : null);
const page = (raw: unknown): Page | null => {
  const r = (raw ?? {}) as Partial<Page>, f = typeof r.fn === "string" ? findFn(r.fn) : undefined, symbol = symbolOf(r.symbol);
  return f && !f.tab && symbol ? { fn: f.code, arg: text(r.arg, 240) ?? "", symbol } : null;
};
function cleanPanels(raw: unknown): Panel[] {
  const list = Array.isArray(raw) ? raw : [];
  return defaultTerminal().panels.map((d, i) => {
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
const arrangement = (v: Partial<Arrangement>): Arrangement => {
  const s = savedTiles(v, "4", MAX_PANELS);
  return { ...s, floats: floatsOf(v, s.tiles), panels: cleanPanels(v.panels) };
};

/** Accepts only known values: an old or edited entry cannot break the page. */
export function cleanTerminal(raw: unknown): TerminalState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<TerminalState>, d = defaultTerminal();
  const { layout, tiles } = savedTiles(r, d.layout, MAX_PANELS), floats = floatsOf(r, tiles), open = (n: unknown) => [...tiles, ...floats].some((t) => t.cell === n);
  return {
    layout, tiles, floats, panels: cleanPanels(r.panels), full: r.full === true,
    active: open(r.active) ? r.active! : open(d.active) ? d.active : tiles[0]?.cell ?? floats[0]?.cell ?? d.active,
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
export function terminal(): TerminalState {
  if (!state) {
    let kept: unknown = null;
    try { kept = JSON.parse(localStorage.getItem(TERMINAL_KEY) ?? "null"); } catch { /* unreadable: start as new */ }
    // A new installation starts on the empty screen (D-177); a saved arrangement comes back as it was.
    state = kept ? cleanTerminal(kept) : { ...cleanTerminal(null), layout: CUSTOM, tiles: [], floats: [] };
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
  const s = terminal(), g = s.panels[i]!.group, open = new Set([...s.tiles, ...s.floats].map((t) => t.cell));
  const partner = !s.full && g !== "none" && s.panels.some((p, k) => k !== i && open.has(k) && p.group === g && FN(p.fn).market);
  if (partner) loadSymbol(i, symbol);
  else runIn(i, { symbol, fn: FN("GP"), arg: "" });
}

export const setChart = (i: number, chart: unknown): void => change(i, (p) => ({ ...p, chart }));
export const setPage = (i: number, to: Partial<Page>): void => change(i, (p) => turn(p, { ...here(p), ...to }));

/** Writes out what the page shows, without a step back: "STRADDLE" becomes its strikes. */
export const replaceArg = (i: number, arg: string): void => change(i, (p) => ({ ...p, arg }));

/** On the empty screen, whatever is asked for gets panel `i` to show it in. */
const ensure = (i: number): void => { const s = terminal(); if (!s.tiles.length && !s.floats.length) patchTerminal({ layout: CUSTOM, floats: openFloat([], i), active: i, full: false }); };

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

export function setGroup(i: number, group: Group): void {
  // Joining a colour takes over its market, so that linked panels always agree.
  const mate = group === "none" ? undefined : terminal().panels.find((p, k) => k !== i && p.group === group);
  change(i, (p) => ({ ...(mate ? turn(p, { ...here(p), symbol: mate.symbol }) : p), group }));
}
export const setActive = (i: number): void => { if (terminal().active !== i) patchTerminal({ active: i }); };
export function setLayout(id: string): void {
  const { tree, cells } = presetById(id);
  patchTerminal({ layout: id, tiles: tilesOf(tree), floats: [], full: false, active: Math.min(terminal().active, cells - 1) });
}
/** Every panel the same size: a starting layout as it was, an own arrangement in rows. */
export function evenPanels(): void {
  const { layout, tiles } = terminal();
  patchTerminal({ full: false, tiles: layout === CUSTOM ? evenTiles(reading(tiles).map((t) => t.cell)) : tilesOf(presetById(layout).tree) });
}
/** Opens a panel next to the active one, with the list of functions to choose from. It joins the active panel's market and colour. */
export function addPanel(ratio: number): void {
  const s = terminal(), free = s.panels.findIndex((_, i) => ![...s.tiles, ...s.floats].some((t) => t.cell === i)), now = s.panels[s.active]!;
  if (free < 0) return;
  // Floating while windows float or nothing is docked; otherwise into the tiled area, beside the panel in use.
  const floating = !s.tiles.length || s.floats.length > 0, beside = s.tiles.some((t) => t.cell === s.active) ? s.active : s.tiles[0]?.cell ?? 0;
  patchTerminal({ layout: CUSTOM, full: false, active: free, ...(floating ? { floats: openFloat(s.floats, free) } : { tiles: addTile(s.tiles, beside, free, ratio) }),
    panels: s.panels.map((p, i) => (i === free ? panel("HELP", now.symbol, now.group) : p)) });
}
/** Docks a floating panel into the tiled area, or lets a docked one float. */
export function floatPanel(i: number, ratio: number): void {
  const s = terminal();
  patchTerminal({ layout: CUSTOM, full: false, active: i, ...(s.floats.some((f) => f.cell === i) ? dock(s.tiles, s.floats, i, ratio) : undock(s.tiles, s.floats, i)) });
}
/** Closes a panel; its neighbours fill the space. Closing the last one leaves the empty screen. */
export function closePanel(i: number): void {
  const s = terminal();
  const tiles = !s.tiles.some((t) => t.cell === i) ? s.tiles : s.tiles.length > 1 ? removeTile(s.tiles, i) : [], floats = s.floats.filter((f) => f.cell !== i);
  patchTerminal({ layout: CUSTOM, full: false, tiles, floats, active: s.active === i ? floats[floats.length - 1]?.cell ?? reading(tiles)[0]?.cell ?? i : s.active });
}
export function saveView(name: string): void {
  const s = terminal(), n = name.trim().slice(0, 40);
  if (!n) return;
  const v: View = { name: n, layout: s.layout, tiles: s.tiles, floats: s.floats, panels: s.panels.map((p) => ({ ...p, back: [], forward: [] })) };
  patchTerminal({ views: [v, ...s.views.filter((x) => x.name !== n)].slice(0, MAX_VIEWS) });
}
const tilesFor = (d: Desk): Tile[] => tilesOf(presetById(d.layout).tree);
/** A ready-made desk with its own pages in their places; what the pages show does not matter. */
const isDesk = (s: Arrangement): boolean => !s.floats?.length && DESKS.some((d) => JSON.stringify(s.tiles) === JSON.stringify(tilesFor(d)) && d.pages.every(([fn], k) => s.panels[k]!.fn === fn));
/** Going from desk to desk keeps what was there before the first one: that is the user's own work. `swap`: going back, which can itself be taken back. */
function arrange(v: Arrangement, swap = false): void {
  const s = terminal(), now = { layout: s.layout, tiles: s.tiles, floats: s.floats, panels: s.panels.map((p) => ({ ...p, back: [], forward: [] })) };
  patchTerminal({ layout: v.layout, tiles: v.tiles, floats: v.floats ?? [], panels: v.panels, active: reading(v.tiles)[0]?.cell ?? v.floats?.[0]?.cell ?? s.active, full: false, before: swap || !s.before || !isDesk(s) ? now : s.before });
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
