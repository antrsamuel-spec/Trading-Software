/** The chart tabs (D-173): choose, add, rename (double-click), drag into order, duplicate, close and bring back. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { MAX_TABS, NAME_MAX, type TabsState } from "../chart/workspaceTabs";
import { useReorder } from "../reorder";

interface Props {
  state: TabsState;
  onSwitch: (id: string) => void;
  onAdd: () => void;
  onDuplicate: (id: string) => void;
  onClose: (id: string) => void;
  onReopen: () => void;
  onRename: (id: string, name: string) => void;
  onMove: (id: string, to: number) => void;
}

export function WorkspaceTabs({ state, onSwitch, onAdd, onDuplicate, onClose, onReopen, onRename, onMove }: Props) {
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const place = (id: string) => state.tabs.findIndex((t) => t.id === id);
  const drag = useReorder("chart-tab", (id, over) => onMove(id, place(over)));
  const full = state.tabs.length >= MAX_TABS, last = state.tabs.length < 2;
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const look = () => el.querySelector(".ws-tab.active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    look();
    const seen = new ResizeObserver(look);   // a narrower window scrolls the strip again
    seen.observe(el);
    return () => seen.disconnect();
  }, [state.active, state.tabs, editing]);

  useEffect(() => {
    if (!menu) return;
    const away = (e: Event) => { if (!(e.target as Element).closest?.(".tab-menu")) setMenu(null); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(null); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [menu]);

  const done = (keep: boolean) => { if (editing && keep) onRename(editing.id, editing.name); setEditing(null); };
  const item = (id: string, label: string, run: () => void, off = false) => (
    <button type="button" role="menuitem" data-do={id} disabled={off} onClick={() => { setMenu(null); run(); }}>{label}</button>
  );

  return (
    <div className="ws-bar">
    <div className="ws-tabs" role="tablist" aria-label="Chart tabs" id="chart-tabs" ref={strip}>
      {state.tabs.map((t, i) => {
        const on = t.id === state.active;
        return editing?.id === t.id
          ? <input key={t.id} id="chart-tab-name" aria-label="Name of the tab" autoFocus maxLength={NAME_MAX} value={editing.name} size={Math.max(6, editing.name.length)}
            onChange={(e) => setEditing({ id: t.id, name: e.target.value })} onBlur={() => done(true)}
            onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") done(true); if (e.key === "Escape") done(false); }} />
          : <span key={t.id} className={`ws-tab${on ? " active" : ""}`} {...drag(t.id)}>
            <button type="button" role="tab" data-tab={t.id} aria-selected={on} title="Double-click: rename · drag: move · right-click: more"
              onClick={() => onSwitch(t.id)} onDoubleClick={() => setEditing({ id: t.id, name: t.name })}
              onContextMenu={(e) => { e.preventDefault(); setMenu({ id: t.id, x: e.clientX, y: e.clientY }); }}
              onKeyDown={(e) => {
                if (e.key === "F2") { e.preventDefault(); setEditing({ id: t.id, name: t.name }); }
                if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); onMove(t.id, i + (e.key === "ArrowLeft" ? -1 : 1)); }
              }}>{t.name}</button>
            {on && !last && <button type="button" className="ws-close" aria-label={`Close ${t.name}`} title="Close this tab; it can be brought back" onClick={() => onClose(t.id)}>×</button>}
          </span>;
      })}
    </div>
      {/* Outside the scrolling strip, so they never slide out of sight. */}
      <button type="button" id="chart-tab-add" className="ws-add" aria-label="New tab" title={full ? `${MAX_TABS} tabs are the most` : "New tab, starting with the chart in use"} disabled={full} onClick={onAdd}>+</button>
      {state.closed.length > 0 && <button type="button" id="chart-tab-reopen" className="ws-add" aria-label={`Bring back ${state.closed[0]!.name}`} title={`Bring back ${state.closed[0]!.name}`} disabled={full} onClick={onReopen}>↶</button>}
      {menu && createPortal(
        <div className="tab-menu" role="menu" style={{ left: Math.max(6, Math.min(menu.x, innerWidth - 180)), top: menu.y + 4 }}>
          {item("rename", "Rename", () => setEditing({ id: menu.id, name: state.tabs[place(menu.id)]!.name }))}
          {item("duplicate", "Duplicate", () => onDuplicate(menu.id), full)}
          {item("left", "Move left", () => onMove(menu.id, place(menu.id) - 1), place(menu.id) === 0)}
          {item("right", "Move right", () => onMove(menu.id, place(menu.id) + 1), place(menu.id) === state.tabs.length - 1)}
          {item("close", "Close", () => onClose(menu.id), last)}
        </div>, document.body)}
    </div>
  );
}
