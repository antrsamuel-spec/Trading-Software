import { useCallback, useEffect, useMemo, useState } from "react";

import { FOOTPRINT_DEMOS, type DemoResult } from "../academy/demos";
import type { DemoRequest } from "../academy/guide";
import { LearnLink } from "../academy/LearnLink";
import { DataCredit } from "../legal/Notices";
import { ApiError, api, type FootprintQuery, type FootprintResponse, type Meta } from "../api";
import { formatIso, type Zone } from "../format";
import { FootprintChart } from "./FootprintChart";
import { FreshnessBadge } from "./FreshnessBadge";
import { usePid } from "../ids";

const LIVE_REFRESH_MS = 30_000;
const LOADING_REFRESH_MS = 10_000;  // refresh faster while older hours load in the background

/** Live window choices: 5 minutes to 24 hours (D-086). */
export const LIVE_WINDOWS = [5, 15, 30, 60, 120, 240, 480, 720, 1440];

export function windowLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} minutes`;
  const h = minutes / 60;
  return h === 1 ? "1 hour" : `${h} hours`;
}

interface Props {
  meta: Meta;
  symbol: string;
  interval: string;
  zone: Zone;
  visible: boolean;
  /** Academy demonstration (D-090): loads data on its own and reports what it found. */
  demo?: DemoRequest | null;
  onDemo?: (key: string, result: DemoResult | "loading") => void;
}

function twoDaysAgoUtc(): string {
  return new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
}

/** Window controls plus the footprint chart; replaces the candle chart when "Footprint" is chosen. */
export function FootprintPanel({ meta, symbol, interval, zone, visible, demo = null, onDemo }: Props) {
  const pid = usePid();
  const spec = meta.symbols.find((s) => s.symbol === symbol);
  const [mode, setMode] = useState<"live" | "day">("day");
  const [minutes, setMinutes] = useState(30);
  const [day, setDay] = useState(twoDaysAgoUtc());
  const [startHour, setStartHour] = useState(13);
  const [hours, setHours] = useState(3);
  const [rowSize, setRowSize] = useState(String(spec?.footprint_row_size ?? spec?.tick_size ?? 1));
  const [data, setData] = useState<FootprintResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRowSize(String(spec?.footprint_row_size ?? spec?.tick_size ?? 1));
    setData(null);
    setError(null);
  }, [symbol, spec?.footprint_row_size, spec?.tick_size]);

  const load = useCallback(async () => {
    const base = { symbol, interval, row_size: Number(rowSize) };
    const query: FootprintQuery = mode === "live" ? { ...base, minutes } : { ...base, date: day, start_hour: startHour, hours };
    setBusy(true);
    setError(null);
    try {
      setData(await api.footprint(query));
    } catch (e) {
      setData(null);
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [symbol, interval, rowSize, mode, minutes, day, startHour, hours]);

  useEffect(() => {
    if (mode !== "live" || !visible || !data) return;
    const every = data.history?.loading ? LOADING_REFRESH_MS : LIVE_REFRESH_MS;
    const timer = window.setInterval(() => void load(), every);
    return () => window.clearInterval(timer);
  }, [mode, visible, data, load]);

  // A demonstration loads the data by itself once, as if Load had been pressed.
  const [autoLoad, setAutoLoad] = useState<string | null>(null);
  useEffect(() => {
    if (demo?.stop.type === "footprint") setAutoLoad(demo.key);
  }, [demo?.key, demo?.stop.type]);
  useEffect(() => {
    if (!autoLoad || busy) return;
    setAutoLoad(null);
    void load();
  }, [autoLoad, busy, load]);

  const demoResult = useMemo(() => {
    const fn = demo ? FOOTPRINT_DEMOS[demo.stop.demo] : undefined;
    if (!demo || !fn || !data || data.symbol !== symbol) return null;
    return fn({ bars: data.bars, rowSize: data.row_size, symbol: spec, zone });
  }, [demo, data, symbol, spec, zone]);
  useEffect(() => {
    if (!demo || demo.stop.type !== "footprint") return;
    onDemo?.(demo.key, demoResult ?? (error ? { annotations: { markers: [], lines: [], overlays: [], bands: [], zones: [], focus: null },
      notes: [error], ok: false } : "loading"));
  }, [demo, demoResult, error, onDemo]);

  const approximate = data?.bars.some((b) => !b.exact) ?? false;

  return (
    <>
      <div className="toolbar footprint-controls">
        <label>
          Data
          <select id={pid("fp-mode")} value={mode} onChange={(e) => setMode(e.target.value as "live" | "day")}>
            <option value="day">Past day (exact, fast)</option>
            <option value="live">Live (approximate)</option>
          </select>
        </label>
        {mode === "live" ? (
          <label title="Up to 24 hours. The newest 30 minutes load at once; older hours load in the background">
            Last
            <select id={pid("fp-minutes")} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {LIVE_WINDOWS.map((m) => <option key={m} value={m}>{windowLabel(m)}</option>)}
            </select>
          </label>
        ) : (
          <>
            <label title="UTC day; Binance publishes each day's file the next morning (UTC)">
              Day (UTC)
              <input id={pid("fp-date")} type="date" value={day} onChange={(e) => setDay(e.target.value)} />
            </label>
            <label>
              From hour
              <input id={pid("fp-start-hour")} type="number" min={0} max={23} value={startHour}
                onChange={(e) => setStartHour(Number(e.target.value))} style={{ width: "4em" }} />
            </label>
            <label>
              Hours
              <input id={pid("fp-hours")} type="number" min={1} max={24} value={hours}
                onChange={(e) => setHours(Number(e.target.value))} style={{ width: "4em" }} />
            </label>
          </>
        )}
        <label title="Price step of one row">
          Row size
          <input id={pid("fp-row-size")} value={rowSize} onChange={(e) => setRowSize(e.target.value)} size={6} />
        </label>
        <button id={pid("fp-load")} type="button" className="primary" disabled={busy} onClick={() => void load()}>
          {busy ? "Loading…" : "Load"}
        </button>
        {data && <FreshnessBadge freshness={data.freshness} zone={zone} id={pid("fp-freshness")} />}
        <LearnLink lesson="footprint-buttons" />
      </div>
      {error && <div id={pid("fp-message")} className="banner" role="alert">{error}</div>}
      {data?.history?.loading && (
        <div id={pid("fp-history")} className="banner subtle">
          Loading older trades in the background: {data.history.ready_hours} of {data.history.total_hours} hours ready
          {data.history.eta_minutes > 0 && ` · about ${Math.max(1, Math.round(data.history.eta_minutes))} min left`}.
          The chart fills in automatically; Binance's live feed is slow, and each hour is only downloaded once.
          {data.history.error && ` Last problem: ${data.history.error}`}
        </div>
      )}
      {data && (approximate || data.warnings.some((w) => !w.startsWith("Loading "))) && (
        <div id={pid("fp-warnings")} className="banner subtle">
          {approximate && "Bars with a dashed outline come from the free live feed, which merges fills: a few can land in the neighbouring bar. "}
          {data.warnings.filter((w) => !w.startsWith("Loading ")).join(" ")}
        </div>
      )}
      {!data && !error && (
        <p className="muted footprint-hint">
          {busy ? "A past day downloads one 15–30 MB file the first time; after that it loads instantly."
            : "Choose a window and press Load. Scroll to zoom in until each row shows bid × ask; hover a row for its numbers."}
        </p>
      )}
      <FootprintChart data={data} symbol={spec} zone={zone} annotations={demoResult?.annotations ?? null} annotationKey={demo?.key ?? null} />
      <div className="footer">
        <span className="legend"><i className="swatch buyers" />Aggressive buyers dominated</span>
        <span className="legend"><i className="swatch sellers" />Aggressive sellers dominated</span>
        <span className="legend"><i className="swatch poc" />Point of control</span>
        {data && <DataCredit source="binance" id={pid("fp-credit")} />}
        {data && (
          <span id={pid("fp-info")} className="muted">
            {data.trades.toLocaleString("en-US")} trades · {formatIso(data.window.start, zone)} to{" "}
            {formatIso(data.window.end, zone)} · row size {data.row_size}
          </span>
        )}
      </div>
    </>
  );
}
