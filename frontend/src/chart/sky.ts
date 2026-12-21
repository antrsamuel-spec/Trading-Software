/** Quiet moving backgrounds behind the price charts (D-140): a night sky, an aurora, slow constellations and a deep field
 * of stars flying past. Colours come from the theme. One shared loop draws them at most 30 times a second, pauses when the
 * page is hidden, and draws a still picture for people who asked their system for less motion. */
import { palette, rgb, type SKY_IDS } from "../theme";
import { calm } from "./glide";

export const SKIES = [
  { id: "none", label: "None", description: "The plain chart colour." },
  { id: "night", label: "Night sky", description: "Faint stars that twinkle slowly." },
  { id: "aurora", label: "Aurora", description: "Soft light drifting along the top." },
  { id: "constellations", label: "Constellations", description: "Points drifting slowly, joined when close." },
  { id: "deep", label: "Deep field", description: "Stars passing slowly in depth." },
] as const satisfies readonly { id: (typeof SKY_IDS)[number]; label: string; description: string }[];
export type SkyId = (typeof SKIES)[number]["id"];

/** A small fixed random source, so a chart keeps its stars when it is redrawn. */
function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1_000_000) / 1_000_000; };
}

interface Star { x: number; y: number; z: number; r: number; phase: number; speed: number; dx: number; dy: number }

/** One background on one canvas. `draw(t)` paints the moment `t` (seconds). */
export class Sky {
  private stars: Star[] = [];
  private w = 0; private h = 0; private ratio = 1;
  constructor(private readonly canvas: HTMLCanvasElement, public kind: SkyId, private readonly seed = 7) {}

  private layout(): boolean {
    const box = this.canvas.getBoundingClientRect(), ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(box.width), h = Math.round(box.height);
    if (!w || !h) return false;
    if (w !== this.w || h !== this.h || ratio !== this.ratio) {
      this.w = w; this.h = h; this.ratio = ratio;
      this.canvas.width = Math.round(w * ratio); this.canvas.height = Math.round(h * ratio);
      this.stars = [];
    }
    if (!this.stars.length) this.makeStars();
    return true;
  }

  private makeStars(): void {
    const rnd = seeded(this.seed * 7919 + this.kind.length), area = this.w * this.h;
    const n = this.kind === "constellations" ? Math.round(Math.min(70, Math.max(10, area / 16000)))
      : this.kind === "deep" ? Math.round(Math.min(260, Math.max(60, area / 3500))) : Math.round(Math.min(320, Math.max(40, area / 2600)));
    this.stars = Array.from({ length: n }, () => ({
      x: rnd() * this.w, y: rnd() * this.h, z: rnd(), r: 0.35 + rnd() * rnd() * 1.1,
      phase: rnd() * Math.PI * 2, speed: 0.25 + rnd() * 0.9, dx: (rnd() - 0.5) * 6, dy: (rnd() - 0.5) * 4,
    }));
  }

  draw(t: number): void {
    if (!this.layout()) return;
    const ctx = this.canvas.getContext("2d")!, { w, h } = this, ink = rgb(palette.text), glow = rgb(palette.accent);
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    // The chart's own colour, a little deeper towards the top, like the sky above a horizon.
    const ground = ctx.createLinearGradient(0, 0, 0, h);
    ground.addColorStop(0, palette.bg); ground.addColorStop(1, palette.surface);
    ctx.fillStyle = ground; ctx.fillRect(0, 0, w, h);
    if (this.kind === "night") this.night(ctx, t, ink);
    else if (this.kind === "aurora") this.aurora(ctx, t, ink, glow);
    else if (this.kind === "constellations") this.constellations(ctx, t, ink, glow);
    else if (this.kind === "deep") this.deep(ctx, t, ink);
  }

  private dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string, a: number): void {
    ctx.fillStyle = `rgba(${ink}, ${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  private night(ctx: CanvasRenderingContext2D, t: number, ink: string): void {
    for (const s of this.stars) this.dot(ctx, s.x, s.y, s.r, ink, (0.18 + 0.42 * s.z) * (0.65 + 0.35 * Math.sin(t * s.speed + s.phase)));
    // Now and then a faint shooting star, at most one every 20 seconds.
    const period = 20, k = Math.floor(t / period), age = t - k * period;
    if (age < 0.9) {
      const rnd = seeded(this.seed + k), x0 = rnd() * this.w, y0 = rnd() * this.h * 0.4, len = 90 + rnd() * 80, p = age / 0.9;
      const x = x0 + len * p, y = y0 + len * 0.35 * p, a = 0.22 * Math.sin(Math.PI * p);
      const tail = ctx.createLinearGradient(x - 40, y - 14, x, y);
      tail.addColorStop(0, `rgba(${ink}, 0)`); tail.addColorStop(1, `rgba(${ink}, ${a.toFixed(3)})`);
      ctx.strokeStyle = tail; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 40, y - 14); ctx.lineTo(x, y); ctx.stroke();
    }
  }

  private aurora(ctx: CanvasRenderingContext2D, t: number, ink: string, glow: string): void {
    for (const s of this.stars) if (s.z > 0.55) this.dot(ctx, s.x, s.y, s.r * 0.8, ink, 0.12 + 0.12 * Math.sin(t * s.speed * 0.6 + s.phase));
    // Curtains of light: each a few thin folds whose lit lower edge waves slowly and fades upwards, the way an aurora hangs.
    const { w, h } = this, second = rgb(palette.orange);
    ctx.globalCompositeOperation = "lighter";
    for (let band = 0; band < 2; band++) {
      const colour = band ? second : glow, base = h * (0.3 + band * 0.12), amp = h * 0.06;
      for (let fold = 0; fold < 4; fold++) {
        const phase = band * 2.1 + fold * 0.45, speed = 0.06 + fold * 0.012;
        const edge = (x: number) => base + amp * Math.sin(x / (w * 0.3) + t * speed + phase) + amp * 0.45 * Math.sin(x / (w * 0.11) - t * speed * 1.7 + phase * 2);
        const top = base - h * (0.2 + fold * 0.03);
        ctx.beginPath(); ctx.moveTo(0, top);
        for (let x = 0; x <= w + 16; x += 16) ctx.lineTo(x, edge(x));
        ctx.lineTo(w + 16, top); ctx.closePath();
        const fade = ctx.createLinearGradient(0, top, 0, base + amp);
        // Brighter in the middle of the screen than at its sides, and breathing slowly.
        const a = (0.022 + 0.01 * Math.sin(t * 0.17 + phase)) * (band ? 0.7 : 1);
        fade.addColorStop(0, `rgba(${colour}, 0)`); fade.addColorStop(0.8, `rgba(${colour}, ${(a * 0.6).toFixed(4)})`); fade.addColorStop(1, `rgba(${colour}, ${a.toFixed(4)})`);
        ctx.fillStyle = fade; ctx.fill();
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }

  private constellations(ctx: CanvasRenderingContext2D, t: number, ink: string, glow: string): void {
    const { w, h } = this, near = Math.min(150, Math.max(40, Math.sqrt(w * h) / 7));
    // Each point drifts a few pixels a second and wraps round the edges.
    const at = this.stars.map((s) => ({ x: (((s.x + s.dx * t) % w) + w) % w, y: (((s.y + s.dy * t) % h) + h) % h, s }));
    ctx.lineWidth = 1;
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
      const a = at[i]!, b = at[j]!, d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d >= near) continue;
      ctx.strokeStyle = `rgba(${glow}, ${(0.16 * (1 - d / near)).toFixed(3)})`;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (const p of at) this.dot(ctx, p.x, p.y, 0.8 + p.s.r * 0.6, ink, 0.3 + 0.2 * p.s.z);
  }

  private deep(ctx: CanvasRenderingContext2D, t: number, ink: string): void {
    // Stars on a slow journey towards the viewer: nearer means further from the centre, larger and brighter.
    const { w, h } = this, cx = w / 2, cy = h / 2, f = Math.max(w, h) * 0.5;
    for (const s of this.stars) {
      const z = 1 - ((s.z + t * 0.012 * s.speed) % 1), depth = 0.08 + z * 0.92;
      const x = cx + ((s.x - cx) / w) * f * 2 / depth * 0.5, y = cy + ((s.y - cy) / h) * f * 2 / depth * 0.5;
      if (x < -4 || y < -4 || x > w + 4 || y > h + 4) continue;
      const near = 1 - depth, a = Math.min(1, near * 1.4) * 0.6 * Math.min(1, (1 - z) * 12);
      this.dot(ctx, x, y, 0.3 + near * 1.3, ink, a);
    }
  }
}

/** The shared loop: every visible background, at most 30 frames a second. */
const skies = new Set<Sky>();
let frame = 0, last = 0;
const start = performance.now();
function tick(now: number): void {
  frame = 0;
  if (!skies.size) return;
  if (!document.hidden && now - last >= 33) {
    last = now;
    const t = (now - start) / 1000;
    for (const s of skies) s.draw(t);
  }
  frame = requestAnimationFrame(tick);
}

/** Starts drawing a background; returns how to stop. Still pictures for people who prefer less motion. */
export function showSky(sky: Sky): () => void {
  if (calm()) { sky.draw(0); return () => {}; }
  skies.add(sky);
  sky.draw((performance.now() - start) / 1000);
  if (!frame) frame = requestAnimationFrame(tick);
  return () => { skies.delete(sky); if (!skies.size && frame) { cancelAnimationFrame(frame); frame = 0; } };
}
