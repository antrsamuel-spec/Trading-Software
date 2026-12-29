import { describe, expect, it } from "vitest";

import { defaultCell, cleanWorkspace, type Workspace } from "./chart/layouts";
import { addTab, cleanTabs, closeTab, duplicateTab, MAX_TABS, moveTab, renameTab, reopenTab, switchTab } from "./chart/workspaceTabs";
import { moved, ordered } from "./reorder";

const defaults = Array.from({ length: 8 }, () => defaultCell({ symbol: "BTC", interval: "5m", source: "x", days: 5 }));
const clean = (raw: unknown): Workspace => cleanWorkspace(raw, defaults);
const ws = (symbol: string): Workspace => { const w = cleanWorkspace(null, defaults); return { ...w, cells: w.cells.map((c) => ({ ...c, selection: { ...c.selection, symbol } })) }; };
const symbol = (w: Workspace) => w.cells[0]!.selection.symbol;
const names = (s: { tabs: { name: string }[] }) => s.tabs.map((t) => t.name);

describe("chart tabs", () => {
  it("starts with one tab, also from anything unreadable", () => {
    for (const raw of [null, 5, { tabs: [] }, { tabs: [{ id: 3 }] }]) {
      const s = cleanTabs(raw, clean);
      expect([s.tabs.length, s.active === s.tabs[0]!.id, s.closed]).toEqual([1, true, []]);
    }
  });

  it("keeps each tab's charts while another one is shown", () => {
    const one = cleanTabs(null, clean);
    const two = addTab(one, ws("BTC"), ws("ETH"));
    expect([two.state.tabs.length, symbol(two.ws), two.state.active]).toEqual([2, "ETH", two.state.tabs[1]!.id]);
    const back = switchTab(two.state, one.active, ws("SOL"), clean);   // ETH was changed to SOL meanwhile
    expect(symbol(back.ws)).toBe("BTC");
    expect(symbol(switchTab(back.state, two.state.active, back.ws, clean).ws)).toBe("SOL");
    expect(back.state.tabs.find((t) => t.id === one.active)!.workspace).toBeUndefined();   // the shown tab is kept once, in the chart's own key
    expect(switchTab(back.state, "nothing", back.ws, clean).state).toBe(back.state);
  });

  it("duplicates, renames and reorders", () => {
    let { state } = addTab(cleanTabs(null, clean), ws("BTC"), ws("ETH"));
    const copy = duplicateTab(state, state.active, ws("ETH"), clean);
    expect([copy.state.tabs.length, symbol(copy.ws)]).toEqual([3, "ETH"]);
    state = renameTab(copy.state, copy.state.active, "  Scalping   board  ");
    expect(names(state)[2]).toBe("Scalping board");
    expect(names(renameTab(state, state.active, "   "))[2]).toBe("Scalping board");
    expect(renameTab(state, state.active, "x".repeat(99)).tabs[2]!.name).toHaveLength(24);
    expect(names(moveTab(state, state.active, 0))[0]).toBe("Scalping board");
  });

  it("never loses a closed tab at once, and never closes the last one", () => {
    const one = cleanTabs(null, clean);
    expect(closeTab(one, one.active, ws("BTC"), clean).state).toBe(one);
    const two = addTab(one, ws("BTC"), ws("ETH"));
    const closed = closeTab(two.state, two.state.active, ws("ETH"), clean);
    expect([closed.state.tabs.length, symbol(closed.ws), closed.state.closed.length]).toEqual([1, "BTC", 1]);
    const again = reopenTab(cleanTabs(JSON.parse(JSON.stringify(closed.state)), clean), closed.ws, clean);
    expect([again.state.tabs.length, symbol(again.ws), again.state.closed.length]).toEqual([2, "ETH", 0]);
  });

  it("stops at the most tabs", () => {
    let state = cleanTabs(null, clean);
    for (let i = 0; i < 20; i++) state = addTab(state, ws("BTC"), ws("BTC")).state;
    expect(state.tabs).toHaveLength(MAX_TABS);
    expect(new Set(state.tabs.map((t) => t.id)).size).toBe(MAX_TABS);
  });

  it("moves an entry and applies a saved order", () => {
    expect(moved(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moved(["a", "b", "c"], 2, -5)).toEqual(["c", "a", "b"]);
    expect(ordered(["a", "b", "c", "d"], ["c", "zz", "a"])).toEqual(["c", "a", "b", "d"]);
    expect(ordered(["a", "b"], undefined)).toEqual(["a", "b"]);
  });
});
