/**
 * The terminal's state (D-123): up to four panels, each with a market, a function and a colour. Panels with the
 * same colour share their market. Used by the command line (on every tab) and the Terminal tab; kept in this browser.
 */
import { presetById } from "../chart/layouts";
import type { Command } from "./command";
import { FN, findFn } from "./functions";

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
export interface View { name: string; layout: string; sizes: Record<string, number[]>; panels: Panel[] }
/** A named list of markets. */
export interface WatchList { name: string; coins: string[] }
/** A saved question to the screener (EQS). */
export interface SavedScreen { name: string; arg: string }
export interface TerminalState {
  layout: string;
  sizes: Record<string, number[]>;
  panels: Panel[];
  active: number;
  /** The active panel is shown alone. */
  full: boolean;
  views: View[];
  recent: string[];
  lists: WatchList[];
  screens: SavedScreen[];
}

const KEEP = 20, MAX_WATCH = 60, MAX_VIEWS = 12, MAX_LISTS = 12, MAX_SCREENS = 20;
const panel = (fn: string, symbol: string, group: Group, arg = ""): Panel => ({ fn, arg, symbol, group, back: [], forward: [] });
export const defaultTerminal = (): TerminalState => ({ layout: "4", sizes: {}, active: 1, full: false, views: [], recent: [], screens: [],
  panels: [panel("W", "BTC", "a"), panel("GP", "BTC", "a", "5M"), panel("DES", "BTC", "a"), panel("N", "BTC", "a")],
  lists: [{ name: "My list", coins: ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "LINK", "AVAX", "SUI"] }] });

const text = (v: unknown, max: number): string | null => (typeof v === "string" && v.length > 0 && v.length <= max ? v : null);
const symbolOf = (v: unknown): string | null => (typeof v === "string" && /^[\p{L}\p{N}_]{1,24}$/u.test(v) ? v : null);
const page = (raw: unknown): Page | null => {
  const r = (raw ?? {}) as Partial<Page>, f = typeof r.fn === "string" ? findFn(r.fn) : undefined, symbol = symbolOf(r.symbol);
  return f && !f.tab && symbol ? { fn: f.code, arg: text(r.arg, 240) ?? "", symbol } : null;
};
const cleanSizes = (raw: unknown): Record<string, number[]> => Object.fromEntries(Object.entries(raw && typeof raw === "object" ? raw : {})
  .filter((e): e is [string, number[]] => Array.isArray(e[1]) && e[1].every((x) => typeof x === "number" && Number.isFinite(x))));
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

/** Accepts only known values: an old or edited entry cannot break the page. */
export function cleanTerminal(raw: unknown): TerminalState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<TerminalState>, d = defaultTerminal();
  const layout = typeof r.layout === "string" ? presetById(r.layout).id : d.layout;
  return {
    layout, sizes: cleanSizes(r.sizes), panels: cleanPanels(r.panels), full: r.full === true,
    active: Number.isInteger(r.active) && r.active! >= 0 && r.active! < presetById(layout).cells ? r.active! : Math.min(d.active, presetById(layout).cells - 1),
    views: (Array.isArray(r.views) ? r.views : []).filter((v): v is View => !!v && !!text(v.name, 40) && typeof v.layout === "string").slice(0, MAX_VIEWS)
      .map((v) => ({ name: v.name, layout: presetById(v.layout).id, sizes: cleanSizes(v.sizes), panels: cleanPanels(v.panels) })),
    recent: (Array.isArray(r.recent) ? r.recent : []).filter((x): x is string => !!text(x, 80)).slice(0, KEEP),
    screens: (Array.isArray(r.screens) ? r.screens : []).filter((x): x is SavedScreen => !!x && !!text(x.name, 40) && !!text(x.arg, 240)).slice(0, MAX_SCREENS).map((x) => ({ name: x.name, arg: x.arg })),
    lists: cleanLists(r.lists, (r as { watch?: unknown }).watch),
  };
}

let state: TerminalState | null = null;
const listeners = new Set<() => void>();
export function terminal(): TerminalState {
  if (!state) {
    try { state = cleanTerminal(JSON.parse(localStorage.getItem(TERMINAL_KEY) ?? "null")); } catch { state = cleanTerminal(null); }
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
  const s = terminal(), g = s.panels[i]!.group, shown = presetById(s.layout).cells;
  const partner = !s.full && g !== "none" && s.panels.some((p, k) => k !== i && k < shown && p.group === g && FN(p.fn).market);
  if (partner) loadSymbol(i, symbol);
  else runIn(i, { symbol, fn: FN("GP"), arg: "" });
}

export const setChart = (i: number, chart: unknown): void => change(i, (p) => ({ ...p, chart }));
export const setPage = (i: number, to: Partial<Page>): void => change(i, (p) => turn(p, { ...here(p), ...to }));

/** Writes out what the page shows, without a step back: "STRADDLE" becomes its strikes. */
export const replaceArg = (i: number, arg: string): void => change(i, (p) => ({ ...p, arg }));

/** Runs a command in panel `i`. A market alone keeps the function if it shows one market, else opens the description. */
export function runIn(i: number, c: Command): void {
  const s = terminal(), old = s.panels[i]!, moved = c.symbol ? withSymbol(s.panels, i, c.symbol) : s.panels;
  const fn = c.fn ?? (FN(old.fn).market ? FN(old.fn) : FN("DES"));
  const to: Page = { fn: fn.code, arg: c.fn ? c.arg : moved[i]!.arg, symbol: moved[i]!.symbol };
  // From the old page straight to the new one: market and function changed together are one step back.
  patchTerminal({ active: i, panels: moved.map((p, k) => (k === i ? turn(old, to) : p)) });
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
  patchTerminal({ layout: id, full: false, active: Math.min(terminal().active, presetById(id).cells - 1) });
}
export function saveView(name: string): void {
  const s = terminal(), n = name.trim().slice(0, 40);
  if (!n) return;
  const v: View = { name: n, layout: s.layout, sizes: s.sizes, panels: s.panels.map((p) => ({ ...p, back: [], forward: [] })) };
  patchTerminal({ views: [v, ...s.views.filter((x) => x.name !== n)].slice(0, MAX_VIEWS) });
}
export function openView(name: string): void {
  const v = terminal().views.find((x) => x.name === name);
  if (v) patchTerminal({ layout: v.layout, sizes: v.sizes, panels: v.panels, active: 0, full: false });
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
