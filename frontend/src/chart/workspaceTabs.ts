/**
 * Desktop tabs (D-173, D-180 onwards): several named arrangements of windows. The tab on screen lives in the store that
 * uses this; the others wait here. `clean` checks a saved arrangement and gives an empty one for nothing. TABS_KEY holds
 * the chart tabs from before the desktop, which are read once when they are taken over.
 */
import { moved } from "../reorder";

export const TABS_KEY = "chart.tabs.v1";
export const MAX_TABS = 16, NAME_MAX = 24;
/** Closed tabs that can be brought back. */
const CLOSED_KEPT = 5;

export interface TabEntry<W> { id: string; name: string; workspace?: W }
export interface TabsState<W> { v: 1; active: string; tabs: TabEntry<W>[]; closed: TabEntry<W>[] }
export interface Switched<W> { state: TabsState<W>; ws: W }
export type Clean<W> = (raw: unknown) => W;

const tidy = (name: unknown): string => (typeof name === "string" ? name.replace(/\s+/g, " ").trim().slice(0, NAME_MAX) : "");

const freeId = <W,>(state: TabsState<W>): string => {
  const used = new Set([...state.tabs, ...state.closed].map((t) => t.id));
  let n = 1;
  while (used.has(`t${n}`)) n++;
  return `t${n}`;
};

const freeName = <W,>(state: TabsState<W>): string => {
  const used = new Set(state.tabs.map((t) => t.name));
  let n = 2;
  while (used.has(`Tab ${n}`)) n++;
  return `Tab ${n}`;
};

export function cleanTabs<W>(raw: unknown, clean: Clean<W>): TabsState<W> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<TabsState<W>>;
  const seen = new Set<string>();
  const entries = (list: unknown, max: number): TabEntry<W>[] => (Array.isArray(list) ? list : []).flatMap((x) => {
    const e = (x ?? {}) as Partial<TabEntry<W>>, name = tidy(e.name);
    if (typeof e.id !== "string" || !name || seen.has(e.id)) return [];
    seen.add(e.id);
    return [{ id: e.id, name, ...(e.workspace ? { workspace: clean(e.workspace) } : {}) }];
  }).slice(0, max);
  const tabs = entries(r.tabs, MAX_TABS), closed = entries(r.closed, CLOSED_KEPT);
  if (!tabs.length) tabs.push({ id: "t0", name: "Main" });
  const active = tabs.some((t) => t.id === r.active) ? r.active! : tabs[0]!.id;
  return { v: 1, active, tabs, closed };
}

/** The tab on screen is put away with its charts `current`. */
const putAway = <W,>(state: TabsState<W>, current: W): TabEntry<W>[] => state.tabs.map((t) => (t.id === state.active ? { ...t, workspace: current } : t));
/** Shows `id`: its charts move out of the list and onto the screen. */
function show<W>(state: TabsState<W>, tabs: TabEntry<W>[], id: string, fallback: W): Switched<W> {
  const target = tabs.find((t) => t.id === id)!;
  return { state: { ...state, active: id, tabs: tabs.map((t) => (t.id === id ? { id: t.id, name: t.name } : t)) }, ws: target.workspace ?? fallback };
}

export function switchTab<W>(state: TabsState<W>, id: string, current: W, clean: Clean<W>): Switched<W> {
  if (id === state.active || !state.tabs.some((t) => t.id === id)) return { state, ws: current };
  return show(state, putAway(state, current), id, clean(null));
}

/** A new tab with the charts `fresh`, after the one on screen. */
export function addTab<W>(state: TabsState<W>, current: W, fresh: W, name = freeName(state)): Switched<W> {
  if (state.tabs.length >= MAX_TABS) return { state, ws: current };
  const id = freeId(state), tabs = putAway(state, current);
  tabs.splice(tabs.findIndex((t) => t.id === state.active) + 1, 0, { id, name, workspace: fresh });
  return show(state, tabs, id, fresh);
}

export function duplicateTab<W>(state: TabsState<W>, id: string, current: W, clean: Clean<W>): Switched<W> {
  const from = state.tabs.find((t) => t.id === id);
  if (!from) return { state, ws: current };
  const windows = id === state.active ? current : from.workspace ?? clean(null);
  return addTab(state, current, clean(JSON.parse(JSON.stringify(windows))), tidy(`${from.name} copy`));
}

export function closeTab<W>(state: TabsState<W>, id: string, current: W, clean: Clean<W>): Switched<W> {
  const at = state.tabs.findIndex((t) => t.id === id);
  if (state.tabs.length < 2 || at < 0) return { state, ws: current };
  const gone = state.tabs[at]!, kept: TabEntry<W> = { id: gone.id, name: gone.name, workspace: id === state.active ? current : gone.workspace ?? clean(null) };
  const closed = [kept, ...state.closed].slice(0, CLOSED_KEPT), tabs = state.tabs.filter((t) => t.id !== id);
  if (id !== state.active) return { state: { ...state, tabs, closed }, ws: current };
  return show({ ...state, closed }, tabs, tabs[Math.min(at, tabs.length - 1)]!.id, clean(null));
}

/** Brings back the tab closed last. */
export function reopenTab<W>(state: TabsState<W>, current: W, clean: Clean<W>): Switched<W> {
  const [last, ...closed] = state.closed;
  if (!last || state.tabs.length >= MAX_TABS) return { state, ws: current };
  const tabs = [...putAway(state, current), last];
  return show({ ...state, closed }, tabs, last.id, clean(null));
}

export function renameTab<W>(state: TabsState<W>, id: string, name: string): TabsState<W> {
  const next = tidy(name);
  return next ? { ...state, tabs: state.tabs.map((t) => (t.id === id ? { ...t, name: next } : t)) } : state;
}

export function moveTab<W>(state: TabsState<W>, id: string, to: number): TabsState<W> {
  const from = state.tabs.findIndex((t) => t.id === id);
  return from < 0 ? state : { ...state, tabs: moved(state.tabs, from, to) };
}
