/** Small SVG charts for research results: grouped bars and lines with a zero line. */

import { fonts, palette } from "../theme";

export interface BarGroup {
  label: string;
  values: (number | null)[];   // one per series
}

const COLORS = [palette.accent, palette.text, palette.up, palette.down];

export function GroupedBars({ id, groups, series, unit = "", reference, referenceLabel }: {
  id: string; groups: BarGroup[]; series: string[]; unit?: string; reference?: number; referenceLabel?: string;
}) {
  const w = 640, h = 180, pad = 34;
  const all = groups.flatMap((g) => g.values.filter((v): v is number => v !== null && Number.isFinite(v)));
  const refs = reference !== undefined ? [reference, -reference] : [];
  const top = Math.max(1e-9, ...all.map(Math.abs), ...refs.map(Math.abs));
  const y = (v: number) => h / 2 - (v / top) * (h / 2 - 12);
  const gw = (w - pad) / Math.max(groups.length, 1);
  const bw = Math.max(3, (gw - 8) / Math.max(series.length, 1));
  return (
    <svg id={id} viewBox={`0 0 ${w} ${h + 22}`} width="100%" style={{ maxWidth: 680 }} role="img">
      <line x1={pad} x2={w} y1={h / 2} y2={h / 2} stroke={palette.borderStrong} />
      {reference !== undefined && [reference, -reference].map((r) => (
        <line key={r} x1={pad} x2={w} y1={y(r)} y2={y(r)} stroke={palette.down} strokeDasharray="4 4" opacity={0.6} />
      ))}
      {reference !== undefined && <text x={w} y={y(reference) - 3} fontSize={10} fill={palette.down} textAnchor="end">{referenceLabel}</text>}
      <text x={2} y={12} fontSize={10} fill={palette.muted} fontFamily={fonts.mono}>{top.toFixed(top < 1 ? 3 : 1)}{unit}</text>
      <text x={2} y={h - 2} fontSize={10} fill={palette.muted} fontFamily={fonts.mono}>-{top.toFixed(top < 1 ? 3 : 1)}{unit}</text>
      {groups.map((g, i) => (
        <g key={g.label}>
          {g.values.map((v, j) => v === null || !Number.isFinite(v) ? null : (
            <rect key={j} x={pad + i * gw + 4 + j * bw} width={bw - 1} y={Math.min(y(v), h / 2)} height={Math.abs(y(v) - h / 2)}
              fill={COLORS[j % COLORS.length]} opacity={0.85}>
              <title>{`${g.label} · ${series[j]}: ${v.toFixed(2)}${unit}`}</title>
            </rect>
          ))}
          <text x={pad + i * gw + gw / 2} y={h + 14} fontSize={10} fill={palette.muted} fontFamily={fonts.mono} textAnchor="middle">{g.label}</text>
        </g>
      ))}
    </svg>
  );
}

export function Legend({ series }: { series: string[] }) {
  return (
    <div className="footer">
      {series.map((s, i) => <span key={s} className="legend"><i className="swatch" style={{ background: COLORS[i % COLORS.length] }} />{s}</span>)}
    </div>
  );
}

export function Line({ id, points, label }: { id: string; points: { x: string; y: number }[]; label: string }) {
  const w = 640, h = 140, pad = 34;
  if (points.length < 2) return <p className="muted small">Not enough periods to draw {label.toLowerCase()}.</p>;
  const ys = points.map((p) => p.y);
  const lo = Math.min(0, ...ys), hi = Math.max(0, ...ys), span = hi - lo || 1;
  const x = (i: number) => pad + (i / (points.length - 1)) * (w - pad - 4);
  const y = (v: number) => 8 + (1 - (v - lo) / span) * (h - 16);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(" ");
  return (
    <svg id={id} viewBox={`0 0 ${w} ${h + 18}`} width="100%" style={{ maxWidth: 680 }} role="img" aria-label={label}>
      <line x1={pad} x2={w} y1={y(0)} y2={y(0)} stroke={palette.borderStrong} />
      <path d={d} fill="none" stroke={palette.accent} strokeWidth={1.75} />
      <text x={2} y={12} fontSize={10} fill={palette.muted} fontFamily={fonts.mono}>{hi.toFixed(2)}</text>
      <text x={2} y={h} fontSize={10} fill={palette.muted} fontFamily={fonts.mono}>{lo.toFixed(2)}</text>
      <text x={pad} y={h + 14} fontSize={10} fill={palette.muted} fontFamily={fonts.mono}>{points[0]!.x}</text>
      <text x={w} y={h + 14} fontSize={10} fill={palette.muted} fontFamily={fonts.mono} textAnchor="end">{points[points.length - 1]!.x}</text>
    </svg>
  );
}
