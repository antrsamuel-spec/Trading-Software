/**
 * Panels that can be moved and resized freely (D-130), used by the Chart tab and the Terminal. Drag a line to resize, a
 * panel by its handle to move it. Panels keep their place in the page, so moving one never restarts its chart.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

import { borderOf, borders, dropAt, dropTile, moveBorder, neighbour, reading, swapTiles, wholeLine, type Border, type Drop, type Side, type Tile } from "../chart/tiles";

interface Props {
  tiles: Tile[];
  /** This panel is shown alone. */
  alone: number | null;
  onTiles: (tiles: Tile[], moved: boolean) => void;
  renderCell: (cell: number) => ReactNode;
}
interface Drag { cell: number; drop: Drop | null; x: number; y: number }

const ARROWS: Record<string, Side> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "top", ArrowDown: "bottom" };
/** Below this width or height in pixels a panel is small. */
const SMALL = { w: 560, h: 270 };
const pct = (v: number) => `${v * 100}%`;
const place = (t: Tile) => ({ left: pct(t.x), top: pct(t.y), width: pct(t.w), height: pct(t.h) });
const names = (cells: number[]) => cells.map((c) => c + 1).join("+");

/** The handle that moves a panel: drag it, or focus it and press an arrow key. */
export function Grip({ id, name }: { id?: string; name: string }) {
  return (
    <button type="button" id={id} className="tile-grip" data-grip="" aria-label={`Move ${name}`} title="Drag to move; or press an arrow key to change places with a neighbour">
      <svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true">{[2, 7, 12].flatMap((y) => [2, 6].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="currentColor" />))}</svg>
    </button>
  );
}

export function Tiles({ tiles, alone, onTiles, renderCell }: Props) {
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

  const grab = (e: React.PointerEvent) => {
    const at = e.target as Element, grip = at.closest<HTMLElement>("[data-grip]"), cell = Number(at.closest<HTMLElement>("[data-tile]")?.dataset.tile);
    if (!grip || e.button !== 0 || stop.current || alone !== null || tiles.length < 2 || !Number.isInteger(cell)) return;
    // The free part of a bar moves the panel; its buttons and fields do what they always do.
    const control = at.closest("button, select, input, label, a, [role=menu]");
    if (grip.dataset.grip === "self" ? at !== grip : control && control !== grip) return;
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
      const cell = Number(at.closest<HTMLElement>("[data-tile]")?.dataset.tile), other = neighbour(tiles, cell, side);
      e.preventDefault();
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
    <div ref={box} className={`tiles${drag ? " moving" : ""}${resizing ? ` sizing-${resizing}` : ""}`} onPointerDown={grab} onKeyDown={onKey}>
      {[...shown].sort((a, b) => a.cell - b.cell).map((t) => (
        <div key={t.cell} className={`tile${drag?.cell === t.cell ? " lifted" : ""}${area.w && (t.w * area.w < SMALL.w || t.h * area.h < SMALL.h) ? " small" : ""}${area.w && t.w * area.w < 330 ? " narrow" : ""}`} data-tile={t.cell} style={{ ...place(t), order: order.indexOf(t.cell) }}>{renderCell(t.cell)}</div>
      ))}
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
