import { useEffect, useMemo, useRef, useState } from "react";

import { between, bodyOf, dense, frameOf, heightAt, paint, place as spot, START, type Body, type Frame, type Relief, type Spot, type Track, type View } from "../chart/relief";
import { useRoom } from "../chart/useRoom";
import { fonts, palette, rgba, useThemeVersion } from "../theme";

export interface Mark { /** Along a row or along a column, counted from zero. */ row?: number; column?: number; name: string; color: string }
interface Props {
  id: string; title: string;
  columns: string[]; rows: string[];
  /** Position of each row from front to back, and of each column, on any scale. Columns are evenly spread without it. */
  depth: number[]; across?: number[];
  /** values[row][column]; null leaves a hole. */
  values: (number | null)[][];
  text: (v: number) => string;
  /** "two": green above zero, red below. */
  scale?: "one" | "two";
  smooth?: number; cap?: number;
  /** With plenty of room; a small panel makes it lower. `below`: height of what belongs to it and stands under it. */
  height?: number; below?: number;
  /** A line across the surface, such as the way of the price: rows and columns from zero, decimals allowed. */
  path?: { name: string; color: string; points: { row: number; column: number }[] };
  marks?: Mark[];
  /** Names of the two colours. */
  names?: [string, string];
}
const DOWN = -0.475;

/** Without WebGL 2: flat tiles, the far ones first. */
function paintFlat(g: CanvasRenderingContext2D, values: (number | null)[][], b: Body, at: (r: number, c: number, v: number) => Spot): void {
  const tiles: { far: number; p: Spot[]; v: number }[] = [];
  for (let r = 0; r < b.rows - 1; r++) for (let c = 0; c < b.cols - 1; c++) {
    const v = [values[r]![c], values[r]![c + 1], values[r + 1]![c + 1], values[r + 1]![c]];
    if (v.some((q) => q == null)) continue;
    const p = [at(r, c, v[0]!), at(r, c + 1, v[1]!), at(r + 1, c + 1, v[2]!), at(r + 1, c, v[3]!)];
    tiles.push({ far: p.reduce((a, q) => a + q.far, 0), p, v: v.reduce<number>((a, q) => a + q!, 0) / 4 });
  }
  tiles.sort((x, y) => y.far - x.far);
  for (const t of tiles) {
    const s = b.two ? Math.min(1, Math.abs(t.v) / (b.high || 1)) : Math.min(1, (t.v - b.low) / (b.high - b.low || 1));
    g.beginPath(); t.p.forEach((q, k) => (k ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.closePath();
    g.fillStyle = palette.surface; g.fill();
    g.fillStyle = rgba(b.two ? (t.v > 0 ? palette.up : palette.down) : palette.accent, 0.12 + 0.75 * s); g.fill();
    g.strokeStyle = rgba(palette.text, 0.28); g.lineWidth = 0.7; g.stroke();
  }
}

/** A surface that can be turned by dragging or with the arrow keys (D-144: lit, with lines and names on it). */
export function SurfaceChart({ id, title, columns, rows, depth, across, values, text, scale = "one", smooth = 1, cap = 1, height: wanted = 360, below = 0, path, marks, names }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), { width, height } = useRoom(canvas, wanted, 220, below), [view, setView] = useState<View>(START), [at, setAt] = useState<{ r: number; c: number; x: number; y: number } | null>(null);
  const spots = useRef<{ r: number; c: number; x: number; y: number }[]>([]), drag = useRef<{ x: number; y: number; view: View } | null>(null), theme = useThemeVersion();
  const relief = useMemo((): Relief => ({ values, depth, across, scale, smooth, cap }), [values, depth, across, scale, smooth, cap]), body = useMemo(() => bodyOf(relief), [relief]);
  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d");
    if (!el || !g) return;
    const dpr = window.devicePixelRatio || 1, f: Frame = frameOf(width, height);
    el.width = Math.round(width * dpr); el.height = Math.round(height * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);
    if (!body) return;
    const n = columns.length - 1, m = rows.length - 1, floor = (c: number, r: number) => spot(between(body.x, c), between(body.y, r), DOWN, view, f), node = (r: number, c: number, v: number) => spot(body.x[c]!, body.y[r]!, body.z(v), view, f);
    // The floor, with the names of rows and columns along its two near edges.
    g.strokeStyle = palette.borderStrong; g.lineWidth = 1;
    g.beginPath(); [floor(0, 0), floor(n, 0), floor(n, m), floor(0, m)].forEach((p, k) => (k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.stroke();
    g.fillStyle = palette.muted; g.font = `11px ${fonts.mono}`; g.textBaseline = "middle";
    const front = floor(n / 2, 0).far < floor(n / 2, m).far ? 0 : m, edge = floor(n, m / 2).far < floor(0, m / 2).far ? n : 0, outward = floor(edge, m / 2).x > width / 2 ? 1 : -1;
    let last = -999;
    for (const c of [...columns.keys()].sort((a, b) => floor(a, front).x - floor(b, front).x)) {
      const p = floor(c, front), room = columns[c]!.length * 6.8 + 8;
      if (columns[c] && p.x - last > room) { g.textAlign = "center"; g.fillText(columns[c]!, p.x, p.y + 15); last = p.x; }
    }
    let lastY = Infinity;
    for (const r of [...rows.keys()].sort((a, b) => floor(edge, b).y - floor(edge, a).y)) {
      const p = floor(edge, r);
      if (r !== front && rows[r] && lastY - p.y > 13) { const w = g.measureText(rows[r]!).width + 2; g.textAlign = outward > 0 ? "left" : "right"; g.fillText(rows[r]!, outward > 0 ? Math.min(p.x + 9, width - w) : Math.max(p.x - 9, w), p.y + 3); lastY = p.y; }
    }
    // The scale of the values, standing at the left corner.
    const pole = ([[0, 0], [n, 0], [0, m], [n, m]] as const).reduce((a, k) => (floor(k[0], k[1]).x < floor(a[0], a[1]).x ? k : a)), post = (v: number) => spot(between(body.x, pole[0]), between(body.y, pole[1]), body.z(v), view, f), steps = body.two ? [-body.high, 0, body.high] : [body.low, (body.low + body.high) / 2, body.high];
    g.textAlign = "right"; g.beginPath(); steps.map(post).forEach((p, k) => (k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
    if (post(steps[0]!).y - post(steps[2]!).y > 60) for (const v of steps) { const p = post(v); g.beginPath(); g.moveTo(p.x - 4, p.y); g.lineTo(p.x, p.y); g.stroke(); g.fillText(text(v), Math.max(p.x - 8, g.measureText(text(v)).width + 2), p.y); }
    const on = (p: { row: number; column: number }) => { const z = heightAt(body, p.row, p.column); return z === null ? null : { x: between(body.x, p.column), y: between(body.y, p.row), z }; };
    const tracks: Track[] = [], tags: { name: string; color: string; x: number; y: number }[] = [];
    for (const k of marks ?? []) {
      const line = dense(body, k.row !== undefined ? body.x.map((_, column) => ({ row: k.row!, column })) : body.y.map((_, row) => ({ row, column: k.column! }))).map(on), points = line.filter((p): p is NonNullable<typeof p> => p !== null);
      if (points.length < 2) continue;
      tracks.push({ points, color: k.color, width: 1.8 });
      const ends = [points[0]!, points[points.length - 1]!].map((p) => spot(p.x, p.y, p.z, view, f)), e = ends[0]!.x < ends[1]!.x ? ends[1]! : ends[0]!;
      tags.push({ name: k.name, color: k.color, x: e.x, y: e.y });
    }
    if (path) {
      const points = dense(body, path.points).map(on).filter((p): p is NonNullable<typeof p> => p !== null);
      if (points.length > 1) {
        tracks.push({ points, color: path.color, width: 3 });
        const e = points[points.length - 1]!, s = spot(e.x, e.y, e.z, view, f);
        tags.push({ name: path.name, color: path.color, x: s.x, y: s.y });
      }
    }
    if (!paint(g, body, view, f, dpr, tracks)) {
      paintFlat(g, values, body, node);
      for (const t of tracks) { g.strokeStyle = t.color; g.lineWidth = t.width; g.beginPath(); t.points.forEach((p, k) => { const s = spot(p.x, p.y, p.z, view, f); if (k) g.lineTo(s.x, s.y); else g.moveTo(s.x, s.y); }); g.stroke(); }
    }
    // Names at the right end of their lines; one that would cover another moves down.
    const taken: { x: number; y: number }[] = [];
    g.textAlign = "left";
    for (const t of tags.sort((a, b) => a.y - b.y)) {
      const w = t.name.length * 6.7 + 10, x = Math.min(width - w - 2, t.x + 6);
      let y = Math.max(10, t.y);
      while (taken.some((k) => Math.abs(k.y - y) < 17 && Math.abs(k.x - x) < 150)) y += 17;
      taken.push({ x, y });
      g.fillStyle = rgba(palette.raised, 0.9); g.fillRect(x, y - 8, w, 16);
      g.fillStyle = t.color; g.fillRect(x, y - 8, 2.5, 16);
      g.fillStyle = palette.text; g.fillText(t.name, x + 6, y + 0.5);
    }
    spots.current = values.flatMap((row, r) => row.flatMap((v, c) => { if (v === null) return []; const p = node(r, c, v); return [{ r, c, x: p.x, y: p.y }]; }));
    const s = at && spots.current.find((p) => p.r === at.r && p.c === at.c);
    if (s) { g.beginPath(); g.arc(s.x, s.y, 5, 0, Math.PI * 2); g.fillStyle = palette.text; g.fill(); g.strokeStyle = palette.surface; g.lineWidth = 2; g.stroke(); }
  }, [relief, body, values, columns, rows, text, width, height, view, at, path, marks, theme]);
  const limit = (v: View): View => ({ turn: v.turn, tilt: Math.max(0.1, Math.min(1.5, v.tilt)), zoom: Math.max(0.6, Math.min(3, v.zoom)) });
  // The wheel scrolls the page until the surface has been clicked.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => { if (document.activeElement !== el) return; e.preventDefault(); setView((v) => limit({ ...v, zoom: v.zoom * Math.exp(-e.deltaY * 0.0012) })); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top, d = drag.current;
    if (d) { setView(limit({ ...d.view, turn: d.view.turn - (x - d.x) * 0.008, tilt: d.view.tilt + (y - d.y) * 0.006 })); setAt(null); return; }
    let best: (typeof spots.current)[number] | null = null, far = 22;
    for (const p of spots.current) { const f = Math.hypot(p.x - x, p.y - y); if (f < far) { far = f; best = p; } }
    setAt((old) => (best && old?.r === best.r && old.c === best.c ? old : best));
  };
  const key = (e: React.KeyboardEvent) => {
    const by = ({ ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] } as Record<string, [number, number]>)[e.key], zoom = { "+": 1.15, "=": 1.15, "-": 1 / 1.15 }[e.key];
    if (by) { e.preventDefault(); setView((v) => limit({ ...v, turn: v.turn + by[0], tilt: v.tilt + by[1] })); }
    if (zoom) { e.preventDefault(); setView((v) => limit({ ...v, zoom: v.zoom * zoom })); }
  };
  const value = at ? values[at.r]?.[at.c] : null, drop = () => { drag.current = null; };
  return (
    <figure className="series-chart">
      <figcaption>{title}{names && <span className="line-names"><span><i style={{ background: palette.up }} />{names[0]}</span><span><i style={{ background: palette.down }} />{names[1]}</span></span>}</figcaption>
      <div id={id} className="curve-box surface-box">
        <canvas ref={canvas} style={{ width, height }} tabIndex={0} role="img" aria-label={`${title}. Use the arrow keys to turn it, plus and minus to zoom. The table below has the numbers.`}
          onPointerDown={(e) => { const b = e.currentTarget.getBoundingClientRect(); drag.current = { x: e.clientX - b.left, y: e.clientY - b.top, view }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} onPointerLeave={() => setAt(null)} onDoubleClick={() => setView(START)} onKeyDown={key} />
        {at && value != null && <div className="curve-tip" style={{ top: Math.max(0, at.y - 54), ...(at.x > width / 2 ? { right: width - at.x + 12 } : { left: at.x + 12 }) }}><b>{rows[at.r]}, {columns[at.c]}</b><span>{text(value)}</span></div>}
      </div>
    </figure>
  );
}
