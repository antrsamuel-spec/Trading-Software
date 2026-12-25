/** Bars made of parts, with the sum as a line (D-144). */
import { useEffect, useRef, useState } from "react";

import { ticksOf } from "./XYChart";

interface Props {
  id: string; title: string;
  groups: { name: string; color: string }[];
  bars: { name: string; /** Shown below the axis; empty: no label. */ label: string; parts: number[]; total: number }[];
  total: string; text: (v: number) => string;
}
const HEIGHT = 270, PAD = { left: 10, right: 50, top: 12, bottom: 24 };

/** Bars made of parts: what is above and below zero is stacked on its own side; the line is the sum. */
export function StackChart({ id, title, groups, bars, total, text }: Props) {
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(600), [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver(() => setWidth(Math.max(200, el.clientWidth)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  if (!bars.length) return null;
  const up = (p: number[]) => p.reduce((a, v) => a + Math.max(0, v), 0), down = (p: number[]) => p.reduce((a, v) => a + Math.min(0, v), 0);
  const high = Math.max(0.1, ...bars.map((b) => Math.max(up(b.parts), b.total))) * 1.05, low = Math.min(0, ...bars.map((b) => Math.min(down(b.parts), b.total))) * 1.05;
  const each = (width - PAD.left - PAD.right) / bars.length, x = (k: number) => PAD.left + (k + 0.5) * each, y = (v: number) => PAD.top + (high - v) / (high - low) * (HEIGHT - PAD.top - PAD.bottom), wide = Math.max(1, Math.min(18, each - 2));
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const k = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left) / each); setHover(k >= 0 && k < bars.length ? k : null); };
  let last = -999;
  const labels = bars.flatMap((b, k) => { if (!b.label || x(k) - last < b.label.length * 7 + 8) return []; last = x(k); return [{ k, label: b.label }]; }), at = hover === null ? undefined : bars[hover];
  return (
    <figure className="series-chart">
      <figcaption>{title}<span className="line-names">{groups.map((g) => <span key={g.name}><i style={{ background: g.color }} />{g.name}</span>)}<span><i className="total" />{total}</span></span></figcaption>
      <div id={id} ref={box} className="curve-box stack-box">
        <svg width={width} height={HEIGHT} role="img" aria-label={`${title}. The table has the numbers of the newest month.`} onPointerMove={move} onPointerLeave={() => setHover(null)}>
          {ticksOf(low, high, 5).map((v) => <g key={v}><line className={Math.abs(v) < 1e-9 ? "xy-zero" : "curve-grid"} x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} /><text x={width - PAD.right + 6} y={y(v) + 4}>{text(v)}</text></g>)}
          {labels.map((l) => <text key={l.k} x={x(l.k)} y={HEIGHT - 6} textAnchor="middle">{l.label}</text>)}
          {hover !== null && <rect className="stack-here" x={x(hover) - each / 2} width={each} y={PAD.top} height={HEIGHT - PAD.top - PAD.bottom} />}
          {bars.map((b, k) => {
            let above = 0, below = 0;
            return b.parts.map((v, g) => {
              const from = v >= 0 ? above : below, to = from + v;
              if (v >= 0) above = to; else below = to;
              const top = Math.min(y(from), y(to)), tall = Math.abs(y(from) - y(to));
              // A thin gap of the background keeps neighbours apart.
              return tall < 0.3 ? null : <rect key={`${b.name}${g}`} x={x(k) - wide / 2} width={wide} y={top + (tall > 3 ? 0.5 : 0)} height={Math.max(0.6, tall - (tall > 3 ? 1 : 0))} fill={groups[g]!.color} opacity={hover === null || hover === k ? 0.92 : 0.5} />;
            });
          })}
          <polyline className="stack-total" points={bars.map((b, k) => `${x(k).toFixed(1)},${y(b.total).toFixed(1)}`).join(" ")} />
          {hover !== null && at && <circle className="stack-dot" cx={x(hover)} cy={y(at.total)} r={4} />}
        </svg>
        {hover !== null && at && (
          <div className="curve-tip" style={x(hover) > width / 2 ? { right: width - x(hover) + 14 } : { left: x(hover) + 14 }}>
            <b>{at.name}</b>
            {groups.map((g, k) => <span key={g.name}><i className="line-key" style={{ background: g.color }} />{g.name} <b>{text(at.parts[k]!)}</b></span>)}
            <span><i className="line-key total" />{total} <b>{text(at.total)}</b></span>
          </div>
        )}
      </div>
    </figure>
  );
}

/** A few bars around zero without scales, the newest one bright. */
export function MiniBars({ values, title }: { values: readonly (number | null)[]; title?: string }) {
  const most = Math.max(1e-9, ...values.map((v) => Math.abs(v ?? 0))), low = Math.min(0, ...values.map((v) => v ?? 0)), span = Math.max(1e-9, Math.max(0, ...values.map((v) => v ?? 0)) - low), h = 20, y = (v: number) => (1 - (v - low) / span) * (h - 2) + 1;
  return <svg className="mini-bars" width={values.length * 7} height={h} role="img" aria-label={title}>{title && <title>{title}</title>}
    {values.map((v, k) => (v === null ? null : <rect key={k} className={k === values.length - 1 ? "new" : undefined} x={k * 7 + 0.5} width={5} y={Math.min(y(v), y(0))} height={Math.max(1, Math.abs(y(v) - y(0)))} opacity={k === values.length - 1 ? 1 : 0.35 + 0.4 * Math.abs(v) / most} />))}</svg>;
}
