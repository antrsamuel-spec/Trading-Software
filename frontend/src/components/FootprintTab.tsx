import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ApiError, api, type FootprintQuery, type FootprintResponse, type Meta } from "../api";
import { buildGrid, cellColor, compact } from "../footprintGrid";
import { formatFull, formatIso, type Zone } from "../format";
import { FreshnessBadge } from "./FreshnessBadge";
import { SeriesChart } from "./SeriesChart";

const LIVE_REFRESH_MS = 30_000;
const MAX_COLUMNS = 96;

interface Props {
  meta: Meta;
  zone: Zone;
  visible: boolean;
}

function twoDaysAgoUtc(): string {
  const d = new Date(Date.now() - 2 * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export function FootprintTab({ meta, zone, visible }: Props) {
  const crypto = meta.symbols.filter((s) => s.has_trade_data);
  const [symbol, setSymbol] = useState(crypto[0]?.symbol ?? meta.symbols[0]!.symbol);
  const spec = meta.symbols.find((s) => s.symbol === symbol);
  const [interval, setInterval_] = useState("5m");
  const [mode, setMode] = useState<"live" | "day">("day");
  const [minutes, setMinutes] = useState(30);
  const [day, setDay] = useState(twoDaysAgoUtc());
  const [startHour, setStartHour] = useState(13);
  const [hours, setHours] = useState(3);
  const [rowSize, setRowSize] = useState(String(spec?.footprint_row_size ?? spec?.tick_size ?? 1));
  const [data, setData] = useState<FootprintResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const query = useCallback((): FootprintQuery => {
    const base = { symbol, interval, row_size: Number(rowSize) };
    return mode === "live" ? { ...base, minutes } : { ...base, date: day, start_hour: startHour, hours };
  }, [symbol, interval, rowSize, mode, minutes, day, startHour, hours]);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      setData(await api.footprint(query()));
    } catch (e) {
      setData(null);
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [query]);

  // Live mode tops itself up; past days never change.
  useEffect(() => {
    if (mode !== "live" || !visible || !data) return;
    const timer = window.setInterval(() => void load(), LIVE_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [mode, visible, data, load]);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth; // newest bar in view
  }, [data]);

  const bars = useMemo(() => (data ? data.bars.slice(-MAX_COLUMNS) : []), [data]);
  const grid = useMemo(() => buildGrid(bars), [bars]);
  const cumDelta = useMemo(() => bars.map((b) => ({ time: b.time, value: b.cumulative_delta })), [bars]);
  const approximate = bars.some((b) => !b.exact);
  const digits = spec ? Math.max(0, -Math.floor(Math.log10(spec.tick_size))) : 2;

  return (
    <div className="panel">
      <h2>Footprint</h2>
      <p className="muted small">
        Every trade, sorted into price rows inside each bar. <b className="down">Bid</b> = sold by sellers who hit the
        bid (aggressive sellers). <b className="up">Ask</b> = bought by buyers who lifted the ask (aggressive buyers).
        Delta = Ask − Bid. The outlined cell is each bar's point of control (most volume).
      </p>

      <div className="form-block">
        <div className="param-row">
          <label>
            Symbol
            <select
              id="fp-symbol"
              value={symbol}
              onChange={(e) => {
                const next = meta.symbols.find((s) => s.symbol === e.target.value);
                setSymbol(e.target.value);
                setRowSize(String(next?.footprint_row_size ?? next?.tick_size ?? 1));
                setData(null);
              }}
            >
              {meta.symbols.map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  {s.symbol} · {s.name}
                  {s.has_trade_data ? "" : " (no trade data)"}
                </option>
              ))}
            </select>
          </label>
          <label>
            Bar
            <select id="fp-interval" value={interval} onChange={(e) => setInterval_(e.target.value)}>
              {["1m", "5m", "15m", "1h"].map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </label>
          <label title="Price step of one row">
            Row size
            <input id="fp-row-size" value={rowSize} onChange={(e) => setRowSize(e.target.value)} size={6} />
          </label>
          <label>
            Data
            <select id="fp-mode" value={mode} onChange={(e) => setMode(e.target.value as "live" | "day")}>
              <option value="day">Past day (exact, fast)</option>
              <option value="live">Live (approximate, slower)</option>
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
              <label title="UTC day. Binance publishes each day's file the next morning (UTC).">
                Day (UTC)
                <input id="fp-date" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
              </label>
              <label>
                From hour (UTC)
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
          <button id="fp-load" type="button" className="primary" disabled={busy} onClick={() => void load()}>
            {busy ? "Loading…" : "Load"}
          </button>
        </div>
        {busy && <p className="small muted">A past day downloads one file of 15–30 MB the first time; after that it's instant.</p>}
      </div>

      {error && <div id="fp-message" className="banner" role="alert">{error}</div>}

      {data && (
        <>
          <div className="result-head">
            <FreshnessBadge freshness={data.freshness} zone={zone} id="fp-freshness" />
            <span className="muted small">
              {data.trades.toLocaleString("en-US")} trades · {formatIso(data.window.start, zone)} to{" "}
              {formatIso(data.window.end, zone)} · row size {data.row_size}
            </span>
          </div>
          {(data.warnings.length > 0 || approximate) && (
            <ul className="warnings" id="fp-warnings">
              {approximate && (
                <li>
                  Bars marked ≈ come from Binance's free live feed, which merges fills: a few can land in the
                  neighbouring bar and the trade count is an estimate. Past days use exact per-fill files.
                </li>
              )}
              {data.warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          )}
          {data.bars.length > MAX_COLUMNS && (
            <p className="small muted">Showing the newest {MAX_COLUMNS} of {data.bars.length} bars.</p>
          )}
          {bars.length === 0 ? (
            <p id="fp-empty">No trades in this window.</p>
          ) : (
            <div className="footprint-wrap" ref={scroller}>
              <table id="fp-table" className="footprint">
                <thead>
                  <tr>
                    <th className="price-col">Price</th>
                    {bars.map((b) => (
                      <th key={b.time} title={formatFull(b.time, zone)}>
                        {formatFull(b.time, zone).slice(11, 16)}
                        {!b.complete && " (forming)"}
                        {!b.exact && " ≈"}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {grid.prices.map((price, row) => (
                    <tr key={price}>
                      <td className="price-col">{price.toFixed(digits)}</td>
                      {grid.cells[row]!.map((cell, column) =>
                        cell ? (
                          <td key={column} className={cell.isPoc ? "poc" : ""}
                            style={{ background: cellColor(cell, grid.maxTotal) }}
                            title={`Bid ${cell.bid} · Ask ${cell.ask} · Delta ${cell.delta}`}>
                            <span className="down">{compact(cell.bid)}</span>
                            <span className="muted"> × </span>
                            <span className="up">{compact(cell.ask)}</span>
                          </td>
                        ) : (
                          <td key={column} />
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th className="price-col">Volume</th>
                    {bars.map((b) => <td key={b.time}>{compact(b.volume)}</td>)}
                  </tr>
                  <tr>
                    <th className="price-col">Delta</th>
                    {bars.map((b) => <td key={b.time} className={b.delta >= 0 ? "up" : "down"}>{compact(b.delta)}</td>)}
                  </tr>
                  <tr>
                    <th className="price-col">Cum. delta</th>
                    {bars.map((b) => (
                      <td key={b.time} className={b.cumulative_delta >= 0 ? "up" : "down"}>{compact(b.cumulative_delta)}</td>
                    ))}
                  </tr>
                  <tr>
                    <th className="price-col">Trades</th>
                    {bars.map((b) => <td key={b.time}>{b.exact ? "" : "~"}{compact(b.trades)}</td>)}
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          {bars.length > 1 && (
            <SeriesChart id="fp-cumdelta" title="Cumulative delta (restarts at UTC midnight)" points={cumDelta}
              color="#4f8cff" zone={zone} />
          )}
          <details className="assumptions">
            <summary>How to read this</summary>
            <ul>{data.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          </details>
        </>
      )}
    </div>
  );
}
