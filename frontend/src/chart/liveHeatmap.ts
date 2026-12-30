/**
 * Drawing of the live order-book heatmap (D-098): time runs left to right, price bottom to top, and each
 * pixel's colour shows how much was resting in the order book at that price at that moment. On top: the
 * best bid and ask, trades as circles (size = volume, colour = aggressor side), and on the right the
 * order book right now as horizontal bars. Colours are read from `palette` at every draw.
 */
import type { LiveFeed } from "../live/feed";
import type { Column, HeatStore } from "../live/heatStore";
import { formatClock, type Zone } from "../format";
import { fonts, mix, palette, rgb, rgba } from "../theme";
import { heatModel, ramp } from "./heatSettings";
import type { Look, Value } from "./look";

export const AXIS_W = 70;
export const PROFILE_W = 76;
export const TIME_H = 22;

export interface View {
  /** Keep the newest data at the right edge and the price in view */
  follow: boolean;
  /** Exchange time (ms) at the right edge of the plot */
  tRight: number;
  msPerPx: number;
  /** Price at the vertical middle of the plot and price per pixel */
  pCenter: number;
  pPerPx: number;
}

export interface DrawOptions {
  /** Brightness: >1 makes thinner liquidity brighter */
  contrast: number;
  /** Price rows are grouped by this many base rows */
  group: number;
  trades: boolean;
  zone: Zone;
  precision: number;
  crosshair: { x: number; y: number } | null;
  /** What the heatmap's boxes say (D-171) */
  look?: Look;
}

const opt = <T extends Value>(o: { look?: Look }, key: string): T => heatModel.value(o.look ?? {}, key) as T;

export const MS_PER_PX = { min: 25, max: 60_000, initial: 250 };

/** The default view around a mid price: about ±0.3 % of the price in view. */
export function initialView(mid: number, plotHeight: number, now: number, halfRange = 0.3, msPerPx: number = MS_PER_PX.initial): View {
  return { follow: true, tRight: now, msPerPx, pCenter: mid, pPerPx: (mid * halfRange * 0.02) / Math.max(plotHeight, 50) };
}

export function clampView(v: View, rowSize: number, mid: number, plotHeight: number): View {
  const pMin = rowSize / 12, pMax = (mid * 0.25) / Math.max(plotHeight, 50);
  return {
    ...v,
    msPerPx: Math.min(MS_PER_PX.max, Math.max(MS_PER_PX.min, v.msPerPx)),
    pPerPx: Math.min(pMax, Math.max(pMin, v.pPerPx)),
  };
}

/** 256 RGB triples interpolated along the theme's heat ramp. */
export function buildLut(stops: string[], n = 256): Uint8ClampedArray {
  const out = new Uint8ClampedArray(n * 3);
  const cols = stops.map((s) => rgb(s).split(", ").map(Number));
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * (cols.length - 1);
    const k = Math.min(cols.length - 2, Math.floor(x)), f = x - k;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = cols[k]![c]! + (cols[k + 1]![c]! - cols[k]![c]!) * f;
  }
  return out;
}

/** The q-quantile (0..1) of the positive values. */
export function quantile(values: ArrayLike<number>, q: number): number {
  const pos: number[] = [];
  for (let i = 0; i < values.length; i++) if (values[i]! > 0) pos.push(values[i]!);
  if (!pos.length) return 0;
  pos.sort((a, b) => a - b);
  return pos[Math.min(pos.length - 1, Math.floor(q * pos.length))]!;
}

/** Share of cells that saturate at contrast 1 (the brightest 1 %). */
export const CLIP_QUANTILE = 0.99;

/** Maps a value to 0..1 on the colour ramp: values at or above `clip` saturate. */
export function heatLevel(v: number, clip: number, curve = 0.8): number {
  if (!(v > 0) || !(clip > 0)) return 0;
  return Math.min(1, v / clip) ** curve;
}

/** "Nice" step (1, 2, 2.5, 5 x 10^k) of at least `raw`. */
export function niceStep(raw: number): number {
  const mag = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw - 1e-12) ?? 10 * mag);
}

const TIME_STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200].map((s) => s * 1000);

export function compactUsd(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

/** Prefix sums of a column's rows (cached), so that any price range sums in constant time. */
const prefixCache = new WeakMap<Column, Float64Array>();
function prefix(col: Column): Float64Array {
  let p = prefixCache.get(col);
  if (!p) {
    p = new Float64Array(col.qty.length + 1);
    for (let i = 0; i < col.qty.length; i++) p[i + 1] = p[i]! + col.qty[i]!;
    prefixCache.set(col, p);
  }
  return p;
}

/** Quantity (coins) resting in rows r0..r1 (inclusive) of a column. */
export function rangeQty(col: Column, r0: number, r1: number): number {
  const p = prefix(col);
  const a = Math.max(0, r0 - col.lo), b = Math.min(col.qty.length, r1 - col.lo + 1);
  return b > a ? p[b]! - p[a]! : 0;
}

export interface Hit {
  time: number;
  pLo: number;
  pHi: number;
  qty: number;
  usd: number;
  side: "bids" | "asks" | "spread";
  covered: boolean;
  buy: number;
  sell: number;
}

export class LiveHeatmapRenderer {
  private image: ImageData | null = null;
  private values = new Float32Array(0);

  /** Plot area (CSS px) for a canvas of w x h. */
  static plot(w: number, h: number, book = PROFILE_W) {
    return { w: Math.max(10, w - AXIS_W - book), h: Math.max(10, h - TIME_H) };
  }

  /** Width of the book at the right edge, 0 when it is off. */
  static bookWidth(look: Look | undefined): number { return opt<boolean>({ look }, "heat.bookShow") ? opt<number>({ look }, "heat.bookWidth") : 0; }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, feed: LiveFeed, view: View, o: DrawOptions): void {
    const store = feed.store;
    const book = LiveHeatmapRenderer.bookWidth(o.look);
    const { w: pw, h: ph } = LiveHeatmapRenderer.plot(w, h, book);
    ctx.save();
    ctx.fillStyle = ramp(o.look ?? {})[0]!;
    ctx.fillRect(0, 0, w, h);
    if (store) {
      this.drawHeat(ctx, store, view, o, pw, ph);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, pw, ph);
      ctx.clip();
      this.drawMark(ctx, o, pw, ph);
      if (opt<boolean>(o, "heat.quotesShow")) this.drawBidAsk(ctx, store, view, o, pw, ph);
      if (o.trades) this.drawTrades(ctx, store, view, o, pw, ph);
      if (o.crosshair && opt<boolean>(o, "heat.crosshair") && o.crosshair.x < pw && o.crosshair.y < ph) {
        ctx.strokeStyle = rgba(palette.text, 0.35);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(Math.round(o.crosshair.x) + 0.5, 0); ctx.lineTo(Math.round(o.crosshair.x) + 0.5, ph);
        ctx.moveTo(0, Math.round(o.crosshair.y) + 0.5); ctx.lineTo(pw, Math.round(o.crosshair.y) + 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
      if (book) this.drawProfile(ctx, feed, store, view, o, pw, ph);
    }
    this.drawAxes(ctx, feed, view, o, pw, ph, w, h);
    ctx.restore();
  }

  /** The name across the plot, like on the candle charts (the background of every chart). */
  private drawMark(ctx: CanvasRenderingContext2D, o: DrawOptions, pw: number, ph: number): void {
    const text = opt<string>(o, "heat.markText");
    if (!opt<boolean>(o, "heat.mark") || !text) return;
    ctx.save();
    const size = Math.min(opt<number>(o, "heat.markSize"), pw / (text.length * 0.72));
    ctx.font = `700 ${Math.round(size)}px ${fonts.ui}`;
    ctx.fillStyle = rgba(opt<string>(o, "heat.markColor") || palette.text, opt<number>(o, "heat.markOpacity") / 100);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, pw / 2, ph / 2);
    ctx.restore();
  }

  private drawHeat(ctx: CanvasRenderingContext2D, store: HeatStore, view: View, o: DrawOptions, pw: number, ph: number): void {
    const n = pw * ph;
    if (!this.image || this.image.width !== pw || this.image.height !== ph) {
      this.image = new ImageData(pw, ph);
      this.values = new Float32Array(n);
    }
    const img = this.image.data, vals = this.values;
    vals.fill(0);
    const covered = new Uint8Array(n);
    const row = store.rowSize, g = row * Math.max(1, o.group);
    const pTop = view.pCenter + (ph / 2) * view.pPerPx;
    // Rows each pixel row adds up: its display row, widened to the pixel when zoomed far out.
    const r0s = new Int32Array(ph), r1s = new Int32Array(ph);
    const mids = new Float64Array(ph);
    for (let y = 0; y < ph; y++) {
      const hi = pTop - y * view.pPerPx, lo = hi - view.pPerPx, mid = (hi + lo) / 2;
      const d0 = Math.floor(mid / g) * g;
      const a = Math.min(lo, d0), b = Math.max(hi, d0 + g);
      r0s[y] = Math.floor(a / row + 1e-9);
      r1s[y] = Math.max(r0s[y]!, Math.ceil(b / row - 1e-9) - 1);
      mids[y] = mid;
    }
    let lastIdx = -2, sampleStep = 0;
    const samples: number[] = [];
    for (let x = 0; x < pw; x++) {
      const t = view.tRight - (pw - x - 0.5) * view.msPerPx;
      const idx = store.find(t);
      if (idx < 0) continue;
      const col = store.columns[idx]!;
      const fresh = idx !== lastIdx;
      lastIdx = idx;
      for (let y = 0; y < ph; y++) {
        const q = rangeQty(col, r0s[y]!, r1s[y]!);
        if (!(q > 0)) continue;
        const v = q * mids[y]!;
        vals[y * pw + x] = v;
        covered[y * pw + x] = mids[y]! >= col.coverLo && mids[y]! <= col.coverHi ? 1 : 0;
        if (fresh && (sampleStep++ % 3 === 0)) samples.push(v);
      }
    }
    const clip = quantile(samples, opt<number>(o, "heat.clip") / 100) / Math.max(0.05, o.contrast);
    const lut = buildLut(ramp(o.look ?? {}));
    const curve = opt<number>(o, "heat.curve"), least = Number(opt<string>(o, "heat.minUsd")), beyond = Math.round(opt<number>(o, "heat.beyond") * 2.55);
    for (let i = 0; i < n; i++) {
      const lvl = vals[i]! < least ? 0 : heatLevel(vals[i]!, clip, curve);
      const j = i * 4;
      if (lvl <= 0) { img[j + 3] = 0; continue; }
      const k = Math.round(lvl * 255) * 3;
      img[j] = lut[k]!; img[j + 1] = lut[k + 1]!; img[j + 2] = lut[k + 2]!;
      // Outside the last full snapshot only changed levels are known: drawn fainter.
      img[j + 3] = covered[i] ? 255 : beyond;
    }
    // ImageData ignores the context's transform: draw it through a bitmap-sized offscreen canvas.
    const off = offscreen(pw, ph);
    off.getContext("2d")!.putImageData(this.image, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, pw, ph);
  }

  private drawBidAsk(ctx: CanvasRenderingContext2D, store: HeatStore, view: View, o: DrawOptions, pw: number, ph: number): void {
    const yOf = (p: number) => ph / 2 - (p - view.pCenter) / view.pPerPx;
    const tLeft = view.tRight - pw * view.msPerPx;
    const first = store.firstAfter(tLeft);
    for (const [key, colour] of [["bid", opt<string>(o, "heat.bid") || palette.up], ["ask", opt<string>(o, "heat.ask") || palette.down]] as const) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = opt<number>(o, "heat.quoteWidth");
      ctx.beginPath();
      let started = false, prevEnd = -Infinity;
      for (let i = first; i < store.columns.length; i++) {
        const c = store.columns[i]!;
        if (c.t > view.tRight) break;
        const p = c[key];
        if (!Number.isFinite(p)) { started = false; continue; }
        const x0 = pw - (view.tRight - c.t) / view.msPerPx, x1 = pw - (view.tRight - c.t - c.dt) / view.msPerPx;
        const y = yOf(p);
        if (!started || c.t > prevEnd + 1) { ctx.moveTo(x0, y); started = true; } else ctx.lineTo(x0, y);
        ctx.lineTo(x1, y);
        prevEnd = c.t + c.dt;
      }
      ctx.stroke();
    }
  }

  private drawTrades(ctx: CanvasRenderingContext2D, store: HeatStore, view: View, o: DrawOptions, pw: number, ph: number): void {
    // Trades are grouped into buckets at least this many points wide so the circles stay readable when zoomed out.
    const bucketMs = Math.max(500, niceStep(opt<number>(o, "heat.tradeGroup") * view.msPerPx / 500) * 500);
    const up = opt<string>(o, "heat.buy") || palette.up, down = opt<string>(o, "heat.sell") || palette.down;
    const alpha = opt<number>(o, "heat.tradeOpacity") / 100, scale = opt<number>(o, "heat.tradeSize") / 100;
    const least = Number(opt<string>(o, "heat.tradeMin")), pie = opt<string>(o, "heat.tradeStyle") === "pie";
    const tLeft = view.tRight - pw * view.msPerPx;
    const buckets = new Map<number, { buy: number; sell: number; px: number }>();
    for (let i = store.firstAfter(tLeft); i < store.columns.length; i++) {
      const c = store.columns[i]!;
      if (c.t > view.tRight) break;
      const vol = c.buy + c.sell;
      if (!(vol > 0)) continue;
      const k = Math.floor(c.t / bucketMs) * bucketMs;
      const b = buckets.get(k) ?? { buy: 0, sell: 0, px: 0 };
      b.buy += c.buy; b.sell += c.sell; b.px += c.buyPx + c.sellPx;
      buckets.set(k, b);
    }
    if (!buckets.size) return;
    const vols = [...buckets.values()].map((b) => b.buy + b.sell);
    const ref = Math.max(quantile(vols, 0.9), 1e-12);
    const maxR = Math.min(26, Math.max(6, bucketMs / view.msPerPx * 1.4));
    for (const [k, b] of buckets) {
      const vol = b.buy + b.sell;
      if (b.px < least) continue;   // px is the sum of quantity x price: the money traded
      const x = pw - (view.tRight - k - bucketMs / 2) / view.msPerPx;
      const y = ph / 2 - (b.px / vol - view.pCenter) / view.pPerPx;
      const r = Math.max(1.5, Math.min(maxR, Math.sqrt(vol / ref) * maxR * 0.55)) * scale;
      const buyShare = pie ? b.buy / vol : b.buy >= b.sell ? 1 : 0;
      // A pie: the buyers' share in the buyer colour, the sellers' in the seller colour.
      const start = -Math.PI / 2;
      if (buyShare > 0) {
        ctx.fillStyle = rgba(up, alpha);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, start, start + buyShare * 2 * Math.PI); ctx.closePath(); ctx.fill();
      }
      if (buyShare < 1) {
        ctx.fillStyle = rgba(down, alpha);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, start + buyShare * 2 * Math.PI, start + 2 * Math.PI); ctx.closePath(); ctx.fill();
      }
      if (!opt<boolean>(o, "heat.tradeRing")) continue;
      ctx.strokeStyle = rgba(palette.text, 0.55);
      ctx.lineWidth = 1;
      // Broken when more was sold than bought, so that the two are told apart without colour (brief item 41).
      ctx.setLineDash(b.sell > b.buy ? [2, 2] : []);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  /** The order book right now, as bars per pixel row: bids in the buyer colour, asks in the seller colour. */
  private drawProfile(ctx: CanvasRenderingContext2D, feed: LiveFeed, store: HeatStore, view: View, o: DrawOptions, pw: number, ph: number): void {
    const x0 = pw + 1, across = opt<number>(o, "heat.bookWidth"), strength = opt<number>(o, "heat.bookOpacity") / 100;
    ctx.fillStyle = mix(palette.surface, palette.raised, 0.6);
    ctx.fillRect(x0, 0, across - 1, ph);
    if (!feed.book.synced) return;
    const band = Math.max(2, Math.ceil(store.rowSize / view.pPerPx));
    const bins = Math.ceil(ph / band);
    const bid = new Float64Array(bins), ask = new Float64Array(bins);
    const pTop = view.pCenter + (ph / 2) * view.pPerPx;
    for (const [side, arr] of [[feed.book.bids, bid], [feed.book.asks, ask]] as const) {
      for (const [p, q] of side) {
        const y = (pTop - p) / view.pPerPx;
        if (y < 0 || y >= ph) continue;
        arr[Math.floor(y / band)]! += q * p;
      }
    }
    let max = 0;
    for (let i = 0; i < bins; i++) max = Math.max(max, bid[i]!, ask[i]!);
    if (!(max > 0)) return;
    const width = across - 8;
    for (let i = 0; i < bins; i++) {
      for (const [arr, colour] of [[bid, opt<string>(o, "heat.bid") || palette.up], [ask, opt<string>(o, "heat.ask") || palette.down]] as const) {
        const v = arr[i]!;
        if (!(v > 0)) continue;
        ctx.fillStyle = rgba(colour, strength);
        ctx.fillRect(x0 + 2, i * band, Math.max(1, (v / max) * width), Math.max(1, band - 1));
      }
    }
    if (!opt<boolean>(o, "heat.bookLabel")) return;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(x0 + 1, ph - 14, 54, 14);
    ctx.fillStyle = palette.muted;
    ctx.font = `12px ${fonts.mono}`;
    ctx.textAlign = "left";
    ctx.fillText("Book now", x0 + 4, ph - 4);
  }

  private drawAxes(ctx: CanvasRenderingContext2D, feed: LiveFeed, view: View, o: DrawOptions, pw: number, ph: number, w: number, h: number): void {
    const book = LiveHeatmapRenderer.bookWidth(o.look), label = opt<string>(o, "heat.textColor") || palette.muted;
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pw + 0.5, 0); ctx.lineTo(pw + 0.5, ph);
    ctx.moveTo(pw + book + 0.5, 0); ctx.lineTo(pw + book + 0.5, ph);
    ctx.moveTo(0, ph + 0.5); ctx.lineTo(w, ph + 0.5);
    ctx.stroke();
    ctx.font = `${opt<number>(o, "heat.text")}px ${fonts.mono}`;
    ctx.fillStyle = label;
    // Price axis
    const ax = pw + book + 6;
    const step = niceStep(view.pPerPx * 40);
    const pTop = view.pCenter + (ph / 2) * view.pPerPx;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (let p = Math.floor(pTop / step) * step; p > pTop - ph * view.pPerPx; p -= step) {
      const y = (pTop - p) / view.pPerPx;
      if (y < 8 || y > ph - 8) continue;
      ctx.fillText(p.toFixed(Math.max(0, Math.min(o.precision, -Math.floor(Math.log10(step)) + 1))), ax, y);
      ctx.fillStyle = palette.grid;
      ctx.fillRect(pw + book, Math.round(y), 4, 1);
      ctx.fillStyle = label;
    }
    // Last mid price, highlighted
    const bid = feed.book.bestBid(), ask = feed.book.bestAsk();
    if (feed.book.synced && bid !== null && ask !== null) {
      const mid = (bid + ask) / 2, y = (pTop - mid) / view.pPerPx;
      if (y > 0 && y < ph) {
        ctx.fillStyle = palette.raised;
        ctx.fillRect(pw + book + 1, y - 8, AXIS_W - 1, 16);
        ctx.fillStyle = palette.text;
        ctx.fillText(mid.toFixed(o.precision), ax, y);
      }
    }
    // Crosshair price
    if (o.crosshair && opt<boolean>(o, "heat.crosshair") && o.crosshair.y < ph && o.crosshair.x < pw) {
      const p = pTop - o.crosshair.y * view.pPerPx;
      ctx.fillStyle = palette.accent;
      ctx.fillRect(pw + book + 1, o.crosshair.y - 8, AXIS_W - 1, 16);
      ctx.fillStyle = palette.bg;
      ctx.fillText(p.toFixed(o.precision), ax, o.crosshair.y);
    }
    // Time axis
    ctx.fillStyle = label;
    ctx.textAlign = "center";
    const tStep = TIME_STEPS.find((s) => s / view.msPerPx >= 90) ?? TIME_STEPS[TIME_STEPS.length - 1]!;
    const tLeft = view.tRight - pw * view.msPerPx;
    for (let t = Math.ceil(tLeft / tStep) * tStep; t <= view.tRight; t += tStep) {
      const x = pw - (view.tRight - t) / view.msPerPx;
      if (x < 25 || x > pw - 25) continue;
      ctx.fillText(formatClock(t / 1000, o.zone, tStep < 60_000), x, ph + TIME_H / 2 + 1);
    }
    ctx.textBaseline = "alphabetic";
    void h;
  }

  /** What is under the pointer (plot coordinates), for the readout. */
  hit(store: HeatStore | null, view: View, o: DrawOptions, x: number, y: number, pw: number, ph: number): Hit | null {
    if (!store || x < 0 || y < 0 || x >= pw || y >= ph) return null;
    const t = view.tRight - (pw - x - 0.5) * view.msPerPx;
    const idx = store.find(t);
    if (idx < 0) return null;
    const col = store.columns[idx]!;
    const row = store.rowSize, g = row * Math.max(1, o.group);
    const pTop = view.pCenter + (ph / 2) * view.pPerPx;
    const hi = pTop - y * view.pPerPx, lo = hi - view.pPerPx, mid = (hi + lo) / 2;
    const d0 = Math.floor(mid / g) * g;
    const pLo = Math.min(lo, d0), pHi = Math.max(hi, d0 + g);
    const r0 = Math.floor(pLo / row + 1e-9), r1 = Math.max(r0, Math.ceil(pHi / row - 1e-9) - 1);
    const qty = rangeQty(col, r0, r1);
    const side = mid <= col.bid ? "bids" : mid >= col.ask ? "asks" : "spread";
    return { time: col.t, pLo: r0 * row, pHi: (r1 + 1) * row, qty, usd: qty * mid, side,
      covered: mid >= col.coverLo && mid <= col.coverHi, buy: col.buy, sell: col.sell };
  }
}

let offCanvas: HTMLCanvasElement | null = null;
function offscreen(w: number, h: number): HTMLCanvasElement {
  if (!offCanvas) offCanvas = document.createElement("canvas");
  if (offCanvas.width !== w) offCanvas.width = w;
  if (offCanvas.height !== h) offCanvas.height = h;
  return offCanvas;
}
