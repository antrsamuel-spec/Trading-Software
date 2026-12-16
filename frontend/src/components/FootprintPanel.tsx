import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { FOOTPRINT_DEMOS, type DemoResult } from "../academy/demos";
import type { DemoRequest } from "../academy/guide";
import { LearnLink } from "../academy/LearnLink";
import { DataCredit } from "../legal/Notices";
import { ApiError, api, type FootprintQuery, type FootprintResponse, type Meta } from "../api";
import { formatIso, type Zone } from "../format";
import { FootprintChart } from "./FootprintChart";
import { FreshnessBadge } from "./FreshnessBadge";
import { usePid } from "../ids";
import { INTERVAL_S } from "../live/candleFeed";
import { TradeStream, afterJoin, mergeTrades } from "../live/footprintLive";

const LIVE_REFRESH_MS = 30_000;
/** With the trade stream running the bars update by themselves; the reload only trims the window and checks the join. */
const STREAMING_REFRESH_MS = 120_000;
/** Redraw at most this often while trades stream in. */
const DRAW_MS = 500;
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

/** The newest day whose exact file is out: Binance publishes it two mornings later, at about 08:30 UTC (F-079). */
function newestExactDay(): string {
  return new Date(Date.now() - 57 * 3_600_000).toISOString().slice(0, 10);
}

/** Window controls plus the footprint chart; replaces the candle chart when "Footprint" is chosen. */
export function FootprintPanel({ meta, symbol, interval, zone, visible, demo = null, onDemo }: Props) {
  const pid = usePid();
  const spec = meta.symbols.find((s) => s.symbol === symbol);
  const [mode, setMode] = useState<"live" | "day">("day");
  const [minutes, setMinutes] = useState(30);
  const [day, setDay] = useState(newestExactDay);
  const [startHour, setStartHour] = useState(13);
  const [hours, setHours] = useState(3);
  const [rowSize, setRowSize] = useState(String(spec?.footprint_row_size ?? spec?.tick_size ?? 1));
  const [data, setData] = useState<FootprintResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Raised by Load and by a new market: the chart jumps to the newest bars only then, not on every update. */
  const [viewKey, setViewKey] = useState(0);
  const stream = useRef<TradeStream | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setRowSize(String(spec?.footprint_row_size ?? spec?.tick_size ?? 1));
    setData(null);
    setError(null);
    setViewKey((k) => k + 1);
  }, [symbol, spec?.footprint_row_size, spec?.tick_size]);

  const load = useCallback(async () => {
    const base = { symbol, interval, row_size: Number(rowSize) };
    const query: FootprintQuery = mode === "live" ? { ...base, minutes } : { ...base, date: day, start_hour: startHour, hours };
    setBusy(true);
    setError(null);
    try {
      const next = await api.footprint(query);
      if (next.live_join) stream.current?.dropBefore(next.live_join);
      setData(next);
    } catch (e) {
      setData(null);
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [symbol, interval, rowSize, mode, minutes, day, startHour, hours]);

  // Live trades (D-109): one stream per panel while live mode is shown; it stops when the panel is hidden.
  const binance = spec?.binance_symbol ?? null;
  const streaming = mode === "live" && visible && !!binance;
  useEffect(() => {
    if (!streaming || !binance) return;
    const s = new TradeStream(binance);
    stream.current = s;
    let timer: number | null = null;
    const off = s.subscribe(() => {
      if (timer === null) timer = window.setTimeout(() => { timer = null; setTick((t) => t + 1); }, DRAW_MS);
    });
    s.start();
    return () => { off(); if (timer !== null) window.clearTimeout(timer); s.stop(); stream.current = null; setTick((t) => t + 1); };
  }, [streaming, binance]);

  const live = stream.current;
  const shown = useMemo(() => {
    const join = data?.live_join;
    if (!data || !join || !live || !spec || data.symbol !== symbol) return data;
    const fresh = afterJoin(live.trades, join);
    if (!fresh.length) return data;
    const bars = mergeTrades(data.bars, fresh, { intervalSec: INTERVAL_S[data.interval] ?? 60, rowSize: data.row_size,
      tick: spec.tick_size, qtyStep: data.quantity_step });
    return { ...data, bars, trades: data.trades + fresh.reduce((n, t) => n + t.fills, 0) };
    // tick: a new trade arrived in the stream (its buffer changes in place).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, live, spec, symbol, tick]);
  const streamLive = !!live && !live.silent() && !!data?.live_join;

  // Trades were missed (a dropped connection, or the stream opened after the server's bars end): reload
  // from the server, which fills the hole. At most once every few seconds.
  const lastHeal = useRef(0);
  useEffect(() => {
    const join = data?.live_join;
    if (!live || !join || busy || Date.now() - lastHeal.current < 5_000) return;
    if (live.gap || live.holeBefore(join)) { lastHeal.current = Date.now(); void load(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  useEffect(() => {
    if (mode !== "live" || !visible || !data) return;
    const every = data.history?.loading ? LOADING_REFRESH_MS : streamLive ? STREAMING_REFRESH_MS : LIVE_REFRESH_MS;
    const timer = window.setInterval(() => void load(), every);
    return () => window.clearInterval(timer);
  }, [mode, visible, data, load, streamLive]);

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
    if (!demo || !fn || !shown || shown.symbol !== symbol) return null;
    return fn({ bars: shown.bars, rowSize: shown.row_size, symbol: spec, zone });
  }, [demo, shown, symbol, spec, zone]);
  useEffect(() => {
    if (!demo || demo.stop.type !== "footprint") return;
    onDemo?.(demo.key, demoResult ?? (error ? { annotations: { markers: [], lines: [], overlays: [], bands: [], zones: [], focus: null },
      notes: [error], ok: false } : "loading"));
  }, [demo, demoResult, error, onDemo]);

  const approximate = shown?.bars.some((b) => !b.exact) ?? false;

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
            <label title="UTC day; Binance publishes each day's file one or two mornings later (UTC)">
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
        <button id={pid("fp-load")} type="button" className="primary" disabled={busy} onClick={() => { setViewKey((k) => k + 1); void load(); }}>
          {busy ? "Loading…" : "Load"}
        </button>
        {data && <FreshnessBadge freshness={data.freshness} zone={zone} id={pid("fp-freshness")} />}
        {mode === "live" && data?.live_join && (
          <span id={pid("fp-stream")} className={`fp-stream ${streamLive ? "on" : "off"}`}
            title={streamLive ? "Each trade from Binance is added to the newest candle as it happens"
              : "No live trades are coming in: the chart only updates on each reload"}>
            {streamLive ? "● Live trades" : live?.state === "reconnecting" ? "Reconnecting…" : "○ Not streaming"}
          </span>
        )}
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
      <FootprintChart data={shown} viewKey={viewKey} symbol={spec} zone={zone} annotations={demoResult?.annotations ?? null} annotationKey={demo?.key ?? null} />
      <div className="footer">
        <span className="legend"><i className="swatch buyers" />Aggressive buyers dominated</span>
        <span className="legend"><i className="swatch sellers" />Aggressive sellers dominated</span>
        <span className="legend"><i className="swatch poc" />Point of control</span>
        {data && <DataCredit source="binance" id={pid("fp-credit")} />}
        {data && (
          <span id={pid("fp-info")} className="muted">
            {(shown ?? data).trades.toLocaleString("en-US")} trades · {formatIso(data.window.start, zone)} to{" "}
            {streamLive ? "now (live)" : formatIso(data.window.end, zone)} · row size {data.row_size}
          </span>
        )}
      </div>
    </>
  );
}
