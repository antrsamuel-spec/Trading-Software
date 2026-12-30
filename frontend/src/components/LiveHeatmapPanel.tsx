import { useEffect, useRef, useState } from "react";
import { RecorderHistory } from "./RecorderHistory";
import { createPortal } from "react-dom";

import type { SymbolInfo } from "../api";
import { NumberBox } from "./NumberBox";
import { LIVE_GROUPS, type LiveSettings } from "../chart/layouts";
import { heatModel, heatThemeColor, ramp } from "../chart/heatSettings";
import { clampView, compactUsd, initialView, LiveHeatmapRenderer, type DrawOptions, type Hit, type View } from "../chart/liveHeatmap";
import { formatClock, pricePrecision, type Zone } from "../format";
import { calm, Spring } from "../chart/glide";
import { usePid } from "../ids";
import { liveFeed, type LiveFeed } from "../live/feed";
import { COLUMN_MS } from "../live/heatStore";
import { palette, useThemeVersion } from "../theme";
import { LookBoxes, type LookStart } from "./LookBoxes";

/** No message from Binance for this long: the picture is marked as not current. */
const SILENT_MS = 10_000;

interface Props {
  symbol: SymbolInfo | undefined;
  zone: Zone;
  /** The Chart tab is shown; when it is not, the connection closes after a grace period. */
  visible: boolean;
  settings: LiveSettings;
  onSettings: (next: LiveSettings) => void;
  slots: Slots;
}

/** Places in the chart's own bar and settings panel where a live chart puts its controls (D-131). */
export interface Slots { settings: HTMLElement | null; status: HTMLElement | null }

/** Toolbar controls of the live heatmap (rendered inside the chart's toolbar). */
export function LiveHeatmapControls({ settings, onSettings }: {
  settings: LiveSettings; onSettings: (next: LiveSettings) => void;
}) {
  const pid = usePid();
  return (<>
    <label title="Makes thinner liquidity brighter (right) or only the largest orders visible (left)">
      Contrast
      <input id={pid("live-contrast")} type="range" min={-2} max={2} step={0.1} value={Math.log2(settings.contrast)}
        onChange={(e) => onSettings({ ...settings, contrast: Math.round(2 ** Number(e.target.value) * 100) / 100 })} />
      <NumberBox className="small-number" aria-label="Contrast as a factor" min={0.05} max={20} step={0.1} value={settings.contrast} onChange={(contrast) => onSettings({ ...settings, contrast })} />
    </label>
    <label title="Adds up neighbouring price rows into larger ones">
      Rows
      <select id={pid("live-rows")} value={settings.group} onChange={(e) => onSettings({ ...settings, group: Number(e.target.value) })}>
        {LIVE_GROUPS.map((g) => <option key={g} value={g}>{g === 1 ? "Finest" : `x${g}`}</option>)}
      </select>
    </label>
    <label title="Trades as circles: size = volume, green = bought at the ask, red = sold at the bid; a broken outline where more was sold">
      <input id={pid("live-trades")} type="checkbox" checked={settings.trades} onChange={(e) => onSettings({ ...settings, trades: e.target.checked })} />
      Trades
    </label>
  </>);
}

/** The live order-book heatmap of one market (D-098). */
export function LiveHeatmapPanel({ symbol, zone, visible, settings, onSettings, slots }: Props) {
  const pid = usePid();
  const themeVersion = useThemeVersion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderer = useRef(new LiveHeatmapRenderer());
  const view = useRef<View | null>(null);
  const autoPrice = useRef(true);
  const cross = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef(0);
  const centre = useRef<{ spring: Spring; at: number } | null>(null);
  const [follow, setFollow] = useState(true);
  const [feed, setFeed] = useState<LiveFeed | null>(null);
  const [, setTick] = useState(0);
  const [hit, setHit] = useState<Hit | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [looking, setLooking] = useState<LookStart | null>(null);
  const opt = (key: string) => heatModel.value(settingsRef.current.look ?? {}, key);
  const bookWidth = () => LiveHeatmapRenderer.bookWidth(settingsRef.current.look);
  /** The view as the "View and following" box opens it. */
  const opening = (mid: number, height: number, now: number) => initialView(mid, height, now, opt("heat.range") as number, opt("heat.msPerPx") as number);
  const binance = symbol?.binance_symbol ?? null;
  const precision = symbol ? pricePrecision(symbol.tick_size) : 2;

  // One shared feed per market; leaving (or hiding the tab) lets it close after a grace period.
  useEffect(() => {
    if (!binance || !symbol || !visible) { setFeed(null); return; }
    const f = liveFeed(binance, symbol.tick_size);
    setFeed(f);
    view.current = null;
    centre.current = null;
    autoPrice.current = true;
    setFollow(true);
    let last = 0;
    const unsubscribe = f.subscribe(() => {
      schedule();
      const now = Date.now();
      if (now - last > 1000) { last = now; setTick((n) => n + 1); }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [binance, visible]);

  const draw = () => {
    frame.current = 0;
    const canvas = canvasRef.current, wrap = wrapRef.current, f = feed;
    if (!canvas || !wrap || !f) return;
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (w < 20 || h < 20) return;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const plot = LiveHeatmapRenderer.plot(w, h, bookWidth());
    const bid = f.book.bestBid(), ask = f.book.bestAsk();
    const mid = bid !== null && ask !== null ? (bid + ask) / 2 : null;
    if (!view.current && mid !== null && f.store) view.current = opening(mid, plot.h, f.now());
    const v = view.current;
    if (v && f.store) {
      if (v.follow) v.tRight = f.now();
      if (!autoPrice.current) centre.current = null;
      if (autoPrice.current && mid !== null) {
        const off = (mid - v.pCenter) / v.pPerPx;
        // The picture moves over to the new price instead of jumping there (D-124).
        if (Math.abs(off) > plot.h * (opt("heat.recentre") as number) / 100 && !centre.current) centre.current = { spring: new Spring(v.pCenter, 350), at: performance.now() };
        if (centre.current) {
          const c = centre.current, now = performance.now();
          c.spring.goal = mid;
          v.pCenter = calm() || !opt("heat.glide") ? mid : c.spring.step(Math.min(100, now - c.at));
          c.at = now;
          if (Math.abs(v.pCenter - mid) < v.pPerPx) centre.current = null; else schedule();
        }
      }
      Object.assign(v, clampView(v, f.store.rowSize, mid ?? v.pCenter, plot.h));
    }
    const s = settingsRef.current;
    const opts: DrawOptions = { contrast: s.contrast, group: s.group, trades: s.trades, zone, precision, crosshair: cross.current, look: s.look ?? {} };
    renderer.current.draw(ctx, w, h, f, v ?? opening(mid ?? 1, plot.h, f.now()), opts);
  };
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const schedule = () => {
    if (!frame.current) frame.current = requestAnimationFrame(() => drawRef.current());
  };

  useEffect(() => { schedule(); }, [settings, themeVersion, zone, feed]);
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => schedule());
    ro.observe(wrap);
    return () => { ro.disconnect(); if (frame.current) cancelAnimationFrame(frame.current); frame.current = 0; };
  }, []);

  // Wheel: zoom time around the pointer; Shift or Ctrl + wheel, or the wheel over the price axis: zoom price.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      const v = view.current, wrap = wrapRef.current;
      if (!v || !wrap) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      const plot = LiveHeatmapRenderer.plot(rect.width, rect.height, bookWidth());
      const factor = Math.exp(Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 200) / 600);
      if (e.shiftKey || e.ctrlKey || x > plot.w) {
        const yy = Math.min(plot.h, Math.max(0, y));
        const p = v.pCenter + (plot.h / 2 - yy) * v.pPerPx;
        v.pPerPx *= factor;
        v.pCenter = p - (plot.h / 2 - yy) * v.pPerPx;
        autoPrice.current = false;
      } else {
        // Following: the right edge stays "now"; otherwise zoom around the pointer.
        const anchor = v.follow ? plot.w : Math.min(plot.w, Math.max(0, x));
        const t = v.tRight - (plot.w - anchor) * v.msPerPx;
        v.msPerPx *= factor;
        if (!v.follow) v.tRight = t + (plot.w - anchor) * v.msPerPx;
      }
      schedule();
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, []);

  const drag = useRef<{ x: number; y: number; mode: "pan" | "price"; moved: boolean } | null>(null);
  const local = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, w: rect.width, h: rect.height };
  };
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = local(e);
    if (e.button !== 0) return;
    const plot = LiveHeatmapRenderer.plot(p.w, p.h, bookWidth());
    drag.current = { x: e.clientX, y: e.clientY, mode: p.x > plot.w + bookWidth() ? "price" : "pan", moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = local(e);
    const plot = LiveHeatmapRenderer.plot(p.w, p.h, bookWidth());
    const v = view.current;
    const d = drag.current;
    if (d && v) {
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) d.moved = true;
      if (d.mode === "price") {
        v.pPerPx *= Math.exp(dy / 200);
        autoPrice.current = false;
      } else if (d.moved) {
        if (dx) { v.tRight -= dx * v.msPerPx; v.follow = false; setFollow(false); }
        if (dy) { v.pCenter += dy * v.pPerPx; autoPrice.current = false; }
      }
      d.x = e.clientX; d.y = e.clientY;
    }
    cross.current = p.x < plot.w && p.y < plot.h ? { x: p.x, y: p.y } : null;
    if (v && feed) setHit(renderer.current.hit(feed.store, v, { ...settingsRef.current, zone, precision, crosshair: null },
      p.x, p.y, plot.w, plot.h));
    schedule();
  };
  const onPointerUp = () => { drag.current = null; };
  const onLeave = () => { cross.current = null; setHit(null); schedule(); };
  const followLive = () => {
    // Back to the opening zoom only when the box changed it: otherwise the zoom chosen by hand stays.
    if (view.current && (settings.look?.["heat.range"] !== undefined || settings.look?.["heat.msPerPx"] !== undefined)) {
      const h = LiveHeatmapRenderer.plot(wrapRef.current!.clientWidth, wrapRef.current!.clientHeight, bookWidth()).h;
      Object.assign(view.current, opening(view.current.pCenter, h, view.current.tRight));
    }
    if (view.current) view.current.follow = true;
    autoPrice.current = true;
    setFollow(true);
    const f = feed, b = f?.book.bestBid(), a = f?.book.bestAsk();
    if (view.current && b != null && a != null) view.current.pCenter = (b + a) / 2;
    schedule();
  };

  if (!binance) {
    return <div id={pid("live-status")} className="banner" role="status">The heatmap is available for crypto markets only.</div>;
  }
  const st = feed?.status;
  const silent = st?.state === "live" && st.lastMessage > 0 && Date.now() - st.lastMessage > SILENT_MS;
  const first = feed?.store?.columns[0];
  const since = first ? first.t : null;
  const rowText = feed?.store ? `${(feed.store.rowSize * settings.group).toPrecision(6).replace(/\.?0+$/, "")}` : null;
  const statusText = !st ? "Starting…"
    : st.state === "connecting" ? "Connecting to Binance's live order book…"
    : st.state === "syncing" ? (st.message ?? "Loading the order book from Binance…")
    : st.state === "live" ? `Live from Binance${since ? `: recording since ${formatClock(since / 1000, zone)} (${Math.max(0, Math.round((feed!.now() - since) / 60000))} min)` : ""}`
      + `${rowText ? ` · price rows of ${rowText}` : ""} · one column per ${COLUMN_MS / 1000} s`
    : st.message ?? "Stopped.";

  return (
    <>
      {slots.settings && createPortal(<>
        <button type="button" id={pid("live-customise")} className="btn" title="Every setting of the heatmap, each in its own small box. A right click on the heatmap opens them too."
          onClick={(e) => setLooking({ section: null, x: e.clientX, y: e.clientY })}>Customise the heatmap…</button>
        <LiveHeatmapControls settings={settings} onSettings={onSettings} />
        <RecorderHistory feed={feed} symbol={binance} zone={zone} onLoaded={() => { schedule(); setTick((n) => n + 1); }} />
      </>, slots.settings)}
      {looking && visible && <LookBoxes model={heatModel} look={settings.look ?? {}} themeColor={(key) => heatThemeColor(key, palette)} title="Heatmap" start={looking} name={symbol?.symbol ?? ""}
        onClose={() => setLooking(null)} onChange={(look) => onSettings({ ...settings, look })} />}
      {slots.status && createPortal(
        <span id={pid("live-status")} className={`muted live-status${st?.state === "error" || st?.state === "reconnecting" || silent ? " warn" : ""}`}
          data-state={st?.state ?? "none"}>
          {silent ? `No update from Binance for ${Math.round((Date.now() - st!.lastMessage) / 1000)} s: the picture is not current.` : statusText}
        </span>, slots.status)}
      <div className="chart-wrap live-wrap" ref={wrapRef}>
        <canvas id={pid("live-heatmap")} ref={canvasRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
          onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerLeave={onLeave} onDoubleClick={followLive}
          onContextMenu={(e) => { e.preventDefault(); setLooking({ section: null, x: e.clientX, y: e.clientY }); }}
          aria-label={`Heatmap of the waiting orders of ${symbol?.symbol ?? ""}`} />
        <button type="button" id={pid("live-follow")} className="btn ghost follow" aria-pressed={follow} onClick={followLive}
          title="Keep the newest data at the right edge and the price in view (double-click the chart does the same)">
          {follow ? "Following live" : "Back to live"}
        </button>
      </div>
      <div className="footer">
        <span id={pid("live-readout")} className="live-readout" title="Wheel: zoom time · Shift + wheel or drag the price axis: zoom price · drag: move · double-click: back to live">
          {hit ? readout(hit, zone, precision, symbol?.base_asset ?? symbol?.symbol ?? "")
            : "Point at the heatmap to read it"}
        </span>
        <span className="legend"><i className="swatch live-key" style={{ background: `linear-gradient(90deg, ${ramp(settings.look ?? {}).join(", ")})` }} />Resting orders: dark = few, bright = many</span>
        <span className="legend"><i className="swatch up-dot" />Bought at the ask</span>
        <span className="legend"><i className="swatch down-dot" />Sold at the bid</span>
        <span className="muted">Records only while open, up to 4 hours, never stored{feed?.store?.recorded ? " · older columns are from your recorder" : ""}</span>
      </div>
    </>
  );
}

function readout(h: Hit, zone: Zone, precision: number, coin: string): string {
  const where = h.side === "spread" ? "inside the spread" : `on the ${h.side}`;
  const trades = h.buy + h.sell > 0 ? ` · trades then: ${fmt(h.buy)} ${coin} bought, ${fmt(h.sell)} ${coin} sold` : "";
  const note = h.covered ? "" : " (beyond the first 1,000 levels: only orders that changed since are known)";
  return `${formatClock(h.time / 1000, zone)} · ${h.pLo.toFixed(precision)}–${h.pHi.toFixed(precision)} · `
    + `${compactUsd(h.usd)} resting (${fmt(h.qty)} ${coin}) ${where}${note}${trades}`;
}

function fmt(q: number): string {
  return q >= 100 ? q.toFixed(0) : q >= 1 ? q.toFixed(2) : q.toPrecision(2);
}
