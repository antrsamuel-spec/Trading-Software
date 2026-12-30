import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";

import { keyFor } from "../chart/shortcuts";
import { barLayout, clampPosition, DEFAULT_DRAWBAR, loadDrawBar, saveDrawBar, toggleTool, type DrawBarPrefs } from "../chart/drawbar";
import { canUndo, subscribeDrawings, undoDrawing } from "../chart/drawings";
import { TOOLS, toolTitle, type Tool } from "../chart/drawTools";
import { DrawCatalogue } from "./DrawCatalogue";
import { DrawingList } from "./DrawingList";
import { CUSTOMISE, GRIP, TOOL_ICONS, TRASH, UNDO } from "./DrawIcons";

interface Props {
  tool: Tool;
  onTool: (t: Tool) => void;
  /** Market of the chart clicked last, for "Remove drawings"; null when it shows no candles. */
  market: string | null;
  drawCount: number;
  onClear: () => void;
  /** Where the bar sits the first time: just inside the chart area. */
  home: () => { x: number; y: number };
  onClose: () => void;
}

/**
 * One floating drawing bar for every chart of the desktop (D-121, D-193). It lies over the windows and draws only in charts. Pick a tool, then click in any candle chart.
 * Drag it by the dotted handle. Its last button, set apart from the tools, opens the catalogue of every tool (D-122).
 * Until it is first dragged it stands upright at the left edge; "Reset" puts it back.
 */
export function DrawingBar({ tool, onTool, market, drawCount, onClear, home, onClose }: Props) {
  const [listed, setListed] = useState(false);
  const [prefs, setPrefs] = useState<DrawBarPrefs>(loadDrawBar);
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const dragEnd = useRef<(() => void) | null>(null);
  const [, redraw] = useState(0);
  useEffect(() => subscribeDrawings(() => redraw((n) => n + 1)), []);
  useEffect(() => saveDrawBar(prefs), [prefs]);

  // The chart's place is known only once it is on screen.
  useEffect(() => { const f = requestAnimationFrame(() => redraw((n) => n + 1)); return () => cancelAnimationFrame(f); }, []);

  // Back inside the window after the window shrinks.
  useEffect(() => {
    const onResize = () => redraw((n) => n + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // The catalogue closes with Esc or a click elsewhere.
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!bar.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", outside, true); window.removeEventListener("keydown", esc); };
  }, [open]);

  const start = prefs.x !== null && prefs.y !== null ? { x: prefs.x, y: prefs.y } : home();
  const size = bar.current?.getBoundingClientRect() ?? { width: 40, height: 200 };
  // A tool picked from the catalogue shows on the bar while it is in use.
  const shown = TOOLS.filter((t) => prefs.shown.includes(t.id) || t.id === tool);
  const pos = prefs.collapsed ? { ...clampPosition(start.x, start.y, size.width, window.innerWidth, window.innerHeight), line: 1 }
    : barLayout(start.x, start.y, shown.length, prefs.horizontal, window.innerWidth, window.innerHeight);
  const tracks = `repeat(${pos.line}, 32px)`;

  // Dragging follows the pointer over the whole window (also over charts and outside the handle).
  const onGripDown = (e: RPointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setOpen(false);
    const r = bar.current?.getBoundingClientRect();
    const d = { dx: e.clientX - (r?.left ?? pos.x), dy: e.clientY - (r?.top ?? pos.y) };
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

  const cls = `draw-bar${prefs.horizontal ? " horizontal" : ""}${prefs.collapsed ? " collapsed" : ""}`;
  return (
    <div ref={bar} className={cls} id="draw-tools" role="toolbar" aria-label="Drawing tools"
      aria-orientation={prefs.horizontal ? "horizontal" : "vertical"} style={{ left: pos.x, top: pos.y }}>
      <div className="draw-grip" id="draw-grip" title="Drag to move the drawing bar · double-click: fold or unfold"
        onPointerDown={onGripDown}
        onDoubleClick={() => setPrefs((p) => ({ ...p, collapsed: !p.collapsed }))}>{GRIP}</div>
      {!prefs.collapsed && (<>
        <div className="draw-btns" style={prefs.horizontal ? { gridTemplateColumns: tracks } : { gridTemplateRows: tracks }}>{shown.map((t) => (
          <button key={t.id} type="button" id={`tool-${t.id}`} className={`draw-btn${tool === t.id ? " active" : ""}`}
            aria-pressed={tool === t.id} aria-label={toolTitle(t)} title={toolTitle(t) + (keyFor(t.id) ? ` (${keyFor(t.id)})` : "")}
            onClick={() => onTool(tool === t.id ? "none" : t.id)}>{TOOL_ICONS[t.id]}</button>
        ))}</div>
        <span className="draw-sep" />
        <button type="button" id="draw-undo" className="draw-btn" disabled={!canUndo()} aria-label="Undo" title="Undo the last change to the drawings (Ctrl+Z)"
          onClick={undoDrawing}>{UNDO}</button>
        <button type="button" id="draw-list-button" className="draw-btn" disabled={!market} aria-expanded={listed} aria-label="List of drawings" title={market ? `The drawings on ${market}: hide, lock or delete each` : "Click a candle chart first"}
          onClick={() => setListed((l) => !l)}>☰</button>
        {listed && market && <DrawingList market={market} />}
        <button type="button" id="draw-clear" className="draw-btn" disabled={!market || drawCount === 0}
          aria-label="Remove drawings" title={market ? `Remove all ${drawCount} drawing${drawCount === 1 ? "" : "s"} on ${market} (the chart you clicked last)` : "Click a candle chart first"}
          onClick={() => { if (market && window.confirm(`Remove all ${drawCount} drawings on ${market}?`)) onClear(); }}>{TRASH}</button>
        <span className="draw-sep wide" />
        <button type="button" id="draw-edit" className={`draw-btn${open ? " active" : ""}`} aria-expanded={open}
          aria-label="Customise" title="Customise: see every tool and choose which ones stay on the bar" onClick={() => setOpen(!open)}>{CUSTOMISE}</button>
        <button type="button" id="draw-close" className="draw-btn" aria-label="Close the drawing tools" title="Close (open again with DRAW)" onClick={onClose}>×</button>
      </>)}
      {open && !prefs.collapsed && (
        <DrawCatalogue prefs={prefs} tool={tool} bar={() => bar.current!.getBoundingClientRect()}
          onPick={(t) => { onTool(t); setOpen(false); }} onToggle={(t) => setPrefs((p) => toggleTool(p, t))}
          onOrient={() => setPrefs((p) => ({ ...p, horizontal: !p.horizontal }))}
          onReset={() => setPrefs({ ...DEFAULT_DRAWBAR })} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}
