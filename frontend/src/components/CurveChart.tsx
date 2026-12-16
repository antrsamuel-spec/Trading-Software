import { useEffect, useRef, useState } from "react";

export interface CurveLine { name: string; color: string; points: { years: number; label: string; value: number }[] }
interface Props { id: string; title: string; lines: CurveLine[] }

const HEIGHT = 250, PAD = { left: 10, right: 46, top: 12, bottom: 24 };
/** Short maturities would be squeezed together on an even scale. */
const along = (years: number) => Math.sqrt(years);

/** Yields by maturity: how much a government pays for a loan of three months, two years ... thirty years. */
export function CurveChart({ id, title, lines }: Props) {
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(600), [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver(() => setWidth(Math.max(200, el.clientWidth)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const all = lines.flatMap((l) => l.points);
  if (!all.length) return null;
  const ticks = [...new Map(all.map((p) => [p.years, p.label])).entries()].sort((a, b) => a[0] - b[0]);
  const low = Math.min(...all.map((p) => p.value)), high = Math.max(...all.map((p) => p.value));
  const step = [0.1, 0.25, 0.5, 1, 2, 5].find((s) => (high - low) / s <= 5) ?? 10;
  const y0 = Math.floor(low / step) * step, y1 = Math.max(y0 + step, Math.ceil(high / step) * step);
  const x0 = along(ticks[0]![0]), x1 = along(ticks[ticks.length - 1]![0]);
  const x = (years: number) => PAD.left + 12 + ((along(years) - x0) / (x1 - x0 || 1)) * (width - PAD.left - PAD.right - 24);
  const y = (v: number) => PAD.top + ((y1 - v) / (y1 - y0)) * (HEIGHT - PAD.top - PAD.bottom);
  const grid = Array.from({ length: Math.round((y1 - y0) / step) + 1 }, (_, i) => y0 + i * step);
  // Labels that would touch the one before are left out.
  let last = -99;
  const shown = ticks.filter(([years]) => { const ok = x(years) - last > 30; if (ok) last = x(years); return ok; });
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const at = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setHover(ticks.reduce((best, [years]) => (Math.abs(x(years) - at) < Math.abs(x(best) - at) ? years : best), ticks[0]![0]));
  };
  const label = hover === null ? undefined : ticks.find(([years]) => years === hover)?.[1];
  const tip = lines.flatMap((l) => { const p = l.points.find((q) => q.years === hover); return p ? [{ name: l.name, color: l.color, value: p.value }] : []; });
  return (
    <figure className="series-chart">
      <figcaption>{title}{lines.length > 1 && <span className="line-names">{lines.map((l) => <span key={l.name}><i style={{ background: l.color }} />{l.name}</span>)}</span>}</figcaption>
      <div id={id} ref={box} className="curve-box">
        <svg width={width} height={HEIGHT} role="img" aria-label={`${title}. The table below has the numbers.`} onPointerMove={move} onPointerLeave={() => setHover(null)}>
          {grid.map((v) => <g key={v}><line className="curve-grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} /><text x={width - PAD.right + 6} y={y(v) + 4}>{v.toFixed(step < 0.5 ? 2 : 1)}</text></g>)}
          {shown.map(([years, text]) => <text key={text} x={x(years)} y={HEIGHT - 6} textAnchor="middle">{text}</text>)}
          {hover !== null && <line className="curve-cross" x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={HEIGHT - PAD.bottom} />}
          {[...lines].reverse().map((l) => (
            <g key={l.name} style={{ color: l.color }}>
              <polyline className="curve-line" points={l.points.map((p) => `${x(p.years)},${y(p.value)}`).join(" ")} />
              {l.points.map((p) => <circle key={p.label} cx={x(p.years)} cy={y(p.value)} r={p.years === hover ? 5 : 3} />)}
            </g>
          ))}
        </svg>
        {hover !== null && label && tip.length > 0 && (
          <div className="curve-tip" style={x(hover) > width / 2 ? { right: width - x(hover) + 10 } : { left: x(hover) + 10 }}>
            <b>{label}</b>
            {tip.map((t) => <span key={t.name}><i className="line-key" style={{ background: t.color }} />{t.name} <b>{t.value.toFixed(2)} %</b></span>)}
          </div>
        )}
      </div>
    </figure>
  );
}
