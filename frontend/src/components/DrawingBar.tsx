import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";

import { clampPosition, DEFAULT_DRAWBAR, loadDrawBar, saveDrawBar, toggleTool, type DrawBarPrefs } from "../chart/drawbar";
import { TOOLS, type Tool } from "../chart/drawings";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
  );
}

/** Thin line icons, one per tool (inline SVG, no icon library). */
export const TOOL_ICONS: Record<Tool, ReactNode> = {
  none: <Icon><path d="M6 3.5 18 13l-5.2.9 3 5.6-2.1 1.1-3-5.7L6 18.5z" /></Icon>,
  hline: <Icon><path d="M3 12h18" /><circle cx="12" cy="12" r="1.6" /></Icon>,
  ray: <Icon><circle cx="5.5" cy="12" r="1.8" /><path d="M7.3 12H21M18 9l3 3-3 3" /></Icon>,
  vline: <Icon><path d="M12 3v18" /><circle cx="12" cy="12" r="1.6" /></Icon>,
  trend: <Icon><path d="M6 18 18 6" /><circle cx="5" cy="19" r="1.8" /><circle cx="19" cy="5" r="1.8" /></Icon>,
  box: <Icon><rect x="4" y="6.5" width="16" height="11" rx="1" /><circle cx="4" cy="6.5" r="1.3" /><circle cx="20" cy="17.5" r="1.3" /></Icon>,
  fib: <Icon><path d="M4 5h16M4 9.5h16M4 12.5h16M4 15.5h16M4 19h16" /><path d="M4 19 20 5" strokeDasharray="2 2" /></Icon>,
  measure: <Icon><path d="M12 4v16M8.5 7.5 12 4l3.5 3.5M8.5 16.5 12 20l3.5-3.5M5 4h3M5 20h3M16 4h3M16 20h3" /></Icon>,
  alarm: <Icon><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.8 1.8H4.2z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></Icon>,
  erase: <Icon><path d="m4.5 15.5 9-9 6 6-7 7H8z" /><path d="m9.5 10.5 6 6M13 19.5h7" /></Icon>,
};
const TRASH = <Icon><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5" /></Icon>;
const EDIT = <Icon><path d="M5 19h3.5L19 8.5 15.5 5 5 15.5z" /><path d="m13.5 7 3.5 3.5" /></Icon>;
const GRIP = <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
  {[8, 12, 16].flatMap((y) => [9, 15].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.4" />))}
</svg>;

interface Props {
  tool: Tool;
  onTool: (t: Tool) => void;
  /** Market of the chart clicked last, for "Remove drawings"; null when it shows no candles. */
  market: string | null;
  drawCount: number;
  onClear: () => void;
  /** Where the bar sits the first time: just inside the chart area. */
  home: () => { x: number; y: number };
}

/**
 * One floating drawing bar for every chart of the tab (D-121). Pick a tool, then click in any candle chart.
 * Drag it by the dotted handle; the pencil chooses which tools it shows.
 */
export function DrawingBar({ tool, onTool, market, drawCount, onClear, home }: Props) {
  const [prefs, setPrefs] = useState<DrawBarPrefs>(loadDrawBar);
  const [editing, setEditing] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const dragEnd = useRef<(() => void) | null>(null);
  const [, redraw] = useState(0);
  useEffect(() => saveDrawBar(prefs), [prefs]);

  // Back inside the window after the window shrinks.
  useEffect(() => {
    const onResize = () => redraw((n) => n + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const start = prefs.x !== null && prefs.y !== null ? { x: prefs.x, y: prefs.y } : home();
  const size = bar.current?.getBoundingClientRect() ?? { width: 40, height: 200 };
  const pos = clampPosition(start.x, start.y, size.width, window.innerWidth, window.innerHeight);

  // Dragging follows the pointer over the whole window (also over charts and outside the handle).
  const onGripDown = (e: RPointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const d = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
    const move = (ev: PointerEvent) => setPrefs((p) => ({ ...p, x: Math.round(ev.clientX - d.dx), y: Math.round(ev.clientY - d.dy) }));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      dragEnd.current = null;
    };
    dragEnd.current?.();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    dragEnd.current = up;
  };
  useEffect(() => () => dragEnd.current?.(), []);

  const shown = TOOLS.filter((t) => prefs.shown.includes(t.id));
  const cls = `draw-bar${prefs.horizontal ? " horizontal" : ""}${prefs.collapsed ? " collapsed" : ""}`;
  return (
    <div ref={bar} className={cls} id="draw-tools" role="toolbar" aria-label="Drawing tools"
      aria-orientation={prefs.horizontal ? "horizontal" : "vertical"} style={{ left: pos.x, top: pos.y }}>
      <div className="draw-grip" id="draw-grip" title="Drag to move the drawing bar · double-click: fold or unfold"
        onPointerDown={onGripDown}
        onDoubleClick={() => setPrefs((p) => ({ ...p, collapsed: !p.collapsed }))}>{GRIP}</div>
      {!prefs.collapsed && (<>
        {shown.map((t) => (
          <button key={t.id} type="button" id={`tool-${t.id}`} className={`draw-btn${tool === t.id ? " active" : ""}`}
            aria-pressed={tool === t.id} aria-label={t.title} title={`${t.title} (${t.key})`}
            onClick={() => onTool(tool === t.id ? "none" : t.id)}>{TOOL_ICONS[t.id]}</button>
        ))}
        <span className="draw-sep" />
        <button type="button" id="draw-clear" className="draw-btn" disabled={!market || drawCount === 0}
          aria-label="Remove drawings" title={market ? `Remove all ${drawCount} drawing${drawCount === 1 ? "" : "s"} on ${market} (the chart you clicked last)` : "Click a candle chart first"}
          onClick={() => { if (market && window.confirm(`Remove all ${drawCount} drawings on ${market}?`)) onClear(); }}>{TRASH}</button>
        <button type="button" id="draw-edit" className={`draw-btn${editing ? " active" : ""}`} aria-expanded={editing}
          aria-label="Choose the tools on this bar" title="Choose the tools on this bar" onClick={() => setEditing(!editing)}>{EDIT}</button>
      </>)}
      {editing && !prefs.collapsed && (
        <div className="draw-edit" id="draw-edit-panel" role="dialog" aria-label="Tools on the drawing bar">
          <div className="alarm-head"><b>Tools on the bar</b>
            <button type="button" className="btn ghost" aria-label="Close" onClick={() => setEditing(false)}>×</button></div>
          {TOOLS.map((t) => (
            <label key={t.id} className="draw-edit-row" title={t.title}>
              <input type="checkbox" data-tool={t.id} checked={prefs.shown.includes(t.id)} disabled={t.id === "none"}
                onChange={() => { setPrefs((p) => toggleTool(p, t.id)); if (tool === t.id) onTool("none"); }} />
              <span className="draw-edit-icon">{TOOL_ICONS[t.id]}</span>
              <span>{t.id === "none" ? "Cursor (always shown)" : t.title.split(":")[0]!.replace(" (zone)", "")}</span>
              <kbd>{t.key}</kbd>
            </label>
          ))}
          <p className="muted small">Hidden tools still work with their key.</p>
          <div className="draw-edit-actions">
            <button type="button" id="draw-orient" className="btn ghost" onClick={() => setPrefs((p) => ({ ...p, horizontal: !p.horizontal }))}>
              {prefs.horizontal ? "Stand it upright" : "Lay it flat"}
            </button>
            <button type="button" id="draw-reset" className="btn ghost" title="All tools, upright, back in its first place"
              onClick={() => setPrefs({ ...DEFAULT_DRAWBAR })}>Reset</button>
          </div>
        </div>
      )}
    </div>
  );
}
