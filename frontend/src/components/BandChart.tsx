/** One year of a weekly figure against what is usual for the season (D-144). */
import { useEffect, useRef, useState } from "react";

import { ticksOf } from "./XYChart";

export interface BandPoint { x: number; name: string; low: number | null; high: number | null; mean: number | null; now: number | null; before: number | null }
interface Props {
  id: string; title: string; points: BandPoint[]; names: { band: string; mean: string; now: string; before: string };
  color: string; other: string; text: (v: number) => string; marks: { x: number; name: string }[];
}
const HEIGHT = 280, PAD = { left: 10, right: 62, top: 12, bottom: 24 };

/** One year against what is usual for each week: a band from low to high, its average, this year and the last. */
export function BandChart({ id, title, points, names, color, other, text, marks }: Props) {
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(600), [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver(() => setWidth(Math.max(200, el.clientWidth)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const all = points.flatMap((p) => [p.low, p.high, p.now, p.before]).filter((v): v is number => v !== null);
  if (all.length < 2) return null;
  const low = Math.min(...all), high = Math.max(...all), room = (high - low || Math.abs(high) || 1) * 0.06, y0 = low - room, y1 = high + room;
  const x = (v: number) => PAD.left + v * (width - PAD.left - PAD.right), y = (v: number) => PAD.top + (y1 - v) / (y1 - y0) * (HEIGHT - PAD.top - PAD.bottom);
  const band = points.filter((p) => p.low !== null && p.high !== null), line = (get: (p: BandPoint) => number | null) => points.flatMap((p) => { const v = get(p); return v === null ? [] : [`${x(p.x).toFixed(1)},${y(v).toFixed(1)}`]; }).join(" ");
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const at = (e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left) / (width - PAD.left - PAD.right); setHover(points.reduce((b, p, k) => (Math.abs(p.x - at) < Math.abs(points[b]!.x - at) ? k : b), 0)); };
  const at = hover === null ? undefined : points[hover], last = points.filter((p) => p.now !== null).pop();
  return (
    <figure className="series-chart">
      <figcaption>{title}<span className="line-names"><span><i style={{ background: color }} />{names.now}</span><span><i style={{ background: other }} />{names.before}</span><span><i className="band-key" />{names.band}</span><span><i className="mean-key" />{names.mean}</span></span></figcaption>
      <div id={id} ref={box} className="curve-box band-box">
        <svg width={width} height={HEIGHT} role="img" aria-label={`${title}. The table below has the numbers.`} onPointerMove={move} onPointerLeave={() => setHover(null)}>
          {ticksOf(y0, y1, 5).map((v) => <g key={v}><line className="curve-grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} /><text x={width - PAD.right + 6} y={y(v) + 4}>{text(v)}</text></g>)}
          {marks.filter((_, k) => width > 620 || k % 2 === 0).map((m) => <text key={m.name} x={x(m.x)} y={HEIGHT - 6} textAnchor="middle">{m.name}</text>)}
          {band.length > 1 && <polygon className="band" points={[...band.map((p) => `${x(p.x).toFixed(1)},${y(p.high!).toFixed(1)}`), ...[...band].reverse().map((p) => `${x(p.x).toFixed(1)},${y(p.low!).toFixed(1)}`)].join(" ")} />}
          <polyline className="band-mean" points={line((p) => p.mean)} />
          <polyline className="curve-line" style={{ color: other, strokeWidth: 1.4 }} points={line((p) => p.before)} />
          <polyline className="curve-line" style={{ color }} points={line((p) => p.now)} />
          {last && <circle className="band-now" style={{ color }} cx={x(last.x)} cy={y(last.now!)} r={4} />}
          {at && <line className="curve-cross" x1={x(at.x)} x2={x(at.x)} y1={PAD.top} y2={HEIGHT - PAD.bottom} />}
        </svg>
        {at && (
          <div className="curve-tip" style={x(at.x) > width / 2 ? { right: width - x(at.x) + 10 } : { left: x(at.x) + 10 }}>
            <b>{at.name}</b>
            {at.now !== null && <span><i className="line-key" style={{ background: color }} />{names.now} <b>{text(at.now)}</b></span>}
            {at.before !== null && <span><i className="line-key" style={{ background: other }} />{names.before} <b>{text(at.before)}</b></span>}
            {at.low !== null && at.high !== null && <span>{names.band} <b>{text(at.low)} to {text(at.high)}</b></span>}
            {at.mean !== null && <span>{names.mean} <b>{text(at.mean)}</b></span>}
          </div>
        )}
      </div>
    </figure>
  );
}
