import { useEffect, useRef, useState } from "react";

export interface XYLine { /** Empty: drawn, but neither in the legend nor under the pointer (one of many alike). */ name: string; color: string; points: { x: number; y: number; name?: string }[]; dashed?: boolean; /** Single points instead of a line. */ dots?: boolean }
interface Props {
  id: string; title: string; lines: XYLine[];
  xText: (x: number) => string; yText: (y: number) => string;
  /** Vertical marks with a short name. */
  marks?: { x: number; name: string }[];
  /** Draws the zero line and fills the first line green above it, red below. */
  profit?: boolean;
  /** Draws the zero line and keeps it in view. */
  zero?: boolean;
}
const HEIGHT = 270, PAD = { left: 10, right: 74, top: 22, bottom: 24 };

/** Round steps: 1, 2, 2.5 or 5 times a power of ten. */
export function ticksOf(low: number, high: number, most: number): number[] {
  const raw = (high - low) / Math.max(1, most);
  if (!(raw > 0)) return [low];
  const ten = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((s) => s * ten).find((s) => s >= raw * (1 - 1e-9))!;
  const out: number[] = [];
  for (let k = Math.ceil(low / step - 1e-9); k * step <= high + step * 1e-9; k++) out.push(k * step + 0);
  return out;
}
/** Value of a line between its points; null outside of it. */
export function along(points: readonly { x: number; y: number }[], x: number): number | null {
  const k = points.findIndex((p) => p.x >= x);
  if (k < 0) return null;
  const b = points[k]!, a = points[k - 1];
  if (b.x === x) return b.y;
  return a ? a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x) : null;
}

export interface PlacedName { name: string; at: number; /** Null: there is no room for it, only its line is drawn. */ anchor: "start" | "middle" | "end" | null }
/** Names of vertical lines, from left to right (`at` in pixels). Of two lines close together one name ends at its line and the other begins at its own. */
export function placeNames(lines: readonly { name: string; at: number }[]): PlacedName[] {
  const out: PlacedName[] = [], wide = (name: string) => name.length * 6.8;
  // Right edge of the last name, and of the one before it.
  let end = -6, before = -6;
  for (const { name, at } of lines) {
    const last = out[out.length - 1];
    if (at - wide(name) / 2 > end + 6) { before = end; end = at + wide(name) / 2; out.push({ name, at, anchor: "middle" }); continue; }
    const beside = at > end, aside = !beside && last?.anchor === "middle" && last.at - 4 - wide(last.name) > before + 6;
    if (aside) last.anchor = "end";
    if (beside || aside) { before = aside ? last!.at - 4 : end; end = at + 4 + wide(name); }
    out.push({ name, at, anchor: beside || aside ? "start" : null });
  }
  return out;
}

/** Lines over any number, such as a price or a strike, with the values under the pointer. */
export function XYChart({ id, title, lines, xText, yText, marks = [], profit = false, zero = false }: Props) {
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(600), [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver(() => setWidth(Math.max(200, el.clientWidth)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const all = lines.flatMap((l) => l.points);
  const x0 = Math.min(...all.map((p) => p.x)), x1 = Math.max(...all.map((p) => p.x));
  let y0 = Math.min(...all.map((p) => p.y), ...(profit || zero ? [0] : [])), y1 = Math.max(...all.map((p) => p.y), ...(profit || zero ? [0] : []));
  const room = (y1 - y0 || Math.abs(y1) || 1) * 0.06;
  y0 -= room; y1 += room;
  const x = (v: number) => PAD.left + ((v - x0) / (x1 - x0 || 1)) * (width - PAD.left - PAD.right), y = (v: number) => PAD.top + ((y1 - v) / (y1 - y0)) * (HEIGHT - PAD.top - PAD.bottom);
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const at = x0 + ((e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left) / (width - PAD.left - PAD.right)) * (x1 - x0);
    setHover(at >= x0 && at <= x1 ? at : null);
  };
  const path = (points: XYLine["points"]) => points.map((p) => `${x(p.x).toFixed(1)},${y(p.y).toFixed(1)}`).join(" ");
  const main = lines[0], tip = hover === null ? [] : lines.filter((l) => !l.dots && l.name).flatMap((l) => { const v = along(l.points, hover); return v === null ? [] : [{ name: l.name, color: l.color, v }]; });
  const dots = lines.filter((l) => l.dots).flatMap((l) => l.points.map((p) => ({ ...p, line: l.name, color: l.color }))), dot = hover === null ? null : dots.reduce<(typeof dots)[number] | null>((b, p) => (Math.abs(x(p.x) - x(hover)) < (b ? Math.abs(x(b.x) - x(hover)) : 14) ? p : b), null);
  const shown = placeNames(marks.filter((m) => m.x >= x0 && m.x <= x1).sort((a, b) => a.x - b.x).map((m) => ({ name: m.name, at: x(m.x) })));
  return (
    <figure className="series-chart">
      <figcaption>{title}{lines.length > 1 && <span className="line-names">{lines.filter((l) => l.name).map((l) => <span key={l.name}><i style={{ background: l.color }} />{l.name}</span>)}</span>}</figcaption>
      <div id={id} ref={box} className="curve-box">
        {all.length > 1 && (
          <svg width={width} height={HEIGHT} role="img" aria-label={title} onPointerMove={move} onPointerLeave={() => setHover(null)}>
            {ticksOf(y0, y1, 5).map((v) => <g key={v}><line className="curve-grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} /><text x={width - PAD.right + 6} y={y(v) + 4}>{yText(v)}</text></g>)}
            {ticksOf(x0, x1, width / 110).filter((v) => x(v) > 24 && x(v) < width - PAD.right - 4).map((v) => <text key={v} x={x(v)} y={HEIGHT - 6} textAnchor="middle">{xText(v)}</text>)}
            {profit && main && (
              <>
                <clipPath id={`${id}-above`}><rect x={0} y={0} width={width} height={Math.max(0, y(0))} /></clipPath>
                <clipPath id={`${id}-below`}><rect x={0} y={y(0)} width={width} height={Math.max(0, HEIGHT - y(0))} /></clipPath>
                {(["above", "below"] as const).map((s) => <polygon key={s} className={`xy-${s}`} clipPath={`url(#${id}-${s})`} points={`${x(main.points[0]!.x)},${y(0)} ${path(main.points)} ${x(main.points[main.points.length - 1]!.x)},${y(0)}`} />)}
                <line className="xy-zero" x1={PAD.left} x2={width - PAD.right} y1={y(0)} y2={y(0)} />
              </>
            )}
            {zero && <line className="xy-zero" x1={PAD.left} x2={width - PAD.right} y1={y(0)} y2={y(0)} />}
            {shown.map((m, k) => <g key={`${m.name}${k}`}><line className="curve-cross" x1={m.at} x2={m.at} y1={PAD.top} y2={HEIGHT - PAD.bottom} />{m.anchor && <text x={m.at + { start: 4, middle: 0, end: -4 }[m.anchor]} y={14} textAnchor={m.anchor}>{m.name}</text>}</g>)}
            {dots.map((p, k) => <circle key={k} style={{ color: p.color }} cx={x(p.x)} cy={y(p.y)} r={p === dot ? 6 : 4.5} />)}
            {[...lines].reverse().filter((l) => !l.dots).map((l, k) => <polyline key={k} style={{ color: l.color }} className={`curve-line${l.dashed ? " dashed" : ""}`} points={path(l.points)} />)}
            {hover !== null && <><line className="curve-cross" x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={HEIGHT - PAD.bottom} />{tip.map((t) => <circle key={t.name} style={{ color: t.color }} cx={x(hover)} cy={y(t.v)} r={4} />)}</>}
          </svg>
        )}
        {dot && !tip.length && <div className="curve-tip" style={x(dot.x) > width / 2 ? { right: width - x(dot.x) + 10 } : { left: x(dot.x) + 10 }}><b>{dot.name ?? dot.line}</b><span>{xText(dot.x)}</span><span>{yText(dot.y)}</span></div>}
        {hover !== null && tip.length > 0 && (
          <div className="curve-tip" style={x(hover) > width / 2 ? { right: width - x(hover) + 10 } : { left: x(hover) + 10 }}>
            <b>{xText(hover)}</b>
            {tip.map((t) => <span key={t.name}><i className="line-key" style={{ background: t.color }} />{t.name} <b>{yText(t.v)}</b></span>)}
          </div>
        )}
      </div>
    </figure>
  );
}
