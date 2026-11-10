import { useCallback, useEffect, useState } from "react";

import { ApiError, api, type FootprintQuery, type FootprintResponse, type Meta } from "../api";
import { formatIso, type Zone } from "../format";
import { FootprintChart } from "./FootprintChart";
import { FreshnessBadge } from "./FreshnessBadge";

const LIVE_REFRESH_MS = 30_000;

interface Props {
  meta: Meta;
  symbol: string;
  interval: string;
  zone: Zone;
  visible: boolean;
}

function twoDaysAgoUtc(): string {
  return new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
}

/** Window controls plus the footprint chart; replaces the candle chart when "Footprint" is chosen. */
export function FootprintPanel({ meta, symbol, interval, zone, visible }: Props) {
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
    const timer = window.setInterval(() => void load(), LIVE_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [mode, visible, data, load]);

  const approximate = data?.bars.some((b) => !b.exact) ?? false;

  return (
    <>
      <div className="toolbar footprint-controls">
        <label>
          Data
          <select id="fp-mode" value={mode} onChange={(e) => setMode(e.target.value as "live" | "day")}>
            <option value="day">Past day (exact, fast)</option>
            <option value="live">Live (approximate)</option>
          </select>
        </label>
        {mode === "live" ? (
          <label title="The live feed is slow; at most 30 minutes per request">
            Last
            <select id="fp-minutes" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {[5, 10, 15, 30].map((m) => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </label>
        ) : (
          <>
            <label title="UTC day; Binance publishes each day's file the next morning (UTC)">
              Day (UTC)
              <input id="fp-date" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
            </label>
            <label>
              From hour
              <input id="fp-start-hour" type="number" min={0} max={23} value={startHour}
                onChange={(e) => setStartHour(Number(e.target.value))} style={{ width: "4em" }} />
            </label>
            <label>
              Hours
              <input id="fp-hours" type="number" min={1} max={24} value={hours}
                onChange={(e) => setHours(Number(e.target.value))} style={{ width: "4em" }} />
            </label>
          </>
        )}
        <label title="Price step of one row">
          Row size
          <input id="fp-row-size" value={rowSize} onChange={(e) => setRowSize(e.target.value)} size={6} />
        </label>
        <button id="fp-load" type="button" className="primary" disabled={busy} onClick={() => void load()}>
          {busy ? "Loading…" : "Load"}
        </button>
        {data && <FreshnessBadge freshness={data.freshness} zone={zone} id="fp-freshness" />}
      </div>
      {error && <div id="fp-message" className="banner" role="alert">{error}</div>}
      {data && (approximate || data.warnings.length > 0) && (
        <div id="fp-warnings" className="banner subtle">
          {approximate && "Bars with a dashed outline come from the free live feed, which merges fills: a few can land in the neighbouring bar. "}
          {data.warnings.join(" ")}
        </div>
      )}
      {!data && !error && (
        <p className="muted footprint-hint">
          {busy ? "A past day downloads one 15–30 MB file the first time; after that it loads instantly."
            : "Choose a window and press Load. Scroll to zoom in until each row shows bid × ask; hover a row for its numbers."}
        </p>
      )}
      <FootprintChart data={data} symbol={spec} zone={zone} />
      <div className="footer">
        <span className="legend"><i className="swatch buyers" />Aggressive buyers dominated</span>
        <span className="legend"><i className="swatch sellers" />Aggressive sellers dominated</span>
        <span className="legend"><i className="swatch poc" />Point of control</span>
        {data && (
          <span id="fp-info" className="muted">
            {data.trades.toLocaleString("en-US")} trades · {formatIso(data.window.start, zone)} to{" "}
            {formatIso(data.window.end, zone)} · row size {data.row_size}
          </span>
        )}
      </div>
    </>
  );
}
