/**
 * Chart tabs (D-173): several named arrangements of charts. The tab on screen lives in `chart.workspace.v1` as before;
 * the others wait here, so saved charts from before load unchanged and nothing is stored twice.
 */
import { moved } from "../reorder";
import { cleanWorkspace, type CellSettings, type Workspace } from "./layouts";

export const TABS_KEY = "chart.tabs.v1";
export const MAX_TABS = 12, NAME_MAX = 24;
/** Closed tabs that can be brought back. */
const CLOSED_KEPT = 5;

export interface ChartTabEntry { id: string; name: string; workspace?: Workspace }
export interface TabsState { v: 1; active: string; tabs: ChartTabEntry[]; closed: ChartTabEntry[] }
export interface Switched { state: TabsState; ws: Workspace }

const tidy = (name: unknown): string => (typeof name === "string" ? name.replace(/\s+/g, " ").trim().slice(0, NAME_MAX) : "");

const freeId = (state: TabsState): string => {
  const used = new Set([...state.tabs, ...state.closed].map((t) => t.id));
  let n = 1;
  while (used.has(`t${n}`)) n++;
  return `t${n}`;
};

const freeName = (state: TabsState): string => {
  const used = new Set(state.tabs.map((t) => t.name));
  let n = 2;
  while (used.has(`Tab ${n}`)) n++;
  return `Tab ${n}`;
};

export function cleanTabs(raw: unknown, defaults: CellSettings[]): TabsState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<TabsState>;
  const seen = new Set<string>();
  const entries = (list: unknown, max: number): ChartTabEntry[] => (Array.isArray(list) ? list : []).flatMap((x) => {
    const e = (x ?? {}) as Partial<ChartTabEntry>, name = tidy(e.name);
    if (typeof e.id !== "string" || !name || seen.has(e.id)) return [];
    seen.add(e.id);
    return [{ id: e.id, name, ...(e.workspace ? { workspace: cleanWorkspace(e.workspace, defaults) } : {}) }];
  }).slice(0, max);
  const tabs = entries(r.tabs, MAX_TABS), closed = entries(r.closed, CLOSED_KEPT);
  if (!tabs.length) tabs.push({ id: "t0", name: "Main" });
  const active = tabs.some((t) => t.id === r.active) ? r.active! : tabs[0]!.id;
  return { v: 1, active, tabs, closed };
}

/** The tab on screen is put away with its charts `current`. */
const putAway = (state: TabsState, current: Workspace): ChartTabEntry[] => state.tabs.map((t) => (t.id === state.active ? { ...t, workspace: current } : t));
/** Shows `id`: its charts move out of the list and onto the screen. */
function show(state: TabsState, tabs: ChartTabEntry[], id: string, fallback: Workspace): Switched {
  const target = tabs.find((t) => t.id === id)!;
  return { state: { ...state, active: id, tabs: tabs.map((t) => (t.id === id ? { id: t.id, name: t.name } : t)) }, ws: target.workspace ?? fallback };
}

export function switchTab(state: TabsState, id: string, current: Workspace, defaults: CellSettings[]): Switched {
  if (id === state.active || !state.tabs.some((t) => t.id === id)) return { state, ws: current };
  return show(state, putAway(state, current), id, cleanWorkspace(null, defaults));
}

/** A new tab with the charts `fresh`, after the one on screen. */
export function addTab(state: TabsState, current: Workspace, fresh: Workspace, name = freeName(state)): Switched {
  if (state.tabs.length >= MAX_TABS) return { state, ws: current };
  const id = freeId(state), tabs = putAway(state, current);
  tabs.splice(tabs.findIndex((t) => t.id === state.active) + 1, 0, { id, name, workspace: fresh });
  return show(state, tabs, id, fresh);
}

export function duplicateTab(state: TabsState, id: string, current: Workspace, defaults: CellSettings[]): Switched {
  const from = state.tabs.find((t) => t.id === id);
  if (!from) return { state, ws: current };
  const charts = id === state.active ? current : from.workspace ?? cleanWorkspace(null, defaults);
  return addTab(state, current, cleanWorkspace(JSON.parse(JSON.stringify(charts)), defaults), tidy(`${from.name} copy`));
}

export function closeTab(state: TabsState, id: string, current: Workspace, defaults: CellSettings[]): Switched {
  const at = state.tabs.findIndex((t) => t.id === id);
  if (state.tabs.length < 2 || at < 0) return { state, ws: current };
  const gone = state.tabs[at]!, kept: ChartTabEntry = { id: gone.id, name: gone.name, workspace: id === state.active ? current : gone.workspace ?? cleanWorkspace(null, defaults) };
  const closed = [kept, ...state.closed].slice(0, CLOSED_KEPT), tabs = state.tabs.filter((t) => t.id !== id);
  if (id !== state.active) return { state: { ...state, tabs, closed }, ws: current };
  return show({ ...state, closed }, tabs, tabs[Math.min(at, tabs.length - 1)]!.id, cleanWorkspace(null, defaults));
}

/** Brings back the tab closed last. */
export function reopenTab(state: TabsState, current: Workspace, defaults: CellSettings[]): Switched {
  const [last, ...closed] = state.closed;
  if (!last || state.tabs.length >= MAX_TABS) return { state, ws: current };
  const tabs = [...putAway(state, current), last];
  return show({ ...state, closed }, tabs, last.id, cleanWorkspace(null, defaults));
}

export function renameTab(state: TabsState, id: string, name: string): TabsState {
  const next = tidy(name);
  return next ? { ...state, tabs: state.tabs.map((t) => (t.id === id ? { ...t, name: next } : t)) } : state;
}

export function moveTab(state: TabsState, id: string, to: number): TabsState {
  const from = state.tabs.findIndex((t) => t.id === id);
  return from < 0 ? state : { ...state, tabs: moved(state.tabs, from, to) };
}

export function loadTabs(defaults: CellSettings[]): TabsState {
  try {
    const text = window.localStorage.getItem(TABS_KEY);
    return cleanTabs(text ? JSON.parse(text) : null, defaults);
  } catch {
    return cleanTabs(null, defaults);
  }
}

export function saveTabs(state: TabsState): void {
  try {
    window.localStorage.setItem(TABS_KEY, JSON.stringify(state));
  } catch {
    // private window or storage blocked: the tabs simply are not remembered
  }
}
