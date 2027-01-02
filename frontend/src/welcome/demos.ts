/**
 * What moves and can be played with on the page that presents OBRIUM (D-199): the background, a footprint to open, fees
 * eating a strategy, and windows to drag. Everything here is drawn from made-up figures and says so on the page.
 */
import { afterCosts, candleFigures, makeCandles, makeTrades, seeded, type DemoCandle } from "./demoData";

const el = <T extends Element>(id: string) => document.getElementById(id) as unknown as T;
const SVG = "http://www.w3.org/2000/svg";
const make = (tag: string, attrs: Record<string, string | number> = {}, text = "") => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (text) e.textContent = text;
  return e;
};
const div = (className: string, text = "") => { const e = document.createElement("div"); e.className = className; e.textContent = text; return e; };
const money = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(Math.round(v)).toLocaleString("en-US")}`;

// ---- the background: an order book over time, drawn as the app draws its heatmap -----------------------------
export function backdrop(): void {
  const canvas = el<HTMLCanvasElement>("backdrop"), pause = el<HTMLButtonElement>("pause"), ctx = canvas.getContext("2d");
  if (!ctx) return;
  const css = getComputedStyle(document.documentElement), colour = (name: string) => css.getPropertyValue(name).trim();
  const ramp = [colour("--w-heat-1"), colour("--w-heat-2"), colour("--w-heat-3"), colour("--w-heat-4")], up = colour("--w-up"), down = colour("--w-down");
  const STEP = 3, ROW = 5;
  let r = seeded(11), walls: { y: number; power: number; life: number }[] = [], price = 0.62, width = 0, height = 0, last_y = 0;

  const column = (x: number) => {
    ctx.clearRect(x, 0, STEP, height);
    price = Math.min(0.85, Math.max(0.35, price + (r() - 0.5) * 0.016));
    if (r() < 0.16) walls.push({ y: Math.floor(r() * height / ROW) * ROW, power: r() ** 2, life: 20 + Math.floor(r() * 260) });
    walls = walls.filter((w) => --w.life > 0);
    for (let y = 0; y < height; y += ROW * 2) {
      if (r() < 0.22) { ctx.globalAlpha = 0.1 + r() * 0.2; ctx.fillStyle = ramp[0]!; ctx.fillRect(x, y, STEP, ROW - 1); }
    }
    for (const w of walls) {
      ctx.globalAlpha = 0.25 + w.power * 0.75;
      ctx.fillStyle = ramp[Math.min(3, Math.floor(w.power * 4))]!;
      ctx.fillRect(x, w.y, STEP, ROW - 1);
    }
    const y = price * height, from = x ? last_y : y;
    ctx.globalAlpha = 0.9; ctx.fillStyle = down; ctx.fillRect(x, Math.min(y, from), STEP, Math.abs(y - from) + 2);
    last_y = y;
    if (r() < 0.035) {
      ctx.globalAlpha = 0.55; ctx.fillStyle = r() < 0.5 ? up : down;
      ctx.beginPath(); ctx.arc(x - 6, y, 3 + r() ** 3 * 16, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  const fill = () => {
    const box = canvas.getBoundingClientRect();
    width = Math.round(box.width); height = Math.round(box.height);
    canvas.width = width; canvas.height = height;
    r = seeded(11); walls = []; price = 0.62;
    for (let x = 0; x < width; x += STEP) column(x);
  };
  fill();
  let resizing = 0;
  addEventListener("resize", () => { clearTimeout(resizing); resizing = window.setTimeout(() => { if (Math.round(canvas.getBoundingClientRect().width) !== width) fill(); }, 150); });

  let running = !matchMedia("(prefers-reduced-motion: reduce)").matches, seen = true, last = 0;
  const label = () => { pause.textContent = running ? "Pause the background" : "Move the background"; };
  const frame = (t: number) => {
    if (running && seen && t - last > 80) {
      last = t;
      ctx.globalCompositeOperation = "copy";
      ctx.drawImage(canvas, -STEP, 0);
      ctx.globalCompositeOperation = "source-over";
      column(width - STEP);
    }
    requestAnimationFrame(frame);
  };
  new IntersectionObserver((entries) => { seen = entries[0]!.isIntersecting; }).observe(canvas);
  pause.addEventListener("click", () => { running = !running; label(); });
  label();
  requestAnimationFrame(frame);
}

// ---- a footprint to open -------------------------------------------------------------------------------------
export function footprint(): void {
  const candles = makeCandles(21, 9), chart = el<HTMLElement>("fp-chart"), facts = el<HTMLElement>("fp-facts");
  const top = Math.max(...candles.map((c) => c.high)), bottom = Math.min(...candles.map((c) => c.low));
  const largest = Math.max(...candles.flatMap((c) => c.rows.map((x) => x.sold + x.bought)));
  let mode: "cells" | "delta" | "volume" = "cells", chosen = candles.length - 1;

  const draw = () => {
    chart.replaceChildren(...candles.map((c: DemoCandle, i) => {
      const figures = candleFigures(c.rows), button = document.createElement("button");
      button.type = "button";
      button.className = "fp-candle";
      button.setAttribute("aria-pressed", String(i === chosen));
      button.setAttribute("aria-label", `Candle ${i + 1}: ${figures.volume} traded, delta ${figures.delta}`);
      button.style.setProperty("--rows", String(top - bottom + 1));
      const stick = div(`fp-stick ${c.close >= c.open ? "up" : "down"}`);
      stick.style.gridRow = `${top - c.high + 1} / ${top - c.low + 2}`;
      button.append(stick, ...c.rows.map((row) => {
        const d = row.bought - row.sold, total = row.sold + row.bought;
        const cell = div(`fp-cell ${d >= 0 ? "up" : "down"}`);
        cell.style.gridRow = String(top - row.price + 1);
        cell.style.setProperty("--weight", String(Math.min(1, total / largest)));
        cell.textContent = mode === "cells" ? `${row.sold} × ${row.bought}` : mode === "delta" ? `${d > 0 ? "+" : ""}${d}` : String(total);
        if (row.price === figures.poc) cell.classList.add("poc");
        if (figures.oneSided.includes(row.price)) cell.classList.add("strong");
        return cell;
      }));
      button.addEventListener("click", () => { chosen = i; draw(); (chart.children[i] as HTMLElement).focus(); });
      return button;
    }));
    const c = candles[chosen]!, f = candleFigures(c.rows);
    const fact = (name: string, value: string, tone = "") => { const box = div("fact"); box.append(div("fact-name", name), div(`fact-value ${tone}`, value)); return box; };
    facts.replaceChildren(
      fact("Traded", String(f.volume)),
      fact("Delta, bought minus sold", `${f.delta > 0 ? "+" : ""}${f.delta}`, f.delta >= 0 ? "up" : "down"),
      fact("Busiest price (point of control)", String(f.poc)),
      fact("Prices with one side three times the other", f.oneSided.length ? f.oneSided.join(", ") : "none"),
    );
  };
  for (const b of el<HTMLElement>("fp-modes").querySelectorAll("button")) {
    b.addEventListener("click", () => {
      mode = b.dataset.mode as typeof mode;
      for (const other of el<HTMLElement>("fp-modes").querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === b));
      draw();
    });
  }
  draw();
}

// ---- fees eating a strategy ----------------------------------------------------------------------------------
export function costs(): void {
  const svg = el<SVGSVGElement>("cost-chart"), out = el<HTMLElement>("cost-figures"), readout = el<HTMLElement>("cost-read");
  const fee = el<HTMLInputElement>("cost-fee"), slip = el<HTMLInputElement>("cost-slip"), count = el<HTMLInputElement>("cost-count");
  // Drawn at the width it is shown, so that its lettering keeps its size on a phone.
  const H = 320, PAD = 72;
  let W = 800;
  let now: ReturnType<typeof afterCosts>, x = (_: number) => 0;
  const draw = () => {
    const trades = makeTrades(4, Number(count.value));
    W = Math.max(260, Math.round(svg.getBoundingClientRect().width) || 800);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    now = afterCosts(trades, { notional: 10_000, feePerSide: Number(fee.value) / 100, slippagePerSide: Number(slip.value) / 100 });
    const all = [0, ...now.before, ...now.after], hi = Math.max(...all), lo = Math.min(...all), span = hi - lo || 1;
    x = (i: number) => PAD + (i / Math.max(1, trades.length - 1)) * (W - PAD - 12);
    const y = (v: number) => 14 + ((hi - v) / span) * (H - 44);
    const line = (values: number[], className: string) => make("polyline", { class: className, points: values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ") });
    const grid = [hi, 0, lo].filter((v, i, a) => a.indexOf(v) === i).flatMap((v) => [
      make("line", { class: v === 0 ? "cost-zero" : "cost-grid", x1: PAD, x2: W - 12, y1: y(v), y2: y(v) }),
      make("text", { class: "cost-axis", x: PAD - 8, y: y(v) + 4, "text-anchor": "end" }, money(v))]);
    svg.replaceChildren(...grid, line(now.before, "cost-before"), line(now.after, "cost-after"),
      make("text", { class: "cost-axis", x: W - 12, y: H - 6, "text-anchor": "end" }, `${trades.length} trades`), make("line", { id: "cost-mark", class: "cost-mark", y1: 10, y2: H - 28, x1: -9, x2: -9 }));
    const last = (v: number[]) => v[v.length - 1] ?? 0;
    const box = (name: string, value: string, tone = "") => { const b = div("fact"); b.append(div("fact-name", name), div(`fact-value ${tone}`, value)); return b; };
    out.replaceChildren(box("Before costs", money(last(now.before))), box("Fees and slippage", money(-now.costs)), box("Left over", money(last(now.after)), last(now.after) >= 0 ? "up" : "down"));
    for (const input of [fee, slip, count]) el<HTMLOutputElement>(`${input.id}-out`).textContent = input === count ? input.value : `${Number(input.value).toFixed(3)} %`;
    readout.textContent = "Point at the chart to read one trade.";
  };
  svg.addEventListener("pointermove", (e) => {
    const box = svg.getBoundingClientRect(), at = ((e.clientX - box.left) / box.width) * W;
    const i = Math.max(0, Math.min(now.before.length - 1, Math.round(((at - PAD) / (W - PAD - 12)) * (now.before.length - 1))));
    const mark = document.getElementById("cost-mark")!;
    mark.setAttribute("x1", String(x(i))); mark.setAttribute("x2", String(x(i)));
    readout.textContent = `After trade ${i + 1}: ${money(now.before[i]!)} before costs, ${money(now.after[i]!)} after.`;
  });
  for (const input of [fee, slip, count]) input.addEventListener("input", draw);
  new ResizeObserver(() => { if (Math.round(svg.getBoundingClientRect().width) !== W) draw(); }).observe(svg);
  draw();
}

// ---- windows to drag ------------------------------------------------------------------------------------------
const COLS = 24, ROWS = 16;
const FOUR = [[0, 0, 13, 9], [13, 0, 11, 9], [0, 9, 10, 7], [10, 9, 14, 7]];
const LOOSE = [[1, 1, 13, 9], [12, 2, 10, 10], [3, 8, 11, 7], [13, 9, 10, 6]];

function picture(kind: string): Element {
  const r = seeded(kind.length * 31 + kind.charCodeAt(0));
  if (kind === "book") {
    const box = div("mini-book");
    for (let i = 0; i < 12; i++) {
      const row = div("mini-row"), bar = div(i < 6 ? "mini-bar down" : "mini-bar up");
      bar.style.width = `${12 + r() * 70}%`;
      row.append(div("mini-price", String(112 - i)), bar);
      box.append(row);
    }
    return box;
  }
  if (kind === "list") {
    const box = div("mini-list");
    for (const name of ["BTC", "ETH", "SOL", "XRP", "DOGE", "LINK"]) {
      const row = div("mini-line"), change = (r() - 0.5) * 8;
      row.append(div("", name), div(change >= 0 ? "up" : "down", `${change >= 0 ? "+" : ""}${change.toFixed(2)}%`));
      box.append(row);
    }
    return box;
  }
  const svg = make("svg", { viewBox: "0 0 200 100", preserveAspectRatio: "none", class: "mini-svg" });
  let v = 50;
  if (kind === "candles") {
    for (let i = 0; i < 32; i++) {
      const open = v, close = Math.max(12, Math.min(88, v + (r() - 0.5) * 20)), tone = close <= open ? "up" : "down";
      svg.append(make("line", { class: tone, x1: i * 6.25 + 3, x2: i * 6.25 + 3, y1: Math.min(open, close) - r() * 7, y2: Math.max(open, close) + r() * 7 }),
        make("rect", { class: tone, x: i * 6.25 + 1, width: 4, y: Math.min(open, close), height: Math.max(1.5, Math.abs(close - open)) }));
      v = close;
    }
  } else {
    const points = Array.from({ length: 50 }, (_, i) => { v = Math.max(8, Math.min(92, v + (r() - 0.46) * 14)); return `${i * 4.08},${v}`; });
    svg.append(make("polyline", { class: "mini-cvd", points: points.join(" ") }));
  }
  return svg;
}

export function desk(): void {
  const board = el<HTMLElement>("board"), windows = [...board.querySelectorAll<HTMLElement>(".win")];
  let places = LOOSE.map((p) => [...p]);
  const put = () => windows.forEach((w, i) => {
    const [cx, cy, cw, ch] = places[i]!;
    Object.assign(w.style, { left: `${(cx! / COLS) * 100}%`, top: `${(cy! / ROWS) * 100}%`, width: `${(cw! / COLS) * 100}%`, height: `${(ch! / ROWS) * 100}%` });
  });
  const front = (w: HTMLElement) => { for (const o of windows) o.classList.toggle("front", o === w); };
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const move = (i: number, dx: number, dy: number, from: number[], sizing: boolean) => {
    const [x, y, w, h] = from as [number, number, number, number];
    places[i] = sizing ? [x, y, clamp(w + dx, 6, COLS - x), clamp(h + dy, 5, ROWS - y)] : [clamp(x + dx, 0, COLS - w), clamp(y + dy, 0, ROWS - h), w, h];
    put();
  };
  windows.forEach((w, i) => {
    w.querySelector(".win-body")!.append(picture(w.dataset.kind!));
    w.addEventListener("pointerdown", () => front(w));
    for (const [handle, sizing] of [[w.querySelector<HTMLElement>(".win-bar")!, false], [w.querySelector<HTMLElement>(".win-size")!, true]] as const) {
      handle.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        handle.setPointerCapture(e.pointerId);
        const from = [...places[i]!], box = board.getBoundingClientRect(), x = e.clientX, y = e.clientY;
        const drag = (m: PointerEvent) => move(i, Math.round(((m.clientX - x) / box.width) * COLS), Math.round(((m.clientY - y) / box.height) * ROWS), from, sizing);
        const stop = () => { handle.removeEventListener("pointermove", drag); handle.removeEventListener("pointerup", stop); handle.removeEventListener("pointercancel", stop); };
        handle.addEventListener("pointermove", drag);
        handle.addEventListener("pointerup", stop);
        handle.addEventListener("pointercancel", stop);
      });
    }
    w.querySelector<HTMLElement>(".win-bar")!.addEventListener("keydown", (e) => {
      const step = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
      if (!step) return;
      e.preventDefault(); front(w); move(i, step[0], step[1], places[i]!, e.shiftKey);
    });
  });
  el<HTMLButtonElement>("board-four").addEventListener("click", () => { places = FOUR.map((p) => [...p]); put(); });
  el<HTMLButtonElement>("board-reset").addEventListener("click", () => { places = LOOSE.map((p) => [...p]); put(); });
  put();
}
