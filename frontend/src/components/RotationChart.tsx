/** Who is strong and who is gaining (D-145): one point per market with its way of the last weeks. */
import { useEffect, useRef, useState } from "react";

import { placeLabels } from "../chart/labels";
import type { Turn } from "../terminal/strength";
import { palette, rgba, useThemeVersion } from "../theme";

export interface RotationPoint { id: string; name: string; /** Written at the point instead of the id: a sector has no ticker. */ label?: string; way: Turn[] }
const PAD = { left: 14, right: 14, top: 20, bottom: 24 };
/** With more points than this only the market pointed at shows its whole way. */
export const CROWD = 12;
const CORNERS = [["Strong, gaining", 1, 1], ["Strong, losing pace", 1, -1], ["Weak, falling behind", -1, -1], ["Weak, catching up", -1, 1]] as const;

export function RotationChart({ id, points, chosen, onPick, height = 420 }: { id: string; points: readonly RotationPoint[]; chosen: string | null; onPick: (id: string) => void; height?: number }) {
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(640), [hover, setHover] = useState<string | null>(null);
  useThemeVersion();
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver(() => setWidth(Math.max(260, el.clientWidth)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const crowd = points.length > CROWD, all = points.flatMap((p) => (crowd ? p.way.slice(-2) : p.way)), reach = (k: "x" | "y") => Math.max(1, ...all.map((t) => Math.abs(t[k]))) * 1.08, rx = reach("x"), ry = reach("y");
  const x = (v: number) => PAD.left + (v / rx + 1) / 2 * (width - PAD.left - PAD.right), y = (v: number) => PAD.top + (1 - v / ry) / 2 * (height - PAD.top - PAD.bottom);
  const last = (p: RotationPoint) => p.way[p.way.length - 1]!, lit = hover ?? chosen;
  const labels = placeLabels(points.map((p) => ({ id: p.id, x: x(last(p).x), y: y(last(p).y), text: p.label ?? p.id })), { left: 0, right: width, top: PAD.top, bottom: height - PAD.bottom });
  const at = points.find((p) => p.id === hover);
  return (
    <div id={id} ref={box} className="rotation" onPointerLeave={() => setHover(null)}>
      <svg width={width} height={height} role="img" aria-label="Strength against the average, and how it changed lately">
        {CORNERS.map(([name, a, b]) => (
          <g key={name}>
            <rect x={a > 0 ? x(0) : PAD.left} y={b > 0 ? PAD.top : y(0)} width={(width - PAD.left - PAD.right) / 2} height={(height - PAD.top - PAD.bottom) / 2} fill={rgba(a > 0 ? palette.up : palette.down, a === b ? 0.07 : 0.03)} />
            <text x={a > 0 ? width - PAD.right - 6 : PAD.left + 6} y={b > 0 ? PAD.top + 14 : height - PAD.bottom - 7} textAnchor={a > 0 ? "end" : "start"}>{name}</text>
          </g>
        ))}
        <line x1={x(0)} x2={x(0)} y1={PAD.top} y2={height - PAD.bottom} stroke={palette.borderStrong} /><line x1={PAD.left} x2={width - PAD.right} y1={y(0)} y2={y(0)} stroke={palette.borderStrong} />
        <text x={width - PAD.right} y={height - 7} textAnchor="end">stronger than the average →</text><text x={PAD.left} y={12}>↑ gaining on it</text>
        <clipPath id={`${id}-clip`}><rect x={PAD.left} y={PAD.top} width={width - PAD.left - PAD.right} height={height - PAD.top - PAD.bottom} /></clipPath>
        {points.map((p) => {
          const on = p.id === lit, way = crowd && !on ? p.way.slice(-2) : p.way, end = last(p), colour = end.x >= 0 ? palette.up : palette.down;
          return (
            <g key={p.id} data-point={p.id} opacity={lit && !on ? 0.25 : 1} onPointerEnter={() => setHover(p.id)} onClick={() => onPick(p.id)}>
              <polyline clipPath={`url(#${id}-clip)`} points={way.map((t) => `${x(t.x).toFixed(1)},${y(t.y).toFixed(1)}`).join(" ")} fill="none" stroke={colour} strokeWidth={on ? 2 : 1.2} opacity={on ? 0.95 : 0.45} />
              {on && p.way.slice(0, -1).filter((t) => Math.abs(t.x) < rx && Math.abs(t.y) < ry).map((t, k) => <circle key={k} cx={x(t.x)} cy={y(t.y)} r={2} fill={colour} />)}
              <circle cx={x(end.x)} cy={y(end.y)} r={on ? 6 : 4.5} fill={colour} stroke={palette.surface} strokeWidth={1.5} /><circle cx={x(end.x)} cy={y(end.y)} r={13} fill="transparent" />
            </g>
          );
        })}
        {labels.map((l) => <text key={l.id} className="rotation-name" x={l.x} y={l.y} textAnchor={l.anchor} opacity={lit && l.id !== lit ? 0.3 : 1}>{l.text}</text>)}
      </svg>
      {at && <div className="curve-tip" style={x(last(at).x) > width / 2 ? { left: 12 } : { right: 12 }}><b>{at.label ?? at.id}</b>{!at.label && <span>{at.name}</span>}
        <span>Against the average, 50 days: <b>{last(at).x >= 0 ? "+" : "−"}{Math.abs(last(at).x).toFixed(1)}</b></span><span>Change of that in 10 days: <b>{last(at).y >= 0 ? "+" : "−"}{Math.abs(last(at).y).toFixed(1)}</b></span></div>}
    </div>
  );
}
