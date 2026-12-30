import { CandlestickSeries, createChart, CrosshairMode, HistogramSeries, type IChartApi, type IPriceLine, type ISeriesApi, type Time,
  type UTCTimestamp } from "lightweight-charts";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { SymbolInfo } from "../api";
import { MIN_USD, ROW_TICKS, type ScreenSettings } from "../chart/layouts";
import { compactUsd } from "../chart/liveHeatmap";
import { formatClock, pricePrecision, type Zone } from "../format";
import { usePid } from "../ids";
import type { Slots } from "./LiveHeatmapPanel";
import { liveFeed, type LiveFeed } from "../live/feed";
import { niceRow } from "../live/heatStore";
import { BAR_MODES, barMode, flow, ladder, rowIndex, TapeBars, type TapeBar, type Trade } from "../live/tape";
import { chartLayout, crosshairColors, palette, rgba, useThemeVersion } from "../theme";
import { calm, CandleGlide, PointGlide, slideIn } from "../chart/glide";
import { safeUpdate } from "../chart/safeUpdate";
import { sideMark } from "../chart/tapeSettings";

const SILENT_MS = 10_000;
const ROW_PX = 18;
const HEAD_PX = 22;
/** Ladder, trade list and figures; the chart is drawn on every screen frame while something moves (D-123). */
const LISTS_MS = 120;
const TAPE_ROWS = 80;
const BIG_USD = 100_000;

interface Props {
  symbol: SymbolInfo | undefined;
  zone: Zone;
  visible: boolean;
  settings: ScreenSettings;
  onSettings: (next: ScreenSettings) => void;
  slots: Slots;
}

interface Handles {
  chart: IChartApi;
  candles: ISeriesApi<"Candlestick">;
  delta: ISeriesApi<"Histogram">;
  bid: IPriceLine | null;
  ask: IPriceLine | null;
}

const point = (b: TapeBar) => ({ time: b.time as UTCTimestamp, open: b.open, high: b.high, low: b.low, close: b.close });
const deltaPoint = (b: TapeBar) => ({ time: b.time as UTCTimestamp, value: b.buy - b.sell, color: rgba(b.buy >= b.sell ? palette.up : palette.down, 0.6) });

/** Orderbook (D-099, D-131): seconds or trade-count candles, waiting orders price by price and trade list. View only: no orders can be sent. */
export function LiveScreenPanel({ symbol, zone, visible, settings, onSettings, slots }: Props) {
  const pid = usePid();
  const themeVersion = useThemeVersion();
  const [feed, setFeed] = useState<LiveFeed | null>(null);
  const [, redraw] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const ladderBox = useRef<HTMLDivElement>(null);
  const chart = useRef<Handles | null>(null);
  const centre = useRef<number | null>(null);
  const zoneRef = useRef(zone);
  zoneRef.current = zone;
  const binance = symbol?.binance_symbol ?? null;
  const tick = symbol?.tick_size ?? 0.01;
  const precision = symbol ? pricePrecision(symbol.tick_size) : 2;

  useEffect(() => {
    if (!binance || !visible) { setFeed(null); return; }
    const f = liveFeed(binance, tick);
    setFeed(f);
    centre.current = null;
    void f.seedTrades();
    let last = 0;
    return f.subscribe(() => {
      const now = Date.now();
      if (now - last >= LISTS_MS) { last = now; redraw((n) => n + 1); }
    });
  }, [binance, visible, tick]);

  useEffect(() => {
    if (!box.current) return;
    const c = createChart(box.current, {
      autoSize: true, ...chartLayout(), crosshair: { mode: CrosshairMode.Normal, ...crosshairColors() },
      timeScale: { borderColor: palette.border, timeVisible: true, secondsVisible: true, rightOffset: 4,
        tickMarkFormatter: (t: Time) => formatClock(t as number, zoneRef.current) },
      localization: { timeFormatter: (t: Time) => formatClock(t as number, zoneRef.current) },
    });
    const candles = c.addSeries(CandlestickSeries, { borderVisible: false }, 0);
    const delta = c.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false, priceFormat: { type: "volume" } }, 1);
    c.panes()[0]?.setStretchFactor(4);
    c.panes()[1]?.setStretchFactor(1);
    chart.current = { chart: c, candles, delta, bid: null, ask: null };
    return () => { chart.current = null; c.remove(); };
  }, [binance]);

  useEffect(() => {
    const h = chart.current;
    if (!h) return;
    h.chart.applyOptions({ ...chartLayout(), crosshair: crosshairColors(), timeScale: { borderColor: palette.border } });
    h.candles.applyOptions({ upColor: palette.up, downColor: palette.down, wickUpColor: palette.up, wickDownColor: palette.down,
      priceFormat: { type: "price", minMove: tick, precision } });
  }, [themeVersion, tick, precision, zone, binance]);

  // Candles and bought-minus-sold volume, from every trade received.
  useEffect(() => {
    const h = chart.current;
    if (!h) return;
    h.candles.setData([]);
    h.delta.setData([]);
    if (!feed) return;
    let bars = new TapeBars(barMode(settings.bars));
    let version = -1, count = 0, placed = false, frame = 0, at = 0, newest: TapeBar | null = null;
    const glide = new CandleGlide(), tips = new PointGlide(), quotes = { bid: null as number | null, ask: null as number | null };
    const run = (now: number) => {
      if (chart.current !== h) return;
      frame = requestAnimationFrame(run);
      const dt = at ? Math.min(100, now - at) : 16;
      at = now;
      if (feed.tradesVersion !== version) {
        version = feed.tradesVersion;
        bars = new TapeBars(barMode(settings.bars));
        count = feed.tradeCount - feed.trades.length;
      }
      const missing = Math.min(feed.trades.length, feed.tradeCount - count);
      if (missing > 0) for (const t of feed.trades.slice(-missing)) bars.add(t);
      count = feed.tradeCount;
      const changed = bars.takeChanged();
      if (bars.reload) {
        bars.reload = false;
        h.candles.setData(bars.bars.map(point));
        h.delta.setData(bars.bars.map(deltaPoint));
        newest = bars.bars[bars.bars.length - 1] ?? null;
        glide.reset();
        if (newest) glide.to(newest, true);
      } else if (changed.length) {
        const latest = bars.bars[bars.bars.length - 1]!, added = newest !== null && latest.time > newest.time;
        // A finished candle gets its final values, also when it was still gliding.
        if (added) safeUpdate(h.candles, point(newest!));
        for (const b of changed) { if (b !== latest) safeUpdate(h.candles, point(b)); }
        glide.to(latest, calm());
        newest = latest;
        const add = () => {
          safeUpdate(h.candles, { ...point(latest), ...glide.step(0)!, time: latest.time as UTCTimestamp });
          for (const b of changed) if (b !== latest) safeUpdate(h.delta, deltaPoint(b));
          const d = deltaPoint(latest);
          tips.to("delta", latest.time, d.value, (value) => safeUpdate(h.delta, { ...d, value }), 0, calm());
        };
        if (added) slideIn(h.chart, add); else add();
      }
      if (newest && !glide.settled()) safeUpdate(h.candles, { ...point(newest), ...glide.step(dt)!, time: newest.time as UTCTimestamp });
      tips.step(dt);
      if (!placed && bars.bars.length > 1) {
        placed = true;
        h.chart.timeScale().setVisibleLogicalRange({ from: bars.bars.length - 120, to: bars.bars.length + 4 });
      }
      const live = feed.book.synced;
      for (const [key, price, color] of [["bid", live ? feed.book.bestBid() : null, palette.up], ["ask", live ? feed.book.bestAsk() : null, palette.down]] as const) {
        const line = h[key];
        if (line && price === quotes[key]) continue;
        quotes[key] = price;
        if (price === null) { if (line) { h.candles.removePriceLine(line); h[key] = null; } }
        else if (line) { line.applyOptions({ color }); tips.to(key, 0, price, (v) => line.applyOptions({ price: v }), undefined, calm()); }
        else {
          tips.to(key, 0, price, () => { /* starts here */ }, undefined, true);
          h[key] = h.candles.createPriceLine({ price, color, lineWidth: 1, lineStyle: 1, axisLabelVisible: false, title: "" });
        }
      }
    };
    run(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      if (chart.current !== h) return;
      for (const key of ["bid", "ask"] as const) { const line = h[key]; if (line) { h.candles.removePriceLine(line); h[key] = null; } }
    };
  }, [feed, settings.bars, themeVersion]);

  // Keeps the "no update" warning counting when messages stop.
  useEffect(() => {
    const t = window.setInterval(() => redraw((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, []);

  if (!binance) return <div id={pid("screen-status")} className="banner" role="status">The orderbook is available for crypto markets only.</div>;

  const st = feed?.status;
  const silent = st?.state === "live" && st.lastMessage > 0 && Date.now() - st.lastMessage > SILENT_MS;
  const ok = st?.state === "live" && !silent;
  const synced = !!feed?.book.synced;
  const bid = synced ? feed!.book.bestBid() : null, ask = synced ? feed!.book.bestAsk() : null;
  const trades = feed?.trades ?? [];
  const last = trades[trades.length - 1];
  const mid = bid !== null && ask !== null ? (bid + ask) / 2 : last?.p ?? null;
  const row = settings.rowTicks ? Math.round(settings.rowTicks * tick * 1e10) / 1e10 : niceRow(mid ?? 1, tick);
  const rows = Math.max(9, Math.floor(((ladderBox.current?.clientHeight ?? 400) - HEAD_PX) / ROW_PX));
  if (mid !== null) {
    // The ladder stays still while the price is near its middle, then centres again.
    const now = rowIndex(mid, row);
    if (centre.current === null || Math.abs(now - centre.current) > rows * 0.3) centre.current = now;
  }
  const table = synced && centre.current !== null ? ladder(feed!.book.bids, feed!.book.asks, feed!.traded, row, centre.current, rows) : [];
  const maxOrder = Math.max(1e-12, ...table.map((r) => Math.max(r.bid, r.ask)));
  const maxTraded = Math.max(1e-12, ...table.map((r) => Math.max(r.bought, r.sold)));
  const lastRow = last ? rowIndex(last.p, row) : null;
  const minute = feed ? flow(trades, feed.now(), 60_000) : null;
  const listed: Trade[] = [];
  for (let i = trades.length - 1; i >= 0 && listed.length < TAPE_ROWS; i--) if (trades[i]!.p * trades[i]!.q >= settings.minUsd) listed.push(trades[i]!);
  const digits = pricePrecision(row);
  const bar = (share: number, side: "up" | "down", to: "left" | "right") =>
    ({ background: `linear-gradient(to ${to}, var(--${side}-line) ${Math.round(share * 100)}%, transparent 0)` });
  const qty = (q: number) => (q === 0 ? "" : q >= 1000 ? q.toFixed(0) : q >= 1 ? q.toFixed(2) : q.toPrecision(2));
  const warn = silent || st?.state === "error" || st?.state === "reconnecting";

  return (
    <>
      {slots.settings && createPortal(<>
        <label title="Candles of a few seconds, or of a fixed number of trades">
          Candles
          <select id={pid("screen-bars")} value={settings.bars} onChange={(e) => onSettings({ ...settings, bars: e.target.value })}>
            {BAR_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <label title="How many price steps one row of the orderbook covers">
          Price rows
          <select id={pid("screen-rows")} value={settings.rowTicks}
            onChange={(e) => { centre.current = null; onSettings({ ...settings, rowTicks: Number(e.target.value) }); }}>
            {ROW_TICKS.map((r) => <option key={r} value={r}>{r === 0 ? "Automatic" : `${r} tick${r > 1 ? "s" : ""}`}</option>)}
          </select>
        </label>
        <label title="Hide smaller trades from the list">
          Trades from
          <select id={pid("screen-min")} value={settings.minUsd} onChange={(e) => onSettings({ ...settings, minUsd: Number(e.target.value) })}>
            {MIN_USD.map((v) => <option key={v} value={v}>{v === 0 ? "All sizes" : compactUsd(v)}</option>)}
          </select>
        </label>
      </>, slots.settings)}
      {slots.status && createPortal(
        <span id={pid("screen-status")} className={`muted live-status${warn ? " warn" : ""}`} data-state={silent ? "silent" : st?.state ?? "none"}>
          {silent ? `No update from Binance for ${Math.round((Date.now() - st!.lastMessage) / 1000)} s: the picture is not current.`
            : ok ? "Live from Binance" : st?.message ?? "Connecting to Binance…"}
        </span>, slots.status)}
      <div className="screen-body">
        <div id={pid("screen-chart")} className="screen-chart" ref={box} />
        <div className="screen-now">
          {last && <span id={pid("screen-price")} className={`screen-price ${last.sell ? "down" : "up"}`}>{last.p.toFixed(precision)}</span>}
          {bid !== null && ask !== null && <span className="muted">Spread {(ask - bid).toFixed(precision)}</span>}
          {minute && last && (
            <span id={pid("screen-flow")} className="muted">
              Last minute: <span className="up">{compactUsd(minute.buy * last.p)} bought</span>{" · "}
              <span className="down">{compactUsd(minute.sell * last.p)} sold</span>{" · "}{minute.perSecond.toFixed(1)} trades/s
            </span>
          )}
        </div>
        <div id={pid("screen-ladder")} className="screen-ladder" ref={ladderBox} aria-label="Orderbook">
          <div className="ladder-row head"><span>Sold</span><span>Bids</span><span>Price</span><span>Asks</span><span>Bought</span></div>
          {table.map((r) => (
            <div key={r.index} className={`ladder-row${r.index === lastRow ? " last" : ""}`} data-price={r.price}>
              <span className="down" style={bar(r.sold / maxTraded, "down", "left")}>{qty(r.sold)}</span>
              <span className="up ladder-bid" style={bar(r.bid / maxOrder, "up", "left")}>{qty(r.bid)}</span>
              <span className="price">{r.price.toFixed(digits)}</span>
              <span className="down ladder-ask" style={bar(r.ask / maxOrder, "down", "right")}>{qty(r.ask)}</span>
              <span className="up" style={bar(r.bought / maxTraded, "up", "right")}>{qty(r.bought)}</span>
            </div>
          ))}
        </div>
        <div id={pid("screen-tape")} className="screen-tape" aria-label="Trades, newest first">
          <div className="tape-row head"><span>Time</span><span>Price</span><span>Size</span></div>
          {listed.map((t) => (
            <div key={t.id} className={`tape-row ${t.sell ? "down" : "up"}${t.p * t.q >= BIG_USD ? " big" : ""}`}>
              <span>{formatClock(t.t / 1000, zone)}</span><span><i className="side-mark" aria-label={t.sell ? "Sold" : "Bought"}>{sideMark(t.sell)}</i>{t.p.toFixed(precision)}</span><span>{compactUsd(t.p * t.q)}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="footer">
        <span>View only: no orders can be sent</span>
        <span className="legend"><i className="swatch up-dot" />Bought at the ask</span>
        <span className="legend"><i className="swatch down-dot" />Sold at the bid</span>
        <span className="muted" title="Kept in memory for this visit, never stored.">Sold and Bought count the trades of this visit; the bars under the candles are bought minus sold</span>
      </div>
    </>
  );
}
