/**
 * Surfaces in three dimensions (D-144): one WebGL 2 painter for every surface in the app, no library. It draws into a hidden
 * canvas that the charts copy from, so that a screen full of them needs one graphics context only.
 */
import { luminance, mix, palette, rgb } from "../theme";

export interface View { turn: number; tilt: number; zoom: number }
export const START: View = { turn: -0.62, tilt: 0.5, zoom: 1 };
export type Spot = { x: number; y: number; far: number };
/** A point of the unit box around zero (x: columns, y: rows, z: value) as seen from a turned and tilted view. */
export function project(x: number, y: number, z: number, v: Pick<View, "turn" | "tilt">): Spot {
  const a = x * Math.cos(v.turn) - y * Math.sin(v.turn), b = x * Math.sin(v.turn) + y * Math.cos(v.turn);
  return { x: a, y: -(z * Math.cos(v.tilt)) - b * Math.sin(v.tilt), far: b * Math.cos(v.tilt) - z * Math.sin(v.tilt) };
}
/** How much smaller far things are. */
const DEPTH = 0.2;
/** `cy`: where the middle of the box is. It sits a little high, because the names stand below the box. */
export interface Frame { width: number; height: number; sx: number; sy: number; cy: number }
/** Whatever way it is turned, the box reaches 0.8 to each side of its middle at most: it always fits, with room for the names. */
export const frameOf = (width: number, height: number): Frame => ({ width, height, sx: Math.min((width - 130) / 1.6, height * 1.9), sy: (height - 34) / 1.6, cy: height / 2 - 10 });
export function place(x: number, y: number, z: number, v: View, f: Frame): Spot {
  const p = project(x, y, z, v), near = v.zoom / (1 + DEPTH * p.far);
  return { x: f.width / 2 + p.x * f.sx * near, y: f.cy + p.y * f.sy * near, far: p.far };
}

export interface Relief {
  /** values[row][column]; null leaves a hole. */
  values: (number | null)[][];
  /** Position of each row and column on any scale; evenly spread without it. */
  depth?: number[]; across?: number[];
  /** "one": the more, the stronger, in the accent colour. "two": green above zero, red below. */
  scale: "one" | "two";
  /** Points drawn between two rows, for rounder ridges. */
  smooth: number;
  /** Heights above this share of all values are cut off (1: none). */
  cap: number;
}
/** Everything about the numbers that does not change when the surface is turned. */
export interface Body { rows: number; cols: number; x: number[]; y: number[]; low: number; high: number; two: boolean; z: (v: number) => number; /** Heights of all drawn points, rounded rows included; NaN: a hole. */ h: Float32Array; steps: number; mesh: Float32Array; index: Uint32Array }
const evenly = (n: number): number[] => Array.from({ length: n }, (_, k) => k);
const spread = (p: number[]): number[] => { const a = Math.min(...p), b = Math.max(...p); return p.map((v) => (v - a) / (b - a || 1) - 0.5); };
const HIGH = 0.95, STRIDE = 9;

export function bodyOf(r: Relief): Body | null {
  const rows = r.values.length, cols = r.values[0]?.length ?? 0, flat: number[] = [];
  for (const row of r.values) for (const v of row) if (v !== null && Number.isFinite(v)) flat.push(v);
  if (rows < 2 || cols < 2 || flat.length < 4) return null;
  const two = r.scale === "two", sorted = (two ? flat.map(Math.abs) : flat).sort((a, b) => a - b), top = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * r.cap))]! || sorted[sorted.length - 1]!, low = two ? -top : sorted[0]!, high = top;
  const z = (v: number) => (two ? Math.max(-1, Math.min(1, v / (top || 1))) * 0.5 : Math.min(1, (v - low) / (high - low || 1)) - 0.5) * HIGH;
  const x = spread(r.across ?? evenly(cols)), y = spread(r.depth ?? evenly(rows)), s = Math.max(1, Math.round(r.smooth)), R = (rows - 1) * s + 1, n = R * cols;
  const h = new Float32Array(n), ys = new Float32Array(R);
  for (let a = 0; a < R; a++) {
    const k = Math.min(rows - 2, Math.floor(a / s)), t = a / s - k, w = s > 1 ? t * t * (3 - 2 * t) : t;
    ys[a] = y[k]! + (y[k + 1]! - y[k]!) * t;
    for (let c = 0; c < cols; c++) { const u = r.values[k]![c], v = r.values[k + 1]![c]; h[a * cols + c] = t === 0 ? (u == null ? NaN : z(u)) : t === 1 ? (v == null ? NaN : z(v)) : u == null || v == null ? NaN : z(u) + (z(v) - z(u)) * w; }
  }
  // x y z, normal, value (-1 to 1 or 0 to 1), column, row
  const mesh = new Float32Array(n * STRIDE), at = (a: number, c: number) => h[a * cols + c]!;
  for (let a = 0; a < R; a++) for (let c = 0; c < cols; c++) {
    const q = at(a, c), o = (a * cols + c) * STRIDE, or = (v: number) => (Number.isNaN(v) ? q : v), c0 = Math.max(0, c - 1), c1 = Math.min(cols - 1, c + 1), a0 = Math.max(0, a - 1), a1 = Math.min(R - 1, a + 1);
    const dx = (or(at(a, c1)) - or(at(a, c0))) / (x[c1]! - x[c0]! || 1), dy = (or(at(a1, c)) - or(at(a0, c))) / (ys[a1]! - ys[a0]! || 1), l = Math.hypot(dx, dy, 1);
    mesh.set([x[c]!, ys[a]!, Number.isNaN(q) ? 0 : q, -dx / l, -dy / l, 1 / l, two ? q / (0.5 * HIGH) : q / HIGH + 0.5, c, a / s], o);
  }
  const index: number[] = [];
  for (let a = 0; a < R - 1; a++) for (let c = 0; c < cols - 1; c++) {
    const i = a * cols + c, corners = [i, i + 1, i + cols, i + cols + 1];
    if (corners.some((k) => Number.isNaN(h[k]!))) continue;
    index.push(i, i + 1, i + cols, i + 1, i + cols + 1, i + cols);
  }
  return { rows, cols, x, y, low, high, two, z, h, steps: s, mesh, index: Uint32Array.from(index) };
}
/** Height of the surface between its points, on the triangles as they are drawn; `row` and `column` count from zero and may have decimals. */
export function heightAt(b: Body, row: number, column: number): number | null {
  const last = (b.rows - 1) * b.steps, a = Math.max(0, Math.min(last, row * b.steps)), c = Math.max(0, Math.min(b.cols - 1, column)), a0 = Math.min(last - 1, Math.floor(a)), c0 = Math.min(b.cols - 2, Math.floor(c)), t = a - a0, u = c - c0;
  const at = (r: number, k: number) => b.h[(a0 + r) * b.cols + c0 + k]!, p00 = at(0, 0), p01 = at(0, 1), p10 = at(1, 0), p11 = at(1, 1);
  if ([p00, p01, p10, p11].some(Number.isNaN)) return null;
  return t + u <= 1 ? p00 + (p01 - p00) * u + (p10 - p00) * t : p11 + (p10 - p11) * (1 - u) + (p01 - p11) * (1 - t);
}
/** Points close enough together that a line through them follows every fold of the surface. */
export function dense(b: Body, points: readonly { row: number; column: number }[]): { row: number; column: number }[] {
  if (points.length < 2) return [...points];
  const out = [points[0]!], most = Math.max(2, Math.floor(6000 / points.length));
  for (let k = 1; k < points.length; k++) {
    const p = points[k - 1]!, q = points[k]!, n = Math.max(1, Math.min(most, Math.ceil(6 * Math.max(Math.abs(q.row - p.row) * b.steps, Math.abs(q.column - p.column)))));
    for (let s = 1; s <= n; s++) out.push({ row: p.row + (q.row - p.row) * s / n, column: p.column + (q.column - p.column) * s / n });
  }
  return out;
}
export const between = (list: readonly number[], at: number): number => { const k = Math.max(0, Math.min(list.length - 2, Math.floor(at))); return list[k]! + (list[k + 1]! - list[k]!) * (at - k); };

const VERTEX = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float v; layout(location=3) in vec2 cell;
uniform vec4 angle; uniform vec4 frame; uniform float zoom, lift;
out vec3 normal; out float value; out vec2 grid;
void main() {
  vec2 q = vec2(p.x * angle.x - p.y * angle.y, p.x * angle.y + p.y * angle.x);
  vec2 s = vec2(q.x, -(p.z * angle.z) - q.y * angle.w);
  float away = q.y * angle.z - p.z * angle.w, w = (1.0 + ${DEPTH.toFixed(2)} * away) / zoom;
  gl_Position = vec4(s.x * frame.z * 2.0 / frame.x, -s.y * frame.w * 2.0 / frame.y + lift * w, away * 0.6 * w, w);
  // The light stays with the viewer when the surface is turned: right, up and towards the viewer.
  vec2 m = vec2(n.x * angle.x - n.y * angle.y, n.x * angle.y + n.y * angle.x);
  normal = vec3(m.x, n.z * angle.z + m.y * angle.w, n.z * angle.w - m.y * angle.z);
  value = v; grid = cell;
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec3 normal; in float value; in vec2 grid;
uniform vec3 calm, more, less, top, ink; uniform float two; uniform vec2 every; uniform vec4 flat_;
out vec4 colour;
void main() {
  if (flat_.a > 0.0) { colour = vec4(flat_.rgb * flat_.a, flat_.a); return; }
  float s = clamp(abs(value), 0.0, 1.0);
  vec3 c = two > 0.5 ? mix(calm, value > 0.0 ? more : less, pow(s, 0.55)) : mix(calm, more, 0.04 + 0.96 * s);
  c = mix(c, top, smoothstep(0.7, 1.0, s) * 0.3);
  vec3 n = normalize(normal);
  if (n.z < 0.0) n = -n;
  float light = 0.56 + 0.56 * max(dot(n, normalize(vec3(-0.5, 0.75, 0.45))), 0.0);
  c = c * light + ink * 0.10 * pow(max(dot(n, normalize(vec3(-0.25, 0.6, 0.76))), 0.0), 24.0);
  vec2 g = grid / every, d = abs(fract(g - 0.5) - 0.5) / max(fwidth(g), vec2(1e-5));
  float line = 1.0 - min(min(d.x, d.y), 1.0);
  colour = vec4(mix(c, ink, line * 0.2), 1.0);
}`;

interface Painter { canvas: HTMLCanvasElement | OffscreenCanvas; gl: WebGL2RenderingContext; at: Record<string, WebGLUniformLocation | null>; mesh: WebGLBuffer; index: WebGLBuffer; path: WebGLBuffer; body: Body | null }
let painter: Painter | null | undefined;
function start(): Painter | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl2", { antialias: true, premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader"); return s; };
  const p = gl.createProgram()!;
  gl.attachShader(p, shader(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
  gl.useProgram(p);
  const at: Painter["at"] = {};
  for (const n of ["angle", "frame", "zoom", "lift", "calm", "more", "less", "top", "ink", "two", "every", "flat_"]) at[n] = gl.getUniformLocation(p, n);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); painter = undefined; });
  return { canvas, gl, at, mesh: gl.createBuffer()!, index: gl.createBuffer()!, path: gl.createBuffer()!, body: null };
}
const vec = (hex: string) => rgb(hex).split(",").map((v) => Number(v) / 255) as [number, number, number];

/** A line on the surface, in box coordinates; faint where the surface is in front of it. */
export interface Track { points: { x: number; y: number; z: number }[]; color: string; width: number }

/** Draws the surface and the lines on it, and copies them into the chart. False when the browser has no WebGL 2. */
export function paint(g: CanvasRenderingContext2D, b: Body, v: View, f: Frame, dpr: number, tracks: readonly Track[] = []): boolean {
  if (painter === undefined) { try { painter = start(); } catch (e) { console.warn("3D surfaces are drawn flat:", e); painter = null; } }
  if (!painter) return false;
  const { canvas, gl, at } = painter, w = Math.round(f.width * dpr), h = Math.round(f.height * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const layout = (buffer: WebGLBuffer) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); [[0, 3, 0], [1, 3, 3], [2, 1, 6], [3, 2, 7]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l!); gl.vertexAttribPointer(l!, n!, gl.FLOAT, false, STRIDE * 4, o! * 4); }); };
  layout(painter.mesh); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, painter.index);
  if (painter.body !== b) { gl.bufferData(gl.ARRAY_BUFFER, b.mesh, gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.index, gl.DYNAMIC_DRAW); painter.body = b; }
  gl.uniform4f(at.angle!, Math.cos(v.turn), Math.sin(v.turn), Math.cos(v.tilt), Math.sin(v.tilt)); gl.uniform4f(at.frame!, f.width, f.height, f.sx, f.sy); gl.uniform1f(at.zoom!, v.zoom); gl.uniform1f(at.lift!, 1 - 2 * f.cy / f.height);
  const light = luminance(palette.surface) > 0.5, set = (n: string, hex: string) => gl.uniform3f(at[n]!, ...vec(hex));
  set("calm", b.two ? mix(palette.surface, palette.neutral, light ? 0.35 : 0.42) : mix(palette.surface, palette.accent, light ? 0.18 : 0.2));
  set("more", b.two ? palette.up : palette.accent); set("less", palette.down); set("top", light ? "#1d1c19" : "#ffffff"); set("ink", palette.text);
  gl.uniform1f(at.two!, b.two ? 1 : 0);
  // At most about two dozen lines each way.
  gl.uniform2f(at.every!, Math.max(1, Math.ceil(b.cols / 24)), Math.max(1, Math.ceil(b.rows / 24)));
  gl.uniform4f(at.flat_!, 0, 0, 0, 0);
  gl.drawElements(gl.TRIANGLES, b.index.length, gl.UNSIGNED_INT, 0);
  // Lines wider than one pixel are bands made of triangles, laid out in the plane of the screen and lifted a little.
  for (const t of tracks) {
    const data: number[] = [], spots = t.points.map((p) => place(p.x, p.y, p.z, v, f));
    t.points.forEach((p, k) => {
      const a = spots[Math.max(0, k - 1)]!, c = spots[Math.min(spots.length - 1, k + 1)]!, l = Math.hypot(c.x - a.x, c.y - a.y) || 1, nx = -(c.y - a.y) / l * t.width / 2, ny = (c.x - a.x) / l * t.width / 2;
      for (const s of [1, -1]) {
        // A step on the screen back into the box: sideways along the screen's axes at the same distance.
        const near = v.zoom / (1 + DEPTH * spots[k]!.far), ex = s * nx / (f.sx * near), ey = -s * ny / (f.sy * near), ct = Math.cos(v.turn), st = Math.sin(v.turn), cl = Math.cos(v.tilt), sl = Math.sin(v.tilt);
        const bx = ex, by = ey * sl, bz = ey * cl, lift = 0.014;
        data.push(p.x + bx * ct + by * st - lift * st * cl, p.y - bx * st + by * ct - lift * ct * cl, p.z + bz + lift * sl, 0, 0, 1, 0, 0, 0);
      }
    });
    layout(painter.path); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(data), gl.DYNAMIC_DRAW);
    // First faintly over everything, then fully where nothing is in front: a line behind a hill still shows its way.
    for (const [alpha, test] of [[0.28, gl.ALWAYS], [1, gl.LEQUAL]] as const) { gl.depthFunc(test); gl.depthMask(alpha === 1); gl.uniform4f(at.flat_!, ...vec(t.color), alpha); gl.drawArrays(gl.TRIANGLE_STRIP, 0, data.length / STRIDE); }
  }
  g.drawImage(canvas as CanvasImageSource, 0, 0, w, h, 0, 0, f.width, f.height);
  return true;
}
