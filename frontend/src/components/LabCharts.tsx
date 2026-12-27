/** Charts of the edge lab (D-147, D-148): the way after a case, what luck gives, and all ideas against luck. */
import { useEffect, useRef, useState, type ReactNode } from "react";

import { COMPARE_COLORS, palette } from "../theme";
import { ticksOf } from "./XYChart";

const PAD = { left: 10, right: 62, top: 14, bottom: 26 };

/** Width of the box a drawing stands in. */
function useBox() {
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(600);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver(() => setWidth(Math.max(220, el.clientWidth)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return { box, width };
}

interface FrameProps { id: string; title: string; names?: { name: string; color?: string; band?: boolean }[]; height: number; children: (width: number) => ReactNode }
function Frame({ id, title, names, height, children }: FrameProps) {
  const { box, width } = useBox();
  return (
    <figure className="series-chart">
      <figcaption>{title}{names && <span className="line-names">{names.map((n) => <span key={n.name}><i className={n.band ? "band-key" : undefined} style={n.color ? { background: n.color } : undefined} />{n.name}</span>)}</span>}</figcaption>
      <div id={id} ref={box} className="curve-box lab-box" style={{ height }}>{children(width)}</div>
    </figure>
  );
}
const Tip = ({ at, width, children }: { at: number; width: number; children: ReactNode }) => <div className="curve-tip" style={at > width / 2 ? { right: width - at + 10 } : { left: at + 10 }}>{children}</div>;
const signed = (v: number, digits = 2) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(digits)}%`;

export interface PathLine { offsets: number[]; mean: number[]; low: number[]; high: number[]; q10: number[]; q90: number[]; any: number[] }
/** The price around the entry: average of the cases, the middle half and the middle 80 % of them, and the average of any moment. Values in basis points. */
export function PathChart({ id, title, path, hold, when }: { id: string; title: string; path: PathLine; hold: number; when: (candles: number) => string }) {
  const [hover, setHover] = useState<number | null>(null), H = 290, n = path.offsets.length;
  if (n < 3) return null;
  const all = [...path.q10, ...path.q90, ...path.mean, 0].map((v) => v / 100), low = Math.min(...all), high = Math.max(...all), room = (high - low || 1) * 0.05, y0 = low - room, y1 = high + room, x0 = path.offsets[0]!, x1 = path.offsets[n - 1]!;
  return (
    <Frame id={id} title={title} height={H} names={[{ name: "Average of the cases", color: COMPARE_COLORS[0]! }, { name: "Any moment", color: palette.muted }, { name: "Half of the cases, 8 of 10 cases", band: true }]}>
      {(width) => {
        const x = (o: number) => PAD.left + (o - x0) / (x1 - x0) * (width - PAD.left - PAD.right), y = (v: number) => PAD.top + (y1 - v) / (y1 - y0) * (H - PAD.top - PAD.bottom);
        const line = (v: number[]) => v.map((p, k) => `${x(path.offsets[k]!).toFixed(1)},${y(p / 100).toFixed(1)}`).join(" "), band = (a: number[], b: number[]) => `${line(a)} ${line(b).split(" ").reverse().join(" ")}`;
        const at = hover === null ? null : x(path.offsets[hover]!), digits = y1 - y0 < 1 ? 2 : 1;
        return (
          <>
            <svg width={width} height={H} role="img" aria-label={`${title}. The table of holding times below has the numbers.`} onPointerLeave={() => setHover(null)}
              onPointerMove={(e) => { const o = x0 + (e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left) / (width - PAD.left - PAD.right) * (x1 - x0); setHover(path.offsets.reduce((b, v, k) => (Math.abs(v - o) < Math.abs(path.offsets[b]! - o) ? k : b), 0)); }}>
              <rect className="lab-held" x={x(0)} y={PAD.top} width={Math.max(0, x(Math.min(hold, x1)) - x(0))} height={H - PAD.top - PAD.bottom} />
              {ticksOf(y0, y1, 5).map((v) => <g key={v}><line className="curve-grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} /><text x={width - PAD.right + 6} y={y(v) + 4}>{signed(v, digits)}</text></g>)}
              {ticksOf(x0, x1, width / 110).filter((v) => x(v) > 20 && x(v) < width - PAD.right - 4).map((v) => <text key={v} x={x(v)} y={H - 8} textAnchor="middle">{v}</text>)}
              <polygon className="band wide" points={band(path.q10, path.q90)} /><polygon className="band" points={band(path.low, path.high)} />
              <line className="xy-zero" x1={PAD.left} x2={width - PAD.right} y1={y(0)} y2={y(0)} />
              <polyline className="curve-line dashed" style={{ color: palette.muted, strokeWidth: 1.5 }} points={line(path.any)} />
              <polyline className="curve-line" style={{ color: COMPARE_COLORS[0]! }} points={line(path.mean)} />
              {[{ o: 0, name: "entry" }, { o: hold, name: "exit" }].filter((m) => m.o <= x1).map((m) => <g key={m.name}><line className="curve-cross" x1={x(m.o)} x2={x(m.o)} y1={PAD.top} y2={H - PAD.bottom} /><text x={x(m.o) + 4} y={PAD.top + 9}>{m.name}</text></g>)}
              {at !== null && <><line className="curve-cross" x1={at} x2={at} y1={PAD.top} y2={H - PAD.bottom} /><circle style={{ color: COMPARE_COLORS[0]! }} cx={at} cy={y(path.mean[hover!]! / 100)} r={4} /></>}
            </svg>
            {at !== null && hover !== null && (
              <Tip at={at} width={width}>
                <b>{path.offsets[hover]! === 0 ? "At the entry" : `${when(Math.abs(path.offsets[hover]!))} ${path.offsets[hover]! < 0 ? "before" : "after"} the entry`}</b>
                <span><i className="line-key" style={{ background: COMPARE_COLORS[0]! }} />Average of the cases <b>{signed(path.mean[hover]! / 100)}</b></span>
                <span><i className="line-key" style={{ background: palette.muted }} />Any moment <b>{signed(path.any[hover]! / 100)}</b></span>
                <span>Half of the cases <b>{signed(path.low[hover]! / 100)} to {signed(path.high[hover]! / 100)}</b></span>
                <span>8 of 10 cases <b>{signed(path.q10[hover]! / 100)} to {signed(path.q90[hover]! / 100)}</b></span>
              </Tip>
            )}
          </>
        );
      }}
    </Frame>
  );
}

interface ShareProps { id: string; title: string; edges: number[]; /** Bars. */ shares: number[]; name: string; color: string; /** A second row of shares, drawn as a stepped line. */ other?: number[]; otherName?: string; mark?: { value: number; name: string }; say: (share: number, from: number, to: number) => string }
/** How often something lies in each step: bars, and a second one as a line of steps. Edges in basis points. */
export function ShareChart({ id, title, edges, shares, name, color, other, otherName, mark, say }: ShareProps) {
  const [hover, setHover] = useState<number | null>(null), H = 210, n = shares.length, low = edges[0]!, high = edges[n]!, top = Math.max(...shares, ...(other ?? [])) * 1.08 || 1;
  return (
    <Frame id={id} title={title} height={H} names={other ? [{ name, color }, { name: otherName!, color: palette.text }] : undefined}>
      {(width) => {
        const right = 12, x = (v: number) => PAD.left + (v - low) / (high - low) * (width - PAD.left - right), y = (s: number) => PAD.top + (1 - s / top) * (H - PAD.top - PAD.bottom), digits = high - low < 200 ? 2 : 1;
        const steps = other?.flatMap((s, k) => [`${x(edges[k]!).toFixed(1)},${y(s).toFixed(1)}`, `${x(edges[k + 1]!).toFixed(1)},${y(s).toFixed(1)}`]).join(" "), at = mark ? x(Math.max(low, Math.min(high, mark.value))) : 0, left = at > width / 2;
        return (
          <>
            <svg width={width} height={H} role="img" aria-label={title} onPointerLeave={() => setHover(null)}
              onPointerMove={(e) => { const k = Math.floor(((e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left) / (width - PAD.left - right)) * n); setHover(k >= 0 && k < n ? k : null); }}>
              {shares.map((s, k) => <rect key={k} x={x(edges[k]!) + 1} width={Math.max(1, x(edges[k + 1]!) - x(edges[k]!) - 2)} y={y(s)} height={Math.max(0, H - PAD.bottom - y(s))} rx={Math.min(3, (x(edges[1]!) - x(edges[0]!)) / 4)} fill={color} opacity={hover === null || hover === k ? 0.85 : 0.5} />)}
              {steps && <polyline points={steps} fill="none" stroke={palette.text} strokeWidth={1.6} />}
              <line className="xy-zero" x1={PAD.left} x2={width - right} y1={H - PAD.bottom} y2={H - PAD.bottom} />
              {ticksOf(low, high, width / 100).filter((v) => x(v) > 22 && x(v) < width - 24).map((v) => <text key={v} x={x(v)} y={H - 8} textAnchor="middle">{signed(v / 100, digits)}</text>)}
              {mark && <g><line className="lab-mark" x1={at} x2={at} y1={PAD.top - 4} y2={H - PAD.bottom} /><text className="lab-mark-name" x={at + (left ? -6 : 6)} y={PAD.top + 6} textAnchor={left ? "end" : "start"}>{mark.name}</text></g>}
            </svg>
            {hover !== null && <Tip at={x((edges[hover]! + edges[hover + 1]!) / 2)} width={width}><b>{signed(edges[hover]! / 100)} to {signed(edges[hover + 1]! / 100)}</b><span>{say(shares[hover]!, edges[hover]!, edges[hover + 1]!)}</span>{other && <span>{otherName} <b>{(other[hover]! * 100).toFixed(1)}%</b></span>}</Tip>}
          </>
        );
      }}
    </Frame>
  );
}

/** Every idea from the strongest to the weakest, against what luck shows at the same place of the list. */
export function LuckChart({ id, title, real, mean, low, high, needed, names, onPick }: { id: string; title: string; real: number[]; mean: number[]; low: number[]; high: number[]; needed: number; names: string[]; onPick: (k: number) => void }) {
  const [hover, setHover] = useState<number | null>(null), H = 280, n = real.length, top = Math.max(...real, ...high, needed) * 1.06;
  return (
    <Frame id={id} title={title} height={H} names={[{ name: "Your ideas", color: COMPARE_COLORS[0]! }, { name: "Average of pure luck", color: palette.muted }, { name: "9 of 10 worlds of pure luck", band: true }]}>
      {(width) => {
        const x = (k: number) => PAD.left + 6 + k / Math.max(1, n - 1) * (width - PAD.left - PAD.right - 12), y = (v: number) => PAD.top + (1 - v / top) * (H - PAD.top - PAD.bottom), line = (v: number[]) => v.map((p, k) => `${x(k).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
        const find = (e: React.PointerEvent<SVGSVGElement>) => { const k = Math.round(((e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left - 6) / (width - PAD.left - PAD.right - 12)) * (n - 1)); return k >= 0 && k < n ? k : null; };
        return (
          <>
            <svg width={width} height={H} role="img" aria-label={`${title}. The table below has the numbers.`} onPointerLeave={() => setHover(null)} onPointerMove={(e) => setHover(find(e))} onClick={() => { if (hover !== null) onPick(hover); }} style={{ cursor: hover === null ? undefined : "pointer" }}>
              {ticksOf(0, top, 5).map((v) => <g key={v}><line className="curve-grid" x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} /><text x={width - PAD.right + 6} y={y(v) + 4}>{v.toFixed(1)}</text></g>)}
              <polygon className="band" points={`${line(low)} ${line(high).split(" ").reverse().join(" ")}`} />
              <polyline className="curve-line" style={{ color: palette.muted, strokeWidth: 1.5 }} points={line(mean)} />
              <line className="lab-mark" x1={PAD.left} x2={width - PAD.right} y1={y(needed)} y2={y(needed)} /><text className="lab-mark-name" x={width - PAD.right - 4} y={y(needed) - 5} textAnchor="end">needed after {n} tests</text>
              {real.map((v, k) => <circle key={k} style={{ color: COMPARE_COLORS[0]! }} cx={x(k)} cy={y(v)} r={hover === k ? 6 : n > 160 ? 2.5 : 3.5} />)}
              <text x={PAD.left} y={H - 8}>strongest idea</text><text x={width - PAD.right} y={H - 8} textAnchor="end">weakest idea</text>
            </svg>
            {hover !== null && <Tip at={x(hover)} width={width}><b>{names[hover]}</b><span>Place {hover + 1} of {n}: <b>{real[hover]!.toFixed(2)}</b></span><span>Luck shows <b>{low[hover]!.toFixed(2)} to {high[hover]!.toFixed(2)}</b> here</span></Tip>}
          </>
        );
      }}
    </Frame>
  );
}

/** A value with its range on a scale shared by the whole table: a dot, a line for the range, and zero. */
export function Whisker({ value, range, reach }: { value: number; range: number | null; reach: number }) {
  const at = (v: number) => 50 + Math.max(-1, Math.min(1, v / reach)) * 48, clear = range !== null && Math.abs(value) > range;
  return (
    <span className="whisker" aria-hidden="true">
      <i className="zero" />
      {range !== null && <i className="range" style={{ left: `${at(value - range)}%`, width: `${at(value + range) - at(value - range)}%` }} />}
      <i className={`dot ${clear ? (value > 0 ? "up" : "down") : ""}`} style={{ left: `${at(value)}%` }} />
    </span>
  );
}
