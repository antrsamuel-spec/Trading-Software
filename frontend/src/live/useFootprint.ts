/**
 * The trades behind a footprint chart (D-131): the engine's footprint of the last hours, plus every trade from Binance's
 * stream since then. The chart decides how far back it needs trades; older hours load in the background.
 */
import { secondsOf } from "../chart/intervals";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ApiError, api, type FootprintBar, type FootprintResponse, type SymbolInfo } from "../api";
import { TradeStream, liveBars } from "./footprintLive";

/** With the trade stream running the bars update by themselves; a reload only checks the join. */
const REFRESH_MS = 30_000, STREAMING_REFRESH_MS = 120_000, LOADING_REFRESH_MS = 10_000;
/** The newest cells are redrawn at most this often while trades stream in. */
const DRAW_MS = 200;
/** A market's first answer holds only this many minutes, so the newest candles open within seconds. */
const FIRST_MINUTES = 10, FIRST_FOR = ["1m", "5m", "15m"];

/** Minutes of trades a timeframe starts with, and the steps in which scrolling back asks for more. */
export const START_MINUTES: Record<string, number> = { "1m": 30, "3m": 45, "5m": 60, "15m": 240, "30m": 480, "1h": 720, "2h": 1440, "4h": 1440, "6h": 1440, "12h": 1440, "1d": 1440 };
const STEPS = [30, 60, 120, 240, 480, 720, 1440];

/** The window that reaches back to `from` (seconds), at most 24 hours. */
export function windowFor(from: number, nowSec: number): number {
  const minutes = (nowSec - from) / 60;
  return STEPS.find((s) => s >= minutes) ?? 1440;
}

/** A row height that gives a usual candle about five rows, tall enough to read the numbers: 1, 2 or 5 times a power of ten price steps. */
export function autoRow(bars: readonly { high: number; low: number }[], tick: number): number {
  const ranges = bars.slice(-60).map((b) => b.high - b.low).filter((r) => r > 0).sort((a, b) => a - b);
  const ticks = Math.max(1, (ranges[Math.floor(ranges.length / 2)] ?? tick) / 5 / tick);
  const power = 10 ** Math.floor(Math.log10(ticks));
  const steps = Math.round([1, 2, 5, 10].map((m) => m * power).reduce((a, b) => (Math.abs(b - ticks) < Math.abs(a - ticks) ? b : a)));
  return Number((Math.max(1, steps) * tick).toFixed(10));
}

export interface FootprintState {
  /** Bars with trades, oldest first. */
  bars: readonly FootprintBar[];
  /** The engine's last answer, before streamed trades; changes only on a reload. */
  data: FootprintResponse | null;
  rowSize: number | null;
  trades: number;
  /** Trades arrive one by one. */
  streaming: boolean;
  reconnecting: boolean;
  error: string | null;
  /** The chart shows bars from this time (seconds) on. */
  need: (from: number) => void;
  /** Loading of older hours was stopped by the user. */
  stopped: boolean;
  stop: () => void;
  resume: () => void;
}

interface Wanted {
  on: boolean;
  spec: SymbolInfo | undefined;
  interval: string;
  /** Price step of one row; 0 = automatic. */
  rowSize: number;
  /** Candles of the same market and timeframe, for the automatic row height. */
  candles: readonly { high: number; low: number }[] | null;
  /** Add streamed trades; an Academy demonstration keeps the bars it explains. */
  stream: boolean;
}

const NONE: readonly FootprintBar[] = [];

export function useFootprint({ on, spec, interval, rowSize, candles, stream }: Wanted): FootprintState {
  const symbol = spec?.symbol ?? "", tick = spec?.tick_size ?? 1, key = `${symbol}:${interval}`;
  // The automatic height stays the same while a market and timeframe are shown.
  const auto = useRef<{ key: string; row: number } | null>(null);
  if (candles?.length && auto.current?.key !== key) auto.current = { key, row: autoRow(candles, tick) };
  const row = rowSize || (auto.current?.key === key ? auto.current.row : null);

  const [wanted, setWanted] = useState<{ key: string; minutes: number } | null>(null);
  const minutes = wanted?.key === key ? wanted.minutes : START_MINUTES[interval] ?? 60;
  const [halted, setHalted] = useState("");
  const stopped = halted === key;
  const need = useCallback((from: number) => {
    if (stopped) return;
    const m = windowFor(from, Date.now() / 1000);
    setWanted((w) => (m > (w?.key === key ? w.minutes : START_MINUTES[interval] ?? 60) ? { key, minutes: m } : w));
  }, [key, interval, stopped]);

  const [data, setData] = useState<FootprintResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tickNo, setTick] = useState(0);
  const trades = useRef<TradeStream | null>(null), request = useRef(0), answered = useRef("");

  const load = useCallback(async () => {
    if (!on || !symbol || row === null) return;
    const id = ++request.current;
    setBusy(true);
    try {
      const first = answered.current !== key && minutes > FIRST_MINUTES && FIRST_FOR.includes(interval);
      for (const m of first ? [FIRST_MINUTES, minutes] : [minutes]) {
        const next = await api.footprint({ symbol, interval, row_size: row, minutes: m });
        if (id !== request.current) return;
        if (next.live_join) trades.current?.dropBefore(next.live_join);
        answered.current = key;
        setData(next);
        setError(null);
      }
    } catch (e) {
      if (id === request.current) setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      if (id === request.current) setBusy(false);
    }
  }, [on, symbol, interval, key, row, minutes]);
  useEffect(() => { setError(null); void load(); return () => { request.current++; setBusy(false); }; }, [load]);

  const binance = spec?.binance_symbol ?? null, open = on && stream && !!binance;
  useEffect(() => {
    if (!open || !binance) return;
    const s = new TradeStream(binance);
    trades.current = s;
    let timer: number | null = null;
    const off = s.subscribe(() => { timer ??= window.setTimeout(() => { timer = null; setTick((t) => t + 1); }, DRAW_MS); });
    s.start();
    return () => { off(); if (timer !== null) window.clearTimeout(timer); s.stop(); trades.current = null; setTick((t) => t + 1); };
  }, [open, binance]);

  // Cells of another market, timeframe or row height are never shown under the current selection (F-066).
  const shown = on && data && data.symbol === symbol && data.interval === interval && data.row_size === row ? data : null;
  const live = trades.current, join = shown?.live_join ?? null;
  const merged = useMemo(() => {
    if (!shown) return { bars: NONE, trades: 0 };
    if (!live || !join) return { bars: shown.bars, trades: shown.trades };
    return liveBars(shown.bars, shown.trades, live.trades, join, { intervalSec: secondsOf(interval) ?? 60, rowSize: shown.row_size, tick, qtyStep: shown.quantity_step });
    // tickNo: a new trade arrived (the stream's buffer changes in place).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, live, join, interval, tick, tickNo]);
  const streaming = !!live && !!join && !live.silent();

  // Trades were missed (a dropped connection, or the stream opened after the engine's bars end): the engine fills the hole.
  const healed = useRef(0);
  useEffect(() => {
    if (!live || !join || busy || Date.now() - healed.current < 5_000) return;
    if (live.gap || live.holeBefore(join)) { healed.current = Date.now(); void load(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickNo]);

  const loading = shown?.history?.loading ?? false;
  useEffect(() => {
    if (!on) return;
    const timer = window.setInterval(() => void load(), loading ? LOADING_REFRESH_MS : streaming ? STREAMING_REFRESH_MS : REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [on, loading, streaming, load]);

  // Stopping keeps what is loaded: the window shrinks to the hours that are complete, and nothing further back is asked for.
  const ready = shown?.history?.ready_hours ?? 0;
  const stop = useCallback(() => {
    setHalted(key);
    setWanted({ key, minutes: Math.max(30, (ready - 1) * 60) });
    void api.stopFootprintHistory(symbol).catch(() => { /* the next request asks for less in any case */ });
  }, [key, symbol, ready]);
  const resume = useCallback(() => { setHalted(""); setWanted({ key, minutes: START_MINUTES[interval] ?? 60 }); }, [key, interval]);

  return { bars: merged.bars, data: shown, rowSize: row, trades: merged.trades, streaming, stopped, stop, resume, reconnecting: live?.state === "reconnecting", error: on ? error : null, need };
}
