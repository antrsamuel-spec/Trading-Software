/** Strikes over time behind the price: strips for strength, lines for levels, candles in front (D-144). */
import { useEffect, useMemo, useRef, useState } from "react";

import { useRoom } from "../chart/useRoom";
import { formatClock, formatFull, formatTick, type Zone } from "../format";
import type { Candle } from "../terminal/compare";
import { fonts, palette, rgb, rgba, useThemeVersion } from "../theme";
import { ticksOf } from "./XYChart";

export interface FieldLine { name: string; color: string; points: { time: number; value: number | null }[]; dashed?: boolean; /** Second and third in rank: thin and without a name. */ thin?: boolean; /** Stays at one price for a while, then at another: level pieces without a line between them. */ steps?: boolean; /** Two points further apart than this share are not joined: the level jumped to another place. */ jump?: number }
interface Props {
  id: string; title: string; zone: Zone;
  /** Middle of every column in seconds, evenly spaced. */
  times: readonly number[];
  /** Price of every row, rising. */
  prices: readonly number[];
  /** values[row][column] */
  values: readonly ArrayLike<number>[];
  /** The value with the full colour. */
  peak: number;
  /** "two": green above zero, red below. */
  scale: "one" | "two";
  /** The rows are points of one surface. Otherwise every row is a strip of its own (a strike). */
  solid?: boolean;
  candles?: readonly Candle[];
  lines?: readonly FieldLine[];
  /** Lowest and highest price shown at first. */
  range: readonly [number, number];
  priceText: (v: number) => string;
  tip: (row: number, column: number) => React.ReactNode;
  names?: [string, string];
  /** With plenty of room; a small panel makes it lower. */
  height?: number;
  /** Height of what belongs to it and stands under it. */
  below?: number;
  /** Replay: columns after this one stay dark. */
  upTo?: number;
  mark?: { time: number; name: string };
}
const PAD = { right: 70, top: 8, bottom: 22 }, STEPS = [5, 15, 30, 60, 120, 180, 240, 360, 720, 1440, 2880, 10_080].map((m) => m * 60);
const fit = (el: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D => {
  const dpr = window.devicePixelRatio || 1, g = el.getContext("2d")!;
  if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  return g;
};

/** Prices over time with a field behind them (D-144): how strong something is at every price and every moment. */
export function FieldChart({ id, title, zone, times, prices, values, peak, scale, solid = false, candles = [], lines = [], range, priceText, tip, names, height: wanted = 420, below = 0, upTo, mark }: Props) {
  const base = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), drag = useRef<{ y: number; view: readonly [number, number] } | null>(null), { width, height } = useRoom(base, wanted, 240, below), theme = useThemeVersion();
  const [own, setOwn] = useState<readonly [number, number] | null>(null), [at, setAt] = useState<{ x: number; y: number } | null>(null), [low, high] = own ?? range;
  const n = times.length, step = n > 1 ? times[1]! - times[0]! : 300, first = (times[0] ?? 0) - step / 2, w = width - PAD.right, h = height - PAD.top - PAD.bottom, last = Math.min(n - 1, upTo ?? n - 1);
  const X = (t: number) => (t - first) / (n * step) * w, Y = (p: number) => PAD.top + (high - p) / (high - low || 1) * h;

  // The field is painted into small pictures once per change of its numbers, and stretched when the window moves.
  const strips = useMemo(() => {
    if (typeof document === "undefined" || !n || !values.length) return null;
    const more = rgb(scale === "two" ? palette.up : palette.accent).split(",").map(Number), less = rgb(palette.down).split(",").map(Number);
    const picture = (rows: readonly ArrayLike<number>[]) => {
      const c = document.createElement("canvas"), g = c.getContext("2d")!, img = g.createImageData(n, rows.length);
      c.width = n; c.height = rows.length;
      rows.forEach((row, r) => { for (let k = 0; k <= last; k++) {
        const v = row[k]!, s = Math.min(1, Math.abs(v) / (peak || 1)), o = (r * n + k) * 4, colour = v >= 0 ? more : less;
        img.data[o] = colour[0]!; img.data[o + 1] = colour[1]!; img.data[o + 2] = colour[2]!; img.data[o + 3] = s < 0.002 ? 0 : Math.round(255 * (solid ? 0.78 * s ** 0.75 : 0.66 * Math.sqrt(s)));
      } });
      g.putImageData(img, 0, 0);
      return c;
    };
    return solid ? [picture([...values].reverse())] : values.map((row) => picture([row]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, peak, scale, solid, n, last, theme]);

  useEffect(() => {
    const el = base.current;
    if (!el) return;
    const g = fit(el, width, height), grid = ticksOf(low, high, h / 44);
    g.save(); g.beginPath(); g.rect(0, PAD.top, w, h); g.clip();
    g.strokeStyle = palette.grid; g.lineWidth = 1;
    for (const p of grid) { g.beginPath(); g.moveTo(0, Math.round(Y(p)) + 0.5); g.lineTo(w, Math.round(Y(p)) + 0.5); g.stroke(); }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    if (strips && solid) { const top = Y(prices[prices.length - 1]!), half = (Y(prices[0]!) - top) / Math.max(1, prices.length - 1) / 2; g.drawImage(strips[0]!, 0, top - half, w, Y(prices[0]!) - top + 2 * half); }
    if (strips && !solid) prices.forEach((p, r) => {
      const y = Y(p), up = r + 1 < prices.length ? (y - Y(prices[r + 1]!)) / 2 : Infinity, down = r > 0 ? (Y(prices[r - 1]!) - y) / 2 : Infinity, a = Math.min(15, Math.max(1.5, Math.min(up, down === Infinity ? up : up) - 0.5)), b = Math.min(15, Math.max(1.5, Math.min(down, up === Infinity ? down : down) - 0.5));
      if (y + b < PAD.top || y - a > PAD.top + h) return;
      g.drawImage(strips[r]!, 0, y - a, w, a + b);
    });
    const line = (l: FieldLine) => {
      g.strokeStyle = l.thin ? rgba(l.color, 0.55) : l.color; g.lineWidth = l.thin ? 1 : 1.8; g.setLineDash(l.dashed ? [5, 4] : []); g.beginPath();
      let open = false, before = 0;
      for (const p of l.points) {
        if (p.time > times[last]! + step) break;
        if (p.value === null) { open = false; continue; }
        const x = X(p.time), y = Y(p.value);
        if (l.steps) { g.moveTo(x - w / n / 2, y); g.lineTo(x + w / n / 2 + 0.3, y); } else if (open && !(l.jump && Math.abs(p.value / before - 1) > l.jump)) g.lineTo(x, y); else { g.moveTo(x - w / n / 2, y); g.lineTo(x, y); }
        open = true; before = p.value;
      }
      g.stroke(); g.setLineDash([]);
    };
    lines.forEach(line);
    // Neutral candles, so that they are not mistaken for the field: hollow when the price rose, filled when it fell.
    const wide = Math.max(1, Math.min(11, w / n * 0.62));
    for (const c of candles) {
      const x = X(c.time + step / 2);
      if (c.time + step / 2 > times[last]! + 1 || x < -wide || x > w + wide) continue;
      const top = Y(Math.max(c.open, c.close)), bottom = Math.max(top + 1, Y(Math.min(c.open, c.close)));
      g.strokeStyle = g.fillStyle = palette.text; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, Y(c.high)); g.lineTo(x, top); g.moveTo(x, bottom); g.lineTo(x, Y(c.low)); g.stroke();
      if (c.close >= c.open && wide > 2.5) { g.fillStyle = palette.surface; g.fillRect(x - wide / 2, top, wide, bottom - top); g.strokeRect(x - wide / 2, top, wide, bottom - top); } else g.fillRect(x - wide / 2, top, wide, bottom - top);
    }
    g.font = `11px ${fonts.mono}`; g.textBaseline = "middle"; g.textAlign = "left";
    if (mark) { const x = Math.round(X(mark.time)) + 0.5; g.strokeStyle = palette.muted; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, PAD.top); g.lineTo(x, PAD.top + h); g.stroke(); g.setLineDash([]); g.fillStyle = rgba(palette.surface, 0.82); g.fillRect(x + 3, PAD.top + 3, mark.name.length * 6.7 + 9, 16); g.fillStyle = palette.text; g.fillText(mark.name, x + 8, PAD.top + 11.5); }
    // Names where the lines were last seen, mostly at the right end; one that would cover another moves down.
    const taken: { left: number; right: number; y: number }[] = [], ends = lines.filter((l) => !l.thin).flatMap((l) => { const p = l.points.filter((q) => q.value !== null && q.value > low && q.value < high && q.time <= times[last]! + step), e = p[p.length - 1]; return e ? [{ l, x: X(e.time), y: Y(e.value!) }] : []; }).sort((a, b) => a.y - b.y);
    for (const { l, x, y } of ends) {
      const room = l.name.length * 6.7 + 12;
      const left = Math.max(0, Math.min(w - room - 4, x - room - 4)), right = left + room;
      let to = Math.max(PAD.top + 8, y - 10);
      while (taken.some((t) => Math.abs(t.y - to) < 16 && t.left < right && left < t.right)) to += 16;
      taken.push({ left, right, y: to });
      g.fillStyle = rgba(palette.surface, 0.82); g.fillRect(left, to - 8, room, 16); g.fillStyle = l.color; g.fillRect(left, to - 8, 2.5, 16); g.fillStyle = palette.text; g.fillText(l.name, left + 7, to + 0.5);
    }
    g.restore();
    // Scales.
    g.font = `11px ${fonts.mono}`; g.textBaseline = "middle"; g.fillStyle = palette.muted; g.textAlign = "left";
    const seen = candles.filter((c) => c.time + step / 2 <= times[last]! + 1), now = seen[seen.length - 1], tag = now && now.close < high && now.close > low ? Y(now.close) : null;
    for (const p of grid) if (Y(p) > PAD.top + 6 && Y(p) < PAD.top + h - 4 && (tag === null || Math.abs(Y(p) - tag) > 13)) g.fillText(priceText(p), w + 7, Y(p));
    g.textAlign = "center";
    const every = STEPS.find((s) => s / step * (w / n) > 74) ?? STEPS[STEPS.length - 1]!;
    for (let t = Math.ceil(first / every) * every; t < first + n * step; t += every) { const x = X(t), clock = formatClock(t, zone, false); if (x > 24 && x < w - 20) g.fillText(every >= 86_400 || clock === "00:00" ? formatTick(t, 2, zone) : clock, x, height - 9); }
    g.strokeStyle = palette.border; g.beginPath(); g.moveTo(0, PAD.top + h + 0.5); g.lineTo(w + 0.5, PAD.top + h + 0.5); g.lineTo(w + 0.5, PAD.top); g.stroke();
    if (now && tag !== null) { g.fillStyle = palette.accent; g.fillRect(w + 1, tag - 8, PAD.right - 1, 16); g.fillStyle = palette.surface; g.font = `600 11px ${fonts.mono}`; g.textAlign = "left"; g.fillText(priceText(now.close), w + 7, tag + 0.5); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strips, candles, lines, low, high, width, height, zone, mark?.time, last, theme, solid]);

  const column = at ? Math.max(0, Math.min(n - 1, Math.floor(at.x / w * n))) : -1, price = at ? high - (at.y - PAD.top) / h * (high - low) : 0, inside = at !== null && at.x < w && at.y > PAD.top && at.y < PAD.top + h && column <= last;
  const row = inside ? prices.reduce((b, p, r) => (Math.abs(p - price) < Math.abs(prices[b]! - price) ? r : b), 0) : -1;
  useEffect(() => {
    const el = over.current;
    if (!el) return;
    const g = fit(el, width, height);
    if (!inside || !at) return;
    const x = Math.round((column + 0.5) / n * w) + 0.5, y = Math.round(at.y) + 0.5;
    g.strokeStyle = palette.muted; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, PAD.top); g.lineTo(x, PAD.top + h); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); g.setLineDash([]);
    g.fillStyle = palette.raised; g.fillRect(w + 1, y - 8, PAD.right - 1, 16); g.fillStyle = palette.text; g.font = `11px ${fonts.mono}`; g.textBaseline = "middle"; g.fillText(priceText(price), w + 7, y);
    if (!solid && row >= 0) { const s = Y(prices[row]!); g.strokeStyle = rgba(palette.text, 0.5); g.beginPath(); g.moveTo(0, s); g.lineTo(w, s); g.stroke(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, inside, column, row, width, height, low, high, theme]);
  const zoom = (by: number, mid = (low + high) / 2) => setOwn([mid - (mid - low) * by, mid + (high - mid) * by]);
  // The wheel scrolls the page until the chart has been clicked.
  const wheel = useRef<(e: WheelEvent) => void>(() => undefined);
  wheel.current = (e) => { if (document.activeElement !== base.current) return; e.preventDefault(); const y = e.clientY - base.current!.getBoundingClientRect().top; zoom(Math.exp(e.deltaY * 0.0012), high - (y - PAD.top) / h * (high - low)); };
  useEffect(() => { const el = base.current, on = (e: WheelEvent) => wheel.current(e); el?.addEventListener("wheel", on, { passive: false }); return () => el?.removeEventListener("wheel", on); }, []);
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, d = drag.current;
    if (d) { const by = (y - d.y) / h * (d.view[1] - d.view[0]); if (Math.abs(y - d.y) > 3 || own) setOwn([d.view[0] + by, d.view[1] + by]); }
    setAt({ x, y });
  };
  const key = (e: React.KeyboardEvent) => {
    const by = { "+": 0.85, "=": 0.85, "-": 1 / 0.85 }[e.key], slide = { ArrowUp: 0.08, ArrowDown: -0.08 }[e.key];
    if (by) { e.preventDefault(); zoom(by); }
    if (slide) { e.preventDefault(); const s = slide * (high - low); setOwn([low + s, high + s]); }
  };
  return (
    <figure className="series-chart">
      <figcaption>{title}{names && <span className="line-names"><span><i style={{ background: palette.up }} />{names[0]}</span><span><i style={{ background: palette.down }} />{names[1]}</span></span>}</figcaption>
      <div id={id} className="curve-box field-box">
        <canvas ref={base} style={{ width, height }} tabIndex={0} role="img" aria-label={`${title}. Plus and minus zoom, the arrow keys move the prices.`} data-columns={n} data-rows={prices.length}
          onPointerDown={(e) => { drag.current = { y: e.clientY - e.currentTarget.getBoundingClientRect().top, view: [low, high] }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => setAt(null)} onDoubleClick={() => setOwn(null)} onKeyDown={key} />
        <canvas ref={over} className="field-over" style={{ width, height }} aria-hidden="true" />
        {inside && at && row >= 0 && <div className="curve-tip" style={{ top: Math.min(height - 150, Math.max(4, at.y - 60)), ...(at.x > w / 2 ? { right: width - at.x + 16 } : { left: at.x + 16 }) }}><b>{formatFull(times[column]!, zone)}</b>{tip(row, column)}</div>}
      </div>
    </figure>
  );
}
