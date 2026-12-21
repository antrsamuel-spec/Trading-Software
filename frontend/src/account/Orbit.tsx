/** The earth in black and white, turning slowly behind the way in and the start page (D-140). The News globe's drawing in
 * grey, without clicks; greys follow the theme's brightness. Still for people who ask for less motion; paused while the
 * page is hidden; nothing at all where WebGL 2 is missing. */
import { useEffect, useRef } from "react";

import { calm } from "../chart/glide";
import type { Country } from "../news/globe";
import { Globe } from "../news/globe";
import { useThemeVersion } from "../theme";

let world: Promise<Country[]> | null = null;
const loadWorld = () => (world ??= import("../news/world.json").then((m) => (m.default as { countries: Country[] }).countries));

const SPIN = 3; // degrees per second

export function Orbit() {
  const ref = useRef<HTMLCanvasElement>(null);
  const themeVersion = useThemeVersion();
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let globe: Globe | null = null, frame = 0, last = 0, gone = false;
    const still = calm();
    const draw = (now: number) => {
      frame = 0;
      if (!globe) return;
      if (!document.hidden && now - last >= 33) {
        if (last && !still) globe.view.lon = ((globe.view.lon + SPIN * Math.min(0.1, (now - last) / 1000) + 540) % 360) - 180;
        last = now;
        const box = canvas.getBoundingClientRect();
        globe.draw(box.width, box.height, Math.min(2, window.devicePixelRatio || 1));
        canvas.dataset.drawn = String(Math.round(globe.view.lon)); // for the check script: drawn, and where it has turned to
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    void loadWorld().then((countries) => {
      if (gone) return;
      try { globe = new Globe(canvas, countries, true); } catch { return; } // no WebGL 2: the page simply has no earth behind it
      globe.view = { lon: 15, lat: 22, zoom: 0.95 };
      frame = requestAnimationFrame(draw);
    }, () => {});
    const resized = new ResizeObserver(() => { if (still && globe && !frame) frame = requestAnimationFrame(draw); });
    resized.observe(canvas);
    return () => { gone = true; cancelAnimationFrame(frame); resized.disconnect(); globe?.dispose(); };
  }, [themeVersion]);
  return <canvas ref={ref} className="orbit" aria-hidden="true" />;
}
