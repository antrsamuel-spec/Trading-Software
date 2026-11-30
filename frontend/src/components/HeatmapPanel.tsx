// Liquidity heatmap (Phase 13, D-096): data loading for the candle chart, and the status line under it.
import { useEffect, useMemo, useState } from "react";

import { ApiError, api, type BookSample, type HeatmapResponse, type HeatmapSource } from "../api";
import { formatFull, type Zone } from "../format";
import { heatCells, heatColor, type HeatBar, type HeatCell } from "../chart/heatmapLayer";
import { formatGex } from "./GammaPanel";
import { usePid } from "../ids";

export type HeatmapMode = "off" | HeatmapSource;

export const HEATMAP_MODES: { value: HeatmapMode; label: string; title: string }[] = [
  { value: "off", label: "Off", title: "No heatmap" },
  { value: "book", label: "Order book (live)", title: "Binance's order book, sampled every 10 seconds while this chart is open" },
  { value: "bands", label: "Depth bands (history)", title: "Binance's daily depth archive: coarse bands within 0.2–5 % of the price" },
];

const SAMPLE_MS = 10_000;        // one order-book snapshot every 10 s (weight 20 of Binance's 2,400 a minute)
const BOOK_REFRESH_MS = 30_000;  // re-read the recorded cells
const BANDS_REFRESH_MS = 300_000;
const BANDS_PENDING_MS = 4_000;  // while archive days are still downloading

export interface HeatmapState {
  /** Rectangles for the chart, only for the symbol, timeframe and source currently selected (F-066). */
  cells: HeatCell[];
  sample: BookSample | null;
  data: HeatmapResponse | null;
  error: string | null;
  loading: boolean;
}

const EMPTY: HeatmapState = { cells: [], sample: null, data: null, error: null, loading: false };

/** UTC midnight of the first bar's day, so that a new bar does not change the request. */
export function heatmapStart(bars: readonly { time: number }[]): string | null {
  if (!bars.length) return null;
  const t = bars[0]!.time;
  return new Date((t - (t % 86_400)) * 1000).toISOString();
}

export function useHeatmap(symbol: string, interval: string, mode: HeatmapMode, bars: readonly HeatBar[] | null,
                           active: boolean): HeatmapState {
  const [data, setData] = useState<HeatmapResponse | null>(null);
  const [sample, setSample] = useState<BookSample | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tick, setTick] = useState(0);
  const start = bars ? heatmapStart(bars) : null;

  // Order book snapshots while the chart is on screen (and the browser tab in front).
  useEffect(() => {
    if (mode !== "book" || !active) return;
    let cancelled = false;
    const take = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const s = await api.heatmapSample(symbol);
        if (cancelled) return;
        setSample(s);
        setError(null);
      } catch (e) {
        if (cancelled) return;
        setSample(null);   // never keep showing an old book as if it were current
        setError(e instanceof ApiError ? e.message : String(e));
      }
    };
    void take().then(() => !cancelled && setTick((n) => n + 1));   // first sample, then the cells
    const timer = window.setInterval(() => void take(), SAMPLE_MS);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [symbol, mode, active]);

  useEffect(() => {
    if (mode === "off" || !active || !start) return;
    let cancelled = false;
    let timer: number | undefined;
    const load = async () => {
      setLoading(true);
      let next = mode === "book" ? BOOK_REFRESH_MS : BANDS_REFRESH_MS;
      try {
        const r = await api.heatmap({ symbol, interval, source: mode, start });
        if (cancelled) return;
        setData(r);
        if (mode === "bands") setError(null);
        if (r.source === "bands" && r.pending_days > 0) next = BANDS_PENDING_MS;
      } catch (e) {
        if (cancelled) return;
        setData(null);
        setError(e instanceof ApiError ? e.message : String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
      if (!cancelled) timer = window.setTimeout(() => void load(), next);
    };
    void load();
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [symbol, interval, mode, active, start, tick]);

  const matches = data !== null && data.symbol === symbol && data.interval === interval && data.source === mode;
  const cells = useMemo(() => (matches && bars ? heatCells(data, bars) : []), [matches, data, bars]);
  if (mode === "off") return EMPTY;
  return { cells, sample: mode === "book" && sample?.symbol === symbol ? sample : null, data: matches ? data : null, error, loading };
}

/** Status, colour key, notes and credit under the chart. */
export function HeatmapStatus({ mode, state, zone }: { mode: HeatmapMode; state: HeatmapState; zone: Zone }) {
  const pid = usePid();
  if (mode === "off") return null;
  const { data, sample, error, cells } = state;
  let status = "";
  if (data?.source === "book") {
    const r = data.recorded;
    status = r.minutes
      ? `Order book: ${r.minutes.toLocaleString("en-US")} minute(s) recorded in this window, from ${formatFull(r.first!, zone)} ` +
        `to ${formatFull(r.last!, zone)}. Recording continues every 10 s while this chart is open; kept ${r.retention_days} days.`
      : "Order book: recording has just started. Nothing is recorded while no chart shows this heatmap.";
  } else if (data?.source === "bands") {
    status = `Depth bands: ${data.days_shown} day(s) of Binance's archive` + (data.pending_days ? `, ${data.pending_days} still loading.` : ".");
  } else if (state.loading) {
    status = "Loading the heatmap…";
  }
  const top = cells.length ? Math.max(...cells.map((c) => c.usd)) : 0;
  return (
    <div id={pid("heatmap-info")} className="heatmap-info">
      <span className="heat-key" title="Colour key: thin to thick resting liquidity">
        <span className="muted">Thin</span>
        {[0.1, 0.3, 0.5, 0.7, 0.85, 1].map((x) => <i key={x} style={{ background: heatColor(x) }} />)}
        <span className="muted">Thick</span>
      </span>
      <span id={pid("heatmap-status")}>{status}</span>
      {sample && (
        <span id={pid("heatmap-book")} className="muted">
          Now: best bid {sample.best_bid ?? "–"} · best ask {sample.best_ask ?? "–"} ({sample.levels} levels, as of {formatFull(Date.parse(sample.as_of) / 1000, zone)})
        </span>
      )}
      {top > 0 && <span className="muted">Largest cell {formatGex(top)}</span>}
      {error && <span id={pid("heatmap-error")} className="heatmap-error" role="alert">{error}</span>}
      {data?.warnings.map((w) => <span key={w} className="muted heatmap-warning">{w}</span>)}
      {data && <span className="muted heatmap-notes">{data.notes.join(" ")}</span>}
    </div>
  );
}
