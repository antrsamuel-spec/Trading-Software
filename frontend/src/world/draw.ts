/** Signs on top of the globe and the flat map (D-144): lanes, straits, storms, earthquakes, ports, ships. Both views hand in
 * how a place becomes a point on the screen, so everything looks the same on both. */
import { COMPARE_COLORS, fonts, palette, rgba } from "../theme";
import type { ShipKind } from "./ships";

export type MarkKind = "strait" | "storm" | "quake" | "port" | "ship";
export interface Mark {
  id: string; kind: MarkKind; lon: number; lat: number; name: string; text: string;
  /** Half the size of the sign in pixels. */ size: number;
  /** Written next to the sign while there is room. */ label?: string;
  /** Storms: the way so far. */ track?: readonly [number, number][];
  /** Ships: heading in degrees, null when lying still or unknown. */ course?: number | null; ship?: ShipKind;
}
export type Project = (lon: number, lat: number) => { x: number; y: number; front: boolean };
export interface Lane { name: string; km: number; points: number[] }

/** One colour per kind of thing, the same in the buttons, on the map and in the lists. */
export const MARK_COLORS: Record<MarkKind | "lane", () => string> = {
  strait: () => palette.accent, storm: () => COMPARE_COLORS[1]!, quake: () => COMPARE_COLORS[2]!, port: () => palette.text, ship: () => COMPARE_COLORS[3]!, lane: () => palette.muted,
};
export const SHIP_COLORS: Record<ShipKind, () => string> = { tanker: () => COMPARE_COLORS[0]!, cargo: () => COMPARE_COLORS[3]!, passenger: () => COMPARE_COLORS[5]!, other: () => palette.muted };

const TAU = Math.PI * 2;
/** A dark edge under every sign keeps it readable on clouds, sand and sea. */
function edged(ctx: CanvasRenderingContext2D, color: string, width: number, path: () => void, fill = false): void {
  ctx.beginPath(); path();
  ctx.strokeStyle = rgba(palette.bg, 0.75); ctx.lineWidth = width + 2.5; ctx.stroke();
  if (fill) { ctx.fillStyle = color; ctx.fill(); } else { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); }
}

function sign(ctx: CanvasRenderingContext2D, m: Mark, x: number, y: number, on: boolean): void {
  const color = m.kind === "ship" ? SHIP_COLORS[m.ship ?? "other"]() : MARK_COLORS[m.kind](), s = m.size;
  if (m.kind === "strait") {
    ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fillStyle = rgba(color, on ? 0.45 : 0.2); ctx.fill();
    edged(ctx, color, on ? 2.5 : 1.5, () => ctx.arc(x, y, s, 0, TAU));
  } else if (m.kind === "storm") {
    // The usual sign for a storm: a disc with two arms.
    for (const turn of [0, Math.PI]) edged(ctx, color, 2, () => ctx.arc(x + Math.cos(turn) * s * 0.5, y + Math.sin(turn) * s * 0.5, s, turn + Math.PI, turn + Math.PI * 1.75));
    edged(ctx, color, 1, () => ctx.arc(x, y, s * 0.55, 0, TAU), true);
  } else if (m.kind === "quake") {
    ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fillStyle = rgba(color, 0.22); ctx.fill();
    edged(ctx, color, 1.2, () => ctx.arc(x, y, s, 0, TAU));
    ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fillStyle = color; ctx.fill();
  } else if (m.kind === "port") {
    edged(ctx, color, 1.5, () => ctx.rect(x - s, y - s, s * 2, s * 2));
  } else if (m.course === null || m.course === undefined) {
    edged(ctx, color, 0.5, () => ctx.arc(x, y, s * 0.6, 0, TAU), true);
  } else {
    const a = (m.course * Math.PI) / 180, p = (r: number, t: number) => [x + Math.sin(a + t) * r, y - Math.cos(a + t) * r] as const;
    edged(ctx, color, 0.5, () => { ctx.moveTo(...p(s * 1.35, 0)); ctx.lineTo(...p(s, 2.5)); ctx.lineTo(...p(s * 0.45, Math.PI)); ctx.lineTo(...p(s, -2.5)); ctx.closePath(); }, true);
  }
  if (on && m.kind !== "strait") { ctx.beginPath(); ctx.arc(x, y, s + 5, 0, TAU); ctx.strokeStyle = palette.text; ctx.lineWidth = 1.5; ctx.stroke(); }
}

/** A line over the ground; parts on the far side, and the jump across the map's edge, are left out. */
function trace(ctx: CanvasRenderingContext2D, project: Project, points: Iterable<readonly [number, number]>, far: number): void {
  let before: { x: number; y: number; front: boolean } | null = null;
  ctx.beginPath();
  for (const [lon, lat] of points) {
    const p = project(lon, lat);
    if (p.front && before?.front && Math.abs(p.x - before.x) < far) ctx.lineTo(p.x, p.y); else if (p.front) ctx.moveTo(p.x, p.y);
    before = p;
  }
  ctx.stroke();
}
function* pairs(points: readonly number[]): Generator<[number, number]> { for (let i = 0; i < points.length; i += 2) yield [points[i]! / 100, points[i + 1]! / 100]; }

export interface Scenery { marks: readonly Mark[]; lanes: readonly Lane[]; hover: string | null; chosen: string | null }
/** Draws everything on a cleared canvas of w by h CSS pixels. */
export function drawScenery(ctx: CanvasRenderingContext2D, project: Project, s: Scenery, w: number, h: number): void {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (s.lanes.length) {
    ctx.setLineDash([1.5, 5]);
    for (const [color, width] of [[rgba(palette.bg, 0.6), 3.2], [rgba(palette.text, 0.75), 1.6]] as const) { ctx.strokeStyle = color; ctx.lineWidth = width; for (const l of s.lanes) trace(ctx, project, pairs(l.points), w / 2); }
    ctx.setLineDash([]);
  }
  const seen: { m: Mark; x: number; y: number }[] = [];
  for (const m of s.marks) {
    if (m.track && m.track.length > 1) { ctx.strokeStyle = rgba(MARK_COLORS.storm(), 0.85); ctx.lineWidth = 1.5; trace(ctx, project, m.track, w / 2); }
    const p = project(m.lon, m.lat);
    if (p.front && p.x > -20 && p.y > -20 && p.x < w + 20 && p.y < h + 20) seen.push({ m, x: p.x, y: p.y });
  }
  const lit = (m: Mark) => m.id === s.hover || m.id === s.chosen;
  for (const { m, x, y } of seen) if (!lit(m)) sign(ctx, m, x, y, false);
  for (const { m, x, y } of seen) if (lit(m)) sign(ctx, m, x, y, true);
  // Names, the chosen one first, then in the order given; one that would cover another is left out.
  ctx.font = `600 11px ${fonts.ui}`; ctx.textBaseline = "middle"; ctx.textAlign = "left";
  const taken: [number, number, number, number][] = [];
  for (const { m, x, y } of [...seen.filter((v) => lit(v.m)), ...seen.filter((v) => !lit(v.m))]) {
    const text = m.label ?? (lit(m) ? m.name : "");
    if (!text) continue;
    const wide = ctx.measureText(text).width, left = x + m.size + 6 + wide > w ? x - m.size - 6 - wide : x + m.size + 6;
    if (left < 2 || y < 8 || y > h - 8 || taken.some(([a, b, c, d]) => left < c && left + wide > a && y - 8 < d && y + 8 > b)) continue;
    taken.push([left - 3, y - 8, left + wide + 3, y + 8]);
    ctx.strokeStyle = rgba(palette.bg, 0.85); ctx.lineWidth = 3.5; ctx.strokeText(text, left, y);
    ctx.fillStyle = palette.text; ctx.fillText(text, left, y);
  }
}
/** The sign under the pointer: the nearest one within reach. */
export function markAt(project: Project, marks: readonly Mark[], x: number, y: number): Mark | null {
  let best: Mark | null = null, near = Infinity;
  for (const m of marks) {
    const p = project(m.lon, m.lat), d = Math.hypot(p.x - x, p.y - y);
    if (p.front && d < Math.max(9, m.size + 4) && d - m.size * 0.3 < near) { near = d - m.size * 0.3; best = m; }
  }
  return best;
}
