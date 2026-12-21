/** A slowly turning sphere of dots behind the way in and the start page (D-140): depth only, no data. Theme colours; still
 * for people who ask for less motion; paused while the page is hidden. */
import { useEffect, useRef } from "react";

import { calm } from "../chart/glide";
import { palette, rgb, useThemeVersion } from "../theme";

const POINTS = 900;
/** Points spread evenly over a sphere (a Fibonacci spiral). */
const SPHERE = Array.from({ length: POINTS }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / POINTS, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(a) * r, y, Math.sin(a) * r] as const;
});

export function Orbit() {
  const ref = useRef<HTMLCanvasElement>(null);
  const themeVersion = useThemeVersion();
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!, ink = rgb(palette.text), glow = rgb(palette.accent), still = calm();
    let frame = 0, last = 0;
    const tilt = 0.42, ct = Math.cos(tilt), st = Math.sin(tilt), t0 = performance.now();
    const draw = (now: number) => {
      frame = 0;
      if (!document.hidden && now - last >= 33) {
        last = now;
        const box = canvas.getBoundingClientRect(), ratio = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.round(box.width * ratio), h = Math.round(box.height * ratio);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        ctx.clearRect(0, 0, w, h);
        const R = Math.min(w, h) * 0.42, cx = w / 2, cy = h / 2, turn = still ? 0.6 : ((now - t0) / 1000) * 0.06, c = Math.cos(turn), s = Math.sin(turn);
        // Turn about the vertical axis, then lean towards the viewer.
        for (const [x0, y0, z0] of SPHERE) {
          const x = x0 * c + z0 * s, z1 = -x0 * s + z0 * c, y = y0 * ct - z1 * st, z = y0 * st + z1 * ct;
          const near = (z + 1) / 2, a = 0.05 + near * near * 0.5;
          ctx.fillStyle = `rgba(${near > 0.85 ? glow : ink}, ${a.toFixed(3)})`;
          ctx.beginPath(); ctx.arc(cx + x * R, cy - y * R, (0.5 + near * 1.1) * ratio, 0, Math.PI * 2); ctx.fill();
        }
        // A thin ring around it, tilted like an orbit.
        ctx.strokeStyle = `rgba(${glow}, 0.1)`; ctx.lineWidth = ratio;
        ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.32, R * 0.3, -0.2, 0, Math.PI * 2); ctx.stroke();
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    const resized = new ResizeObserver(() => { last = 0; if (still) requestAnimationFrame(draw); });
    resized.observe(canvas);
    return () => { cancelAnimationFrame(frame); resized.disconnect(); };
  }, [themeVersion]);
  return <canvas ref={ref} className="orbit" aria-hidden="true" />;
}
