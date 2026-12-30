/**
 * Panels that can be moved and resized freely (D-130), used by the Chart tab and the Terminal. Drag a line to resize, a
 * panel by its handle to move it. Panels keep their place in the page, so moving one never restarts its chart.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

import { EDGES, moveFloat, raise, snapRect, stretchFloat, type Edge, type Float, type Rect } from "../chart/windows";
import { borderOf, borders, dropAt, dropTile, moveBorder, neighbour, reading, swapTiles, wholeLine, type Border, type Drop, type Side, type Tile } from "../chart/tiles";

interface Props {
  tiles: Tile[];
  /** This panel is shown alone. */
  alone: number | null;
  onTiles: (tiles: Tile[], moved: boolean) => void;
  renderCell: (cell: number) => ReactNode;
  /** Windows floating over the tiles (W2, D-178), the last one on top. */
  floats?: Float[];
  onFloats?: (floats: Float[]) => void;
  /** Lies over the start screen: clicks between the windows go through. */
  over?: boolean;
  /** Windows put away: they stay in the page, so nothing of them is lost, but are not shown. */
  away?: ReadonlySet<number>;
  /** Arrangements offered in a bar while a floating window is dragged: dropping on one of its places fits the window there. */
  zones?: Rect[][];
}
interface Drag { cell: number; drop: Drop | null; x: number; y: number }
const NONE: Float[] = [];

const ARROWS: Record<string, Side> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "top", ArrowDown: "bottom" };
/** Below this width or height in pixels a panel is small. */
const SMALL = { w: 560, h: 270 };
const pct = (v: number) => `${v * 100}%`;
const place = (t: Rect) => ({ left: pct(t.x), top: pct(t.y), width: pct(t.w), height: pct(t.h) });
const names = (cells: number[]) => cells.map((c) => c + 1).join("+");

/** The handle that moves a panel: drag it, or focus it and press an arrow key. */
export function Grip({ id, name }: { id?: string; name: string }) {
  return (
    <button type="button" id={id} className="tile-grip" data-grip="" aria-label={`Move ${name}`} title="Drag to move, or press an arrow key; with Shift the arrow keys change the size">
      <svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true">{[2, 7, 12].flatMap((y) => [2, 6].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="currentColor" />))}</svg>
    </button>
  );
}

export function Tiles({ tiles, alone, onTiles, renderCell, floats = NONE, onFloats, over = false, away, zones }: Props) {
  const flying = useRef(floats);
  flying.current = floats;
  /** Where the window being dragged would snap to. */
  const [snap, setSnap] = useState<Rect | null>(null), [offered, setOffered] = useState(false);
  const box = useRef<HTMLDivElement>(null), latest = useRef({ tiles, onTiles }), stop = useRef<(() => void) | null>(null);
  latest.current = { tiles, onTiles };
  const [drag, setDrag] = useState<Drag | null>(null), [resizing, setResizing] = useState<"v" | "h" | "both" | null>(null);
  /** Size of the area in pixels: panels smaller than SMALL get a one-line bar. */
  const [area, setArea] = useState({ w: 0, h: 0 });
  useEffect(() => () => stop.current?.(), []);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => { if (e) setArea({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }); });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  /** Follows the pointer until it is released, at most once per drawn frame. Escape gives up. */
  const follow = (e: React.PointerEvent, onMove: (x: number, y: number, ev: PointerEvent) => void, onEnd: (done: boolean) => void) => {
    let frame = 0, last: PointerEvent | null = null;
    const id = e.pointerId, rect = box.current!.getBoundingClientRect();
    const apply = () => { frame = 0; if (last) onMove((last.clientX - rect.left) / rect.width, (last.clientY - rect.top) / rect.height, last); last = null; };
    const move = (ev: PointerEvent) => { if (ev.pointerId !== id) return;
      // No button is held any more: it was let go outside the window, so the release never arrived.
      if (ev.buttons === 0) { finish(false); return; }
      last = ev; if (!frame) frame = requestAnimationFrame(apply); };
    const up = (ev: PointerEvent) => { if (ev.pointerId === id) { last = ev; finish(true); } };
    const cancel = (ev: PointerEvent) => { if (ev.pointerId === id) finish(false); };
    const key = (ev: KeyboardEvent) => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); finish(false); } };
    const finish = (done: boolean) => {
      if (frame) cancelAnimationFrame(frame);
      if (done) apply();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key, true);
      stop.current = null;
      onEnd(done);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key, true);
    stop.current = () => finish(false);
  };

  const resize = (e: React.PointerEvent, line: Border | null, corner = -1) => {
    if (e.button !== 0 || stop.current) return;
    e.preventDefault();
    const begin = tiles;
    let moved = false;
    setResizing(line ? (line.vertical ? "v" : "h") : "both");
    follow(e, (x, y, ev) => {
      if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 2) return;
      moved = true;
      let next = begin;
      if (line) next = moveBorder(begin, ev.shiftKey ? wholeLine(begin, line) : line, line.vertical ? x : y);
      else for (const [side, to] of [["right", x], ["bottom", y]] as const) { const b = borderOf(next, corner, side); if (b) next = moveBorder(next, b, to); }
      latest.current.onTiles(next, false);
    }, (done) => { setResizing(null); if (!done && moved) latest.current.onTiles(begin, false); });
  };

  const put = (next: Float) => onFloats?.(flying.current.map((f) => (f.cell === next.cell ? next : f)));
  /** Moves a floating window with the pointer; let go at an edge, it takes that half or quarter. */
  const fly = (e: React.PointerEvent, begin: Float) => {
    const from = { x: e.clientX, y: e.clientY }, now: { snap: Rect | null; moved: boolean } = { snap: null, moved: false };
    follow(e, (x, y, ev) => {
      if (!now.moved && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 4) return;
      now.moved = true;
      if (zones) setOffered(true);
      const r = box.current!.getBoundingClientRect();
      put(moveFloat(begin, (ev.clientX - from.x) / r.width, (ev.clientY - from.y) / r.height));
      // A place picked in the bar at the top wins over the edges of the screen.
      const picked = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-zone]")?.dataset.zone?.split(".").map(Number);
      now.snap = picked ? zones![picked[0]!]![picked[1]!]! : snapRect(x, y, { x: 16 / r.width, y: 16 / r.height });
      setSnap(now.snap);
    }, (done) => {
      setSnap(null); setOffered(false);
      if (!now.moved) return;
      if (!done) put(begin);
      else if (now.snap) put({ cell: begin.cell, ...now.snap });
    });
  };
  const stretch = (e: React.PointerEvent, begin: Float, edge: Edge) => {
    if (e.button !== 0 || stop.current) return;
    e.preventDefault(); e.stopPropagation();
    setResizing(edge === "n" || edge === "s" ? "h" : edge === "e" || edge === "w" ? "v" : "both");
    follow(e, (x, y) => put(stretchFloat(begin, edge, x, y)), (done) => { setResizing(null); if (!done) put(begin); });
  };

  /** Ctrl (or Cmd) and drag moves a floating window from any place in it. */
  const grabAnywhere = (e: React.PointerEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.button !== 0 || stop.current || alone !== null) return;
    const cell = Number((e.target as Element).closest<HTMLElement>("[data-tile]")?.dataset.tile), float = flying.current.find((f) => f.cell === cell);
    if (!float) return;
    e.preventDefault(); e.stopPropagation();
    fly(e, float);
  };
  const grab = (e: React.PointerEvent) => {
    const at = e.target as Element, grip = at.closest<HTMLElement>("[data-grip]"), cell = Number(at.closest<HTMLElement>("[data-tile]")?.dataset.tile);
    const float = flying.current.find((f) => f.cell === cell);
    if (!grip || e.button !== 0 || stop.current || alone !== null || (!float && tiles.length < 2) || !Number.isInteger(cell)) return;
    // The free part of a bar moves the panel; its buttons and fields do what they always do.
    const control = at.closest("button, select, input, label, a, [role=menu]");
    if (grip.dataset.grip === "self" ? at !== grip : control && control !== grip) return;
    if (float) { fly(e, float); return; }
    const from = { x: e.clientX, y: e.clientY }, now: { drag: Drag | null } = { drag: null };
    follow(e, (x, y, ev) => {
      if (!now.drag && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 6) return;
      const r = box.current!.getBoundingClientRect();
      now.drag = { cell, x: ev.clientX - r.left, y: ev.clientY - r.top, drop: dropAt(latest.current.tiles, cell, x, y, { x: 18 / r.width, y: 18 / r.height }) };
      setDrag(now.drag);
    }, (done) => {
      setDrag(null);
      const next = done && now.drag?.drop ? dropTile(latest.current.tiles, cell, now.drag.drop) : null;
      if (next) latest.current.onTiles(next, true);
    });
  };

  const shown = alone === null ? tiles : [{ cell: alone, x: 0, y: 0, w: 1, h: 1 }], lines = alone === null ? borders(tiles) : [];
  const onKey = (e: React.KeyboardEvent) => {
    const side = ARROWS[e.key], at = e.target as HTMLElement;
    if (!side || alone !== null) return;
    if (at.matches("button[data-grip]")) {
      const cell = Number(at.closest<HTMLElement>("[data-tile]")?.dataset.tile), float = floats.find((f) => f.cell === cell);
      e.preventDefault();
      const dx = side === "left" ? -0.02 : side === "right" ? 0.02 : 0, dy = side === "top" ? -0.02 : side === "bottom" ? 0.02 : 0;
      // With Shift the arrows move the right and bottom edges, so that a window can be resized without a mouse (brief item 41).
      if (float && e.shiftKey) { put(stretchFloat(float, dx ? "e" : "s", float.x + float.w + dx, float.y + float.h + dy)); return; }
      if (float) { put(moveFloat(float, dx, dy)); return; }
      const other = neighbour(tiles, cell, side);
      if (other !== null) onTiles(swapTiles(tiles, cell, other), true);
    } else if (at.matches(".tile-line")) {
      const line = lines[Number(at.dataset.n)];
      if (!line || line.vertical !== (side === "left" || side === "right")) return;
      e.preventDefault();
      onTiles(moveBorder(tiles, line, line.at + (side === "left" || side === "top" ? -0.02 : 0.02), false), false);
    }
  };
  const middle = (b: Border) => {
    const of = (cells: number[]) => tiles.filter((t) => cells.includes(t.cell));
    const low = Math.max(...of(b.before).map((t) => (b.vertical ? t.x : t.y))), high = Math.min(...of(b.after).map((t) => (b.vertical ? t.x + t.w : t.y + t.h)));
    onTiles(moveBorder(tiles, b, (low + high) / 2, false), false);
  };

  const order = reading(shown).map((t) => t.cell);
  const result = drag?.drop ? dropTile(tiles, drag.cell, drag.drop)?.find((t) => t.cell === drag.cell) : undefined;
  return (
    <div ref={box} className={`tiles${over ? " over" : ""}${drag ? " moving" : ""}${resizing ? ` sizing-${resizing}` : ""}`} onPointerDown={grab} onPointerDownCapture={grabAnywhere} onKeyDown={onKey}>
      {/* One list in the order of the numbers, tiled or floating: a window that changes between the two keeps running. */}
      {[...shown, ...(alone === null ? floats : [])].sort((a, b) => a.cell - b.cell).map((t) => {
        const level = alone === null ? floats.findIndex((f) => f.cell === t.cell) : -1;
        return (
          <div key={t.cell} className={`tile${level >= 0 ? " floating" : ""}${drag?.cell === t.cell ? " lifted" : ""}${area.w && (t.w * area.w < SMALL.w || t.h * area.h < SMALL.h) ? " small" : ""}${area.w && t.w * area.w < 330 ? " narrow" : ""}`} data-tile={t.cell}
            style={{ ...place(t), order: level >= 0 ? order.length + level : order.indexOf(t.cell), ...(level >= 0 ? { zIndex: 30 + level } : {}), ...(away?.has(t.cell) ? { display: "none" } : {}) }}
            onPointerDownCapture={level >= 0 && level < floats.length - 1 ? () => { flying.current = raise(floats, t.cell); onFloats?.(flying.current); } : undefined}>
            {renderCell(t.cell)}
            {level >= 0 && EDGES.map((edge) => <div key={edge} className={`float-edge ${edge}`} data-edge={edge} aria-hidden="true" onPointerDown={(e) => stretch(e, t, edge)} />)}
          </div>
        );
      })}
      {snap && <div className="tile-drop snap" style={place(snap)} />}
      {offered && zones && (
        <div className="snap-bar" aria-hidden="true">
          {zones.map((set, a) => (
            <div key={a} className="snap-set">{set.map((z, b) => <i key={b} data-zone={`${a}.${b}`} style={place(z)} />)}</div>
          ))}
        </div>
      )}
      {lines.map((b, n) => (
        <div key={`${b.vertical ? "v" : "h"}${b.before[0]}-${b.after[0]}`} className={`tile-line ${b.vertical ? "v" : "h"}`} role="separator" tabIndex={0}
          aria-label={`Border between ${names(b.before)} and ${names(b.after)}`} aria-orientation={b.vertical ? "vertical" : "horizontal"} aria-valuenow={Math.round(b.at * 100)}
          data-n={n} data-line={`${names(b.before)}|${names(b.after)}`} title="Drag to resize. With Shift, the whole line moves. Double-click: equal sizes"
          style={b.vertical ? { left: pct(b.at), top: pct(b.from), height: pct(b.to - b.from) } : { top: pct(b.at), left: pct(b.from), width: pct(b.to - b.from) }}
          onPointerDown={(e) => resize(e, b)} onDoubleClick={() => middle(b)} />
      ))}
      {alone === null && tiles.filter((t) => t.x + t.w < 0.999 && t.y + t.h < 0.999).map((t) => (
        <div key={`c${t.cell}`} className="tile-corner" data-corner={t.cell + 1} title="Drag to change width and height together" style={{ left: pct(t.x + t.w), top: pct(t.y + t.h) }}
          onPointerDown={(e) => resize(e, null, t.cell)} />
      ))}
      {result && <div className="tile-drop" style={place(result)} />}
      {drag && (
        <div className="tile-tag" style={{ left: drag.x + 14, top: drag.y + 12 }}>
          {!drag.drop ? "Drop it on another panel" : !result ? "Too small here" : drag.drop.kind === "swap" ? `Change places with ${drag.drop.cell + 1}`
            : drag.drop.kind === "edge" ? "Along the whole side" : `Next to ${drag.drop.cell + 1}`}
        </div>
      )}
    </div>
  );
}
