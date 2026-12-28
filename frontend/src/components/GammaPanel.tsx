import { useEffect, useState } from "react";

import { DataCredit } from "../legal/Notices";
import { ApiError, api, type GammaResponse } from "../api";
import type { Zone } from "../format";
import { FreshnessBadge } from "./FreshnessBadge";
import { fonts, palette } from "../theme";
import { usePid } from "../ids";

const REFRESH_MS = 60_000;
const DAY_CHOICES = [7, 30, 90, 180, 365];

/** Price lines for the candle chart. Every title carries "est." (Phase 4 rule). */
export function gammaLines(g: GammaResponse): { price: number; title: string; color: string }[] {
  const out = [];
  if (g.zero_gamma !== null) out.push({ price: g.zero_gamma, title: "zero gamma (est.)", color: palette.accent });
  if (g.call_wall !== null) out.push({ price: g.call_wall, title: "call wall (est.)", color: palette.up });
  if (g.put_wall !== null) out.push({ price: g.put_wall, title: "put wall (est.)", color: palette.down });
  return out;
}

export function formatGex(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(0)}k`;
  return `${sign}$${abs.toFixed(0)}`;
}

interface Props {
  symbol: string;
  zone: Zone;
  visible: boolean;
  onData: (g: GammaResponse | null) => void;
}

export function GammaPanel({ symbol, zone, visible, onData }: Props) {
  const pid = usePid();
  const [maxDays, setMaxDays] = useState(90);
  const [data, setData] = useState<GammaResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const g = await api.gamma(symbol, maxDays);
        if (cancelled) return;
        setData(g); onData(g); setError(null);
      } catch (e) {
        if (cancelled) return;
        setData(null); onData(null);
        setError(e instanceof ApiError ? e.message : String(e));
      }
    };
    void load();
    const timer = window.setInterval(() => { if (visible) void load(); }, REFRESH_MS);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [symbol, maxDays, visible, onData]);

  const rows = data?.by_strike ?? [];
  const peak = Math.max(1, ...rows.map((r) => Math.max(r.call_gex, -r.put_gex)));
  const width = 720, rowH = 14, mid = width / 2;
  const height = rows.length * rowH + 20;
  const yOf = (i: number) => 10 + (rows.length - 1 - i) * rowH; // highest strike on top, like a price axis

  return (
    <section id={pid("gamma-panel")} className="gamma-panel">
      <div className="toolbar">
        <b className="estimate-tag">ESTIMATE</b>
        <b>Options gamma levels: {symbol}</b>
        <label>
          Expiries within
          <select id={pid("gamma-days")} value={maxDays} onChange={(e) => setMaxDays(Number(e.target.value))}>
            {DAY_CHOICES.map((d) => <option key={d} value={d}>{d} days</option>)}
          </select>
        </label>
        {data && <FreshnessBadge freshness={data.freshness} unreachable={false} zone={zone} />}
      </div>
      {error && <div id={pid("gamma-message")} className="banner" role="alert">{error}</div>}
      {data && (
        <>
          <div id={pid("gamma-summary")} className="gamma-summary">
            <span>Deribit index {data.spot.toFixed(2)}</span>
            <span>Total GEX {formatGex(data.total_gex)} per 1% move (est.)</span>
            <span>Zero gamma {data.zero_gamma?.toFixed(0) ?? "none in ±20%"} (est.)</span>
            <span className="up">Call wall {data.call_wall ?? "-"} (est.)</span>
            <span className="down">Put wall {data.put_wall ?? "-"} (est.)</span>
            <span className="muted">{data.options_used} options, {data.expiries.length} expiries, source {data.source}</span>
          </div>
          <svg id={pid("gamma-strikes")} className="gamma-strikes" viewBox={`0 0 ${width} ${height}`} width="100%" role="img"
            aria-label="Estimated gamma exposure by strike">
            <line x1={mid} x2={mid} y1={0} y2={height} stroke={palette.borderStrong} />
            {rows.map((r, i) => {
              const y = yOf(i);
              const callW = (r.call_gex / peak) * (mid - 70);
              const putW = (-r.put_gex / peak) * (mid - 70);
              const near = Math.abs(r.strike - data.spot) === Math.min(...rows.map((x) => Math.abs(x.strike - data.spot)));
              return (
                <g key={r.strike}>
                  <rect x={mid - putW} y={y} width={putW} height={rowH - 3} fill={palette.down} opacity={0.75} />
                  <rect x={mid} y={y} width={callW} height={rowH - 3} fill={palette.up} opacity={0.75} />
                  <text x={4} y={y + rowH - 5} fontSize={10} fill={near ? palette.accent : palette.muted} fontFamily={fonts.mono}>
                    {r.strike}{near ? " ◀ price" : ""}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="footer">
            <span className="legend"><i className="swatch sellers" />Put gamma (counted negative)</span>
            <span className="legend"><i className="swatch buyers" />Call gamma (counted positive)</span>
          </div>
          {data.recording && (
            <div id={pid("gamma-recording")} className="muted small">
              {data.recording.active ? "Recording hourly snapshots for future backtests" : "Snapshot recording is off"}
              {data.recording.snapshots > 0
                ? `: ${data.recording.snapshots} saved for ${symbol} since ${data.recording.first}.`
                : ": none saved yet for this symbol (the first is saved within a minute of the app starting)."}
            </div>
          )}
          <ul id={pid("gamma-assumptions")} className="muted small">
            {data.assumptions.map((a) => <li key={a}>{a}</li>)}
          </ul>
          <DataCredit source="deribit" id={pid("gamma-credit")} />
        </>
      )}
    </section>
  );
}
