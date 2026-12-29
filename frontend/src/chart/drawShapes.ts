/**
 * The shape of a drawing in pixels (D-122): lines, filled areas and texts. The chart draws this list and the mouse is
 * tested against the same list, so what can be clicked is exactly what can be seen. No canvas in here: it can be tested.
 */
import type { VwapPoint } from "./anchoredVwap";
import type { ProfileRow } from "./volumeProfile";
import type { Drawing, Point } from "./drawings";

export type Xy = [number, number];
/** main = the drawing's own colour; up and down = the theme's buyer and seller colours. */
export type Tone = "main" | "up" | "down";
export type Prim =
  | { t: "line"; pts: Xy[]; tone: Tone; alpha?: number; width?: number; dash?: boolean }
  | { t: "area"; pts: Xy[]; tone: Tone; alpha: number; /** A profile bar: the grid lines stop at it. */ solid?: boolean }
  | { t: "dot"; at: Xy; tone: Tone }
  | { t: "text"; at: Xy; lines: string[]; size: number; tone: Tone; align: "left" | "center"; boxed: boolean; faint?: boolean };

export interface ShapeContext {
  xy: (p: Point) => Xy | null;
  width: number;
  height: number;
  /** A price written like the price axis writes it. */
  price: (v: number) => string;
  /** Bars between two moments, or null while no bars are loaded. */
  bars: (from: number, to: number) => number | null;
  /** The volume-weighted average from a moment on (anchored VWAP). */
  anchored?: (from: number) => VwapPoint[] | null;
  /** How much traded at each price between two moments. */
  profile?: (from: number, to: number) => { rows: ProfileRow[]; used: number } | null;
}

/** Retracement levels of the Fibonacci tool: 0 at the end of the move, 1 at its start. */
export const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;
/** Extension levels: 0 at the end of the pullback, 1 = the first move repeated from there. */
export const FIB_EXT_LEVELS = [0, 0.618, 1, 1.618, 2.618] as const;

export const pointsOf = (d: Drawing): Point[] => [d.a, ...(d.b ? [d.b] : []), ...(d.more ?? [])];
export function withPoints(d: Drawing, pts: readonly Point[]): Drawing {
  const next: Drawing = { ...d, a: pts[0]! };
  if (pts[1]) next.b = pts[1]; else delete next.b;
  if (pts.length > 2) next.more = pts.slice(2); else delete next.more;
  return next;
}

/** The line from a through b, continued past the edges of the pane (forwards, or both ways). */
export function extend(a: Xy, b: Xy, ctx: Pick<ShapeContext, "width" | "height">, both: boolean): [Xy, Xy] {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  if (!len) return [a, b];
  const far = ((ctx.width + ctx.height + Math.abs(a[0]) + Math.abs(a[1])) * 2) / len;
  return [both ? [a[0] - dx * far, a[1] - dy * far] : a, [a[0] + dx * far, a[1] + dy * far]];
}

const signed = (v: number, text: string) => `${v >= 0 ? "+" : "−"}${text}`;
/** Percent change between two prices, with its sign. */
export function percentText(from: number, to: number): string {
  const pct = from !== 0 ? ((to - from) / Math.abs(from)) * 100 : 0;
  return signed(to - from, `${Math.abs(pct).toFixed(2)}%`);
}
export const barsText = (n: number): string => `${n} bar${Math.abs(n) === 1 ? "" : "s"}`;
export function durationText(seconds: number): string {
  const m = Math.round(Math.abs(seconds) / 60);
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), min = m % 60;
  return [d ? `${d}d` : "", h ? `${h}h` : "", min || (!d && !h) ? `${min}m` : ""].filter(Boolean).join(" ");
}

/** Reward divided by risk of a long or short position drawing; null when the stop sits on the entry. */
export function riskReward(d: Drawing): number | null {
  const stop = d.more?.[0];
  if (!d.b || !stop) return null;
  const risk = Math.abs(d.a.price - stop.price);
  return risk > 0 ? Math.abs(d.b.price - d.a.price) / risk : null;
}
/** The same position with its target moved so that reward = ratio x risk. */
export function withRiskReward(d: Drawing, ratio: number): Drawing {
  const stop = d.more?.[0];
  if (!d.b || !stop || !(ratio > 0)) return d;
  const risk = Math.abs(d.a.price - stop.price);
  return { ...d, b: { ...d.b, price: d.a.price + (d.kind === "short" ? -1 : 1) * ratio * risk } };
}
/** Target and stop stay on their own side of the entry and share the right edge. `moved` = index of the point just dragged. */
export function tidyPosition(d: Drawing, moved = -1): Drawing {
  const stop = d.more?.[0];
  if ((d.kind !== "long" && d.kind !== "short") || !d.b || !stop) return d;
  const up = d.kind === "long", entry = d.a.price, right = moved === 2 ? stop.time : d.b.time;
  const above = (p: number) => Math.max(p, entry), below = (p: number) => Math.min(p, entry);
  return { ...d, b: { time: right, price: up ? above(d.b.price) : below(d.b.price) },
    more: [{ time: right, price: up ? below(stop.price) : above(stop.price) }] };
}

export const TEXT_SIZES = [12, 16, 24, 36] as const;
export const LINE_HEIGHT = 1.3;
type TextPrim = Extract<Prim, { t: "text" }>;
/** Room a text takes: the mono font is 0.6 of its size wide. */
export function textBox(p: TextPrim): { x: number; y: number; w: number; h: number } {
  const w = Math.max(...p.lines.map((l) => l.length), 1) * p.size * 0.6 + 8;
  return { x: p.align === "center" ? p.at[0] - w / 2 : p.at[0], y: p.at[1], w, h: p.lines.length * p.size * LINE_HEIGHT + 4 };
}

const rect = (a: Xy, b: Xy): Xy[] => [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]];
const closed = (pts: Xy[]): Xy[] => [...pts, pts[0]!];
const L = (pts: Xy[], more: Partial<Extract<Prim, { t: "line" }>> = {}): Prim => ({ t: "line", pts, tone: "main", ...more });
const label = (x: number, y: number, text: string, tone: Tone = "main", align: "left" | "center" = "left", boxed = false): Prim =>
  ({ t: "text", at: [x, y], lines: [text], size: 11, tone, align, boxed });

/** Drawings that need only their first point (or, for a stroke, all of them). */
function simpleShape(d: Drawing, xy: Xy[], ctx: ShapeContext): Prim[] | null {
  const a = xy[0]!;
  switch (d.kind) {
    case "avwap": case "avwapbands": {
      const points = ctx.anchored?.(d.a.time);
      if (!points?.length) return [label(a[0], a[1], "VWAP: its start is older than the loaded candles", "main", "left", true)];
      const along = (times: number) => points.map((p) => ctx.xy({ time: p.time, price: p.mean + times * p.spread })).filter((p): p is Xy => p !== null);
      const last = points[points.length - 1]!, end = along(0)[along(0).length - 1];
      return [...(d.kind === "avwapbands" ? [-2, -1, 1, 2] : []).map((k) => L(along(k), { dash: true, alpha: 0.6 })), L(along(0)),
        ...(end ? [label(Math.min(end[0] + 4, ctx.width - 56), end[1] - 16, ctx.price(last.mean))] : [])];
    }
    case "hline": return [L([[0, a[1]], [ctx.width, a[1]]])];
    case "ray": return [L([a, [Math.max(ctx.width, a[0]), a[1]]]), { t: "dot", at: a, tone: "main" }];
    case "vline": return [L([[a[0], 0], [a[0], ctx.height]])];
    case "cross": return [L([[0, a[1]], [ctx.width, a[1]]]), L([[a[0], 0], [a[0], ctx.height]])];
    case "text": return [words(d, a, false)];
    case "pricelabel": return [L([a, [a[0] + 12, a[1] - 12]]), label(a[0] + 12, a[1] - 30, ctx.price(d.a.price), "main", "left", true)];
    case "arrowup": case "arrowdown": {
      const s = d.kind === "arrowup" ? 1 : -1;   // the tip touches the point
      const glyph: Xy[] = [[0, 0], [8, 10], [3, 10], [3, 22], [-3, 22], [-3, 10], [-8, 10]];
      return [{ t: "area", pts: glyph.map(([x, y]): Xy => [a[0] + x, a[1] + y * s]), tone: "main", alpha: 1 }];
    }
    case "flag": return [L([a, [a[0], a[1] - 26]]),
      { t: "area", pts: [[a[0], a[1] - 26], [a[0] + 16, a[1] - 20], [a[0], a[1] - 14]], tone: "main", alpha: 1 }];
    case "brush": return [L(xy)];
    case "highlighter": return [L(xy, { width: 14, alpha: 0.3 })];
    default: return null;
  }
}

function words(d: Drawing, at: Xy, boxed: boolean): Prim {
  return { t: "text", at, lines: (d.text || "Text").split("\n"), size: d.size ?? 16, tone: "main", align: "left", boxed, faint: !d.text };
}

function rangeShape(d: Drawing, a: Xy, b: Xy, to: Point, ctx: ShapeContext): Prim[] {
  const dates = d.kind === "daterange";
  const tone: Tone = dates || d.color ? "main" : to.price >= d.a.price ? "up" : "down";
  const change = to.price - d.a.price, n = ctx.bars(d.a.time, to.time);
  const money = `${signed(change, ctx.price(Math.abs(change)))} (${percentText(d.a.price, to.price)})`;
  const bars = n === null ? [] : [barsText(n)];
  const text = (dates ? [...bars, durationText(to.time - d.a.time)] : d.kind === "measure" ? [money, ...bars] : [money]).join(" · ");
  const frame = dates ? rect([a[0], 0], [b[0], ctx.height]) : rect(a, b);
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const y = dates ? my + 6 : change >= 0 ? Math.max(2, Math.min(a[1], b[1]) - 22) : Math.min(ctx.height - 20, Math.max(a[1], b[1]) + 4);
  return [{ t: "area", pts: frame, tone, alpha: 0.14 }, L(closed(frame), { tone, alpha: 0.6, width: 1 }),
    L(dates ? [[a[0], my], [b[0], my]] : [[mx, a[1]], [mx, b[1]]], { tone }), label(mx, y, text, tone, "center", true)];
}

/** Bars from the left edge of the range, as long as the range is wide at most, and the point of control across it. */
function profileShape(d: Drawing, a: Xy, b: Xy, to: Point, ctx: ShapeContext): Prim[] {
  const left = Math.min(a[0], b[0]), right = Math.max(a[0], b[0]), edges: Prim[] = [a[0], b[0]].map((x) => ({ t: "line", pts: [[x, 0], [x, ctx.height]], tone: "main", alpha: 0.35, dash: true }));
  const got = ctx.profile?.(d.a.time, to.time);
  if (!got) return [...edges, { t: "text", at: [left, a[1]], lines: ["no loaded candles in this range"], size: 11, tone: "main", align: "left", boxed: true }];
  const most = Math.max(...got.rows.map((r) => r.volume)), out: Prim[] = [...edges];
  for (const r of got.rows) {
    const top = ctx.xy({ time: d.a.time, price: r.to })?.[1], floor = ctx.xy({ time: d.a.time, price: r.from })?.[1];
    if (top === undefined || floor === undefined || r.volume <= 0) continue;
    const end = left + (right - left) * (r.volume / most), low = Math.max(top + 1, floor - 1);
    out.push({ t: "area", pts: [[left, top], [end, top], [end, low], [left, low]], tone: "main", alpha: r.tag === "POC" ? 0.6 : r.area ? 0.32 : 0.16, solid: true });
    if (r.tag === "POC") {
      const price = (r.from + r.to) / 2, y = (top + floor) / 2;
      out.push({ t: "line", pts: [[left, y], [right, y]], tone: "main", dash: true },
        { t: "text", at: [left + 4, top - 15], lines: [`POC ${ctx.price(price)} · ${got.used} candles, estimated`], size: 11, tone: "main", align: "left", boxed: true });
    }
  }
  return out;
}

export function shapeOf(d: Drawing, ctx: ShapeContext): Prim[] {
  const pts = pointsOf(d), placed = pts.map(ctx.xy);
  if (placed.some((p) => p === null)) return [];
  const xy = placed as Xy[], a = xy[0]!, b = xy[1], c = xy[2], to = pts[1], third = pts[2];
  const simple = simpleShape(d, xy, ctx);
  if (simple) return simple;
  if (!b || !to) return [];
  switch (d.kind) {
    case "trend": return [L([a, b])];
    case "tray": return [L(extend(a, b, ctx, false))];
    case "extended": return [L(extend(a, b, ctx, true))];
    case "arrow": {
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const barb = (turn: number): Xy => [b[0] - 11 * Math.cos(angle + turn), b[1] - 11 * Math.sin(angle + turn)];
      return [L([a, b]), L([barb(0.45), b, barb(-0.45)])];
    }
    case "box": return [{ t: "area", pts: rect(a, b), tone: "main", alpha: 0.12 }, L(closed(rect(a, b)))];
    case "ellipse": {
      const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, rx = Math.abs(b[0] - a[0]) / 2, ry = Math.abs(b[1] - a[1]) / 2;
      const ring = Array.from({ length: 48 }, (_, i): Xy => [cx + rx * Math.cos((i * Math.PI) / 24), cy + ry * Math.sin((i * Math.PI) / 24)]);
      return [{ t: "area", pts: ring, tone: "main", alpha: 0.12 }, L(closed(ring))];
    }
    case "note": return [L([a, b]), { t: "dot", at: a, tone: "main" }, words(d, b, true)];
    case "fib": {
      const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]);
      return [L([a, b], { alpha: 0.4, dash: true }), ...FIB_LEVELS.flatMap((r): Prim[] => {
        const price = to.price + (d.a.price - to.price) * r, y = ctx.xy({ time: d.a.time, price })?.[1];
        return y === undefined ? [] : [L([[x0, y], [x1, y]], { alpha: r === 0 || r === 1 ? 1 : 0.6 }), label(x0, y - 17, `${r} (${ctx.price(price)})`)];
      })];
    }
    case "measure": case "pricerange": case "daterange": return rangeShape(d, a, b, to, ctx);
    case "frvp": return profileShape(d, a, b, to, ctx);
  }
  if (!c || !third) return [L([a, b])];   // the third point is still to be clicked
  switch (d.kind) {
    case "triangle": return [{ t: "area", pts: [a, b, c], tone: "main", alpha: 0.12 }, L([a, b, c, a])];
    case "channel": {
      const on = b[0] === a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (c[0] - a[0])) / (b[0] - a[0]);
      const s = c[1] - on, a2: Xy = [a[0], a[1] + s], b2: Xy = [b[0], b[1] + s];
      return [{ t: "area", pts: [a, b, b2, a2], tone: "main", alpha: 0.1 }, L([a, b]), L([a2, b2]),
        L([[a[0], a[1] + s / 2], [b[0], b[1] + s / 2]], { dash: true, alpha: 0.5 })];
    }
    case "pitchfork": {
      const m: Xy = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], v: Xy = [m[0] - a[0], m[1] - a[1]];
      return [L([b, c], { alpha: 0.6 }), L(extend(a, m, ctx, false)), ...[b, c].map((p) => L(extend(p, [p[0] + v[0], p[1] + v[1]], ctx, false)))];
    }
    case "fibext": {
      const x0 = Math.min(b[0], c[0]), x1 = Math.max(b[0], c[0]) + Math.max(60, Math.abs(b[0] - a[0]));
      return [L([a, b, c], { alpha: 0.4, dash: true }), ...FIB_EXT_LEVELS.flatMap((r): Prim[] => {
        const price = third.price + (to.price - d.a.price) * r, y = ctx.xy({ time: third.time, price })?.[1];
        return y === undefined ? [] : [L([[x0, y], [x1, y]], { alpha: r === 0 || r === 1 ? 1 : 0.6 }), label(x0, y - 17, `${r} (${ctx.price(price)})`)];
      })];
    }
    case "long": case "short": {
      const ratio = riskReward(d), mx = (a[0] + b[0]) / 2, up = d.kind === "long";
      return [
        { t: "area", pts: rect(a, b), tone: "up", alpha: 0.16 }, { t: "area", pts: rect(a, [b[0], c[1]]), tone: "down", alpha: 0.16 },
        L([[a[0], b[1]], [b[0], b[1]]], { tone: "up" }), L([[a[0], c[1]], [b[0], c[1]]], { tone: "down" }), L([a, [b[0], a[1]]]),
        label(mx, up ? b[1] - 20 : b[1] + 4, `Target ${ctx.price(to.price)} (${percentText(d.a.price, to.price)})`, "up", "center", true),
        label(mx, up ? c[1] + 4 : c[1] - 20, `Stop ${ctx.price(third.price)} (${percentText(d.a.price, third.price)})`, "down", "center", true),
        label(mx, a[1] - 9, `Risk : reward 1 : ${ratio === null ? "–" : ratio.toFixed(2)}`, "main", "center", true),
      ];
    }
  }
  return [];
}

/** Distance from point p to the segment a-b, in pixels. */
export function segmentDistance(p: Xy, a: Xy, b: Xy): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

export function insidePolygon(p: Xy, poly: readonly Xy[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** "edge" = on a line, a text or a solid mark; "area" = only inside a see-through fill; null = not on the shape. */
export function hitShape(prims: readonly Prim[], p: Xy, reach = 6): "edge" | "area" | null {
  let area = false;
  for (const s of prims) {
    if (s.t === "line") {
      const near = Math.max(reach, (s.width ?? 0) / 2);
      for (let i = 1; i < s.pts.length; i++) if (segmentDistance(p, s.pts[i - 1]!, s.pts[i]!) <= near) return "edge";
    } else if (s.t === "dot") {
      if (Math.hypot(p[0] - s.at[0], p[1] - s.at[1]) <= reach) return "edge";
    } else if (s.t === "text") {
      const r = textBox(s);
      if (p[0] >= r.x && p[0] <= r.x + r.w && p[1] >= r.y && p[1] <= r.y + r.h) return "edge";
    } else {
      const inside = insidePolygon(p, s.pts);
      // A solid mark (arrow, flag) is small: its outline counts too.
      if (s.alpha === 1 && (inside || s.pts.some((q, i) => segmentDistance(p, q, s.pts[(i + 1) % s.pts.length]!) <= reach))) return "edge";
      area ||= inside;
    }
  }
  return area ? "area" : null;
}

/** Where the round grips of a selected drawing sit, one per point that can be dragged. Brush strokes only move as a whole. */
export function gripsOf(d: Drawing, ctx: ShapeContext): Xy[] {
  if (d.kind === "brush" || d.kind === "highlighter") return [];
  const pts = pointsOf(d).map(ctx.xy);
  if (pts.some((p) => p === null)) return [];
  const at = pts as Xy[], clamp = (v: number, hi: number) => Math.max(12, Math.min(hi - 12, v));
  if (d.kind === "avwap" || d.kind === "avwapbands") {
    const first = ctx.anchored?.(d.a.time)?.[0], xy = first && ctx.xy({ time: first.time, price: first.mean });
    return [xy ?? at[0]!];
  }
  if (d.kind === "hline") return [[clamp(at[0]![0], ctx.width), at[0]![1]]];
  if (d.kind === "vline") return [[at[0]![0], clamp(at[0]![1], ctx.height)]];
  return at;
}
