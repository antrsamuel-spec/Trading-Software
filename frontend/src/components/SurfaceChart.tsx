import { useEffect, useRef, useState } from "react";

import { fonts, palette, rgba, useThemeVersion } from "../theme";

interface Props {
  id: string; title: string;
  columns: string[]; rows: string[];
  /** Position of each row from front to back, any scale. */
  depth: number[];
  /** values[row][column]; null leaves a hole. */
  values: (number | null)[][];
  text: (v: number) => string;
}
const HEIGHT = 360;
interface View { turn: number; tilt: number }
const START: View = { turn: -0.62, tilt: 0.5 };
type Spot = { x: number; y: number; far: number };

/** A point of the unit box around zero (x: columns, y: rows, z: value) as seen from a turned and tilted view. */
export function project(x: number, y: number, z: number, v: View): Spot {
  const a = x * Math.cos(v.turn) - y * Math.sin(v.turn), b = x * Math.sin(v.turn) + y * Math.cos(v.turn);
  return { x: a, y: -(z * Math.cos(v.tilt)) - b * Math.sin(v.tilt), far: b * Math.cos(v.tilt) - z * Math.sin(v.tilt) };
}

/** A surface that can be turned by dragging or with the arrow keys. Higher is drawn stronger, in one colour. */
export function SurfaceChart({ id, title, columns, rows, depth, values, text }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), [width, setWidth] = useState(600), [view, setView] = useState(START), [at, setAt] = useState<{ r: number; c: number; x: number; y: number } | null>(null);
  const spots = useRef<{ r: number; c: number; x: number; y: number }[]>([]), drag = useRef<{ x: number; y: number; view: View } | null>(null), theme = useThemeVersion();
  useEffect(() => {
    const el = canvas.current?.parentElement;
    if (!el) return;
    const o = new ResizeObserver(() => setWidth(Math.max(220, el.clientWidth)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d");
    if (!el || !g) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(width * dpr); el.height = Math.round(HEIGHT * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, HEIGHT);
    const flat = values.flat().filter((v): v is number => v !== null);
    if (flat.length < 4) return;
    const low = Math.min(...flat), high = Math.max(...flat), d0 = Math.min(...depth), d1 = Math.max(...depth), sx = Math.min(width * 0.6, 620), sy = HEIGHT * 0.6;
    const place = (c: number, r: number, v: number): Spot => {
      const p = project(c / (columns.length - 1) - 0.5, (depth[r]! - d0) / (d1 - d0 || 1) - 0.5, ((v - low) / (high - low || 1) - 0.5) * 0.95, view);
      return { x: width / 2 + p.x * sx, y: HEIGHT * 0.5 + p.y * sy, far: p.far };
    };
    // The floor, with the names of rows and columns along its two near edges.
    const n = columns.length - 1, m = rows.length - 1, corner = [place(0, 0, low), place(n, 0, low), place(n, m, low), place(0, m, low)];
    g.strokeStyle = palette.border; g.lineWidth = 1;
    g.beginPath(); corner.forEach((p, k) => (k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath(); g.stroke();
    g.fillStyle = palette.muted; g.font = `11px ${fonts.mono}`; g.textBaseline = "middle";
    const front = place(n / 2, 0, low).far < place(n / 2, m, low).far ? 0 : m, edge = place(n, m / 2, low).far < place(0, m / 2, low).far ? n : 0, outward = place(edge, m / 2, low).x > width / 2 ? 1 : -1;
    let last = -999;
    for (const c of [...columns.keys()].sort((a, b) => place(a, front, low).x - place(b, front, low).x)) {
      const p = place(c, front, low), room = columns[c]!.length * 6.8 + 8;
      if (p.x - last > room) { g.textAlign = "center"; g.fillText(columns[c]!, p.x, p.y + 15); last = p.x; }
    }
    let lastY = Infinity;
    for (const r of [...rows.keys()].sort((a, b) => place(edge, b, low).y - place(edge, a, low).y)) {
      const p = place(edge, r, low);
      if (r !== front && lastY - p.y > 13) { g.textAlign = outward > 0 ? "left" : "right"; g.fillText(rows[r]!, p.x + outward * 9, p.y + 3); lastY = p.y; }
    }
    const quads: { far: number; points: Spot[]; v: number }[] = [];
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) {
      const v = [values[r]![c], values[r]![c + 1], values[r + 1]![c + 1], values[r + 1]![c]];
      if (v.some((q) => q == null)) continue;
      const points = [place(c, r, v[0]!), place(c + 1, r, v[1]!), place(c + 1, r + 1, v[2]!), place(c, r + 1, v[3]!)];
      quads.push({ far: points.reduce((a, p) => a + p.far, 0), points, v: v.reduce<number>((a, q) => a + q!, 0) / 4 });
    }
    // Far tiles first, so that near ones cover them.
    quads.sort((a, b) => b.far - a.far);
    for (const q of quads) {
      g.beginPath(); q.points.forEach((p, k) => (k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath();
      g.fillStyle = palette.surface; g.fill();
      g.fillStyle = rgba(palette.accent, 0.12 + 0.75 * (q.v - low) / (high - low || 1)); g.fill();
      g.strokeStyle = rgba(palette.text, 0.28); g.lineWidth = 0.7; g.stroke();
    }
    spots.current = values.flatMap((row, r) => row.flatMap((v, c) => { if (v === null) return []; const p = place(c, r, v); return [{ r, c, x: p.x, y: p.y }]; }));
    const s = at && spots.current.find((p) => p.r === at.r && p.c === at.c);
    if (s) { g.beginPath(); g.arc(s.x, s.y, 5, 0, Math.PI * 2); g.fillStyle = palette.text; g.fill(); g.strokeStyle = palette.surface; g.lineWidth = 2; g.stroke(); }
  }, [values, columns, rows, depth, width, view, at, theme]);
  const limit = (v: View): View => ({ turn: v.turn, tilt: Math.max(0.1, Math.min(1.35, v.tilt)) });
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top, d = drag.current;
    if (d) { setView(limit({ turn: d.view.turn - (x - d.x) * 0.008, tilt: d.view.tilt + (y - d.y) * 0.006 })); setAt(null); return; }
    let best: (typeof spots.current)[number] | null = null, far = 22;
    for (const p of spots.current) { const f = Math.hypot(p.x - x, p.y - y); if (f < far) { far = f; best = p; } }
    setAt((old) => (best && old?.r === best.r && old.c === best.c ? old : best));
  };
  const key = (e: React.KeyboardEvent) => {
    const by = ({ ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] } as Record<string, [number, number]>)[e.key];
    if (by) { e.preventDefault(); setView((v) => limit({ turn: v.turn + by[0], tilt: v.tilt + by[1] })); }
  };
  const value = at ? values[at.r]?.[at.c] : null, drop = () => { drag.current = null; };
  return (
    <figure className="series-chart">
      <figcaption>{title}</figcaption>
      <div id={id} className="curve-box surface-box">
        <canvas ref={canvas} style={{ width, height: HEIGHT }} tabIndex={0} role="img" aria-label={`${title}. Use the arrow keys to turn it. The table below has the numbers.`}
          onPointerDown={(e) => { const b = e.currentTarget.getBoundingClientRect(); drag.current = { x: e.clientX - b.left, y: e.clientY - b.top, view }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} onPointerLeave={() => setAt(null)} onDoubleClick={() => setView(START)} onKeyDown={key} />
        {at && value != null && <div className="curve-tip" style={{ top: Math.max(0, at.y - 54), ...(at.x > width / 2 ? { right: width - at.x + 12 } : { left: at.x + 12 }) }}><b>{rows[at.r]}, {columns[at.c]}</b><span>{text(value)}</span></div>}
      </div>
    </figure>
  );
}
