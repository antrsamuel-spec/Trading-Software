/** The same world laid flat (D-144): drag to move, scroll to zoom, down to 60 metres to a pixel. Carries the same pictures,
 * signs and lanes as the globe. Satellite pictures are asked for only for the part on the screen, once the map rests. */
import { useEffect, useRef, useState } from "react";

import { countryName } from "../news/countries";
import type { Country } from "../news/globe";
import { nextTry } from "../nextTry";
import { mix, palette, rgba, useThemeVersion } from "../theme";
import { drawScenery, markAt, type Project } from "../world/draw";
import { flatPlace, flatPoint, keepInside, mapX, mapY, metresPerPixel, placeOf, sunAt, sunHeight, viewOf, windowOf, zoomAt, type FlatView } from "../world/earth";
import { dayOfLook, lookOf, mapPicture } from "../world/pictures";
import { loadWorld, type WorldProps } from "./WorldGlobe";

type Box = readonly [number, number, number, number];
interface Props extends WorldProps {
  /** West, south, east, north: shown whenever another one is handed in. */
  box: Box;
  /** Tells which part is on the screen, after it has come to rest. */
  onView?: (v: { west: number; south: number; east: number; north: number }) => void;
}
interface Held { x0: number; y0: number; x1: number; y1: number; bmp: ImageBitmap }
/** Shapes are kept in thousandths of the world's width, so moving and zooming never builds them again. */
const UNIT = 1000;
interface Shape { name: string; path: Path2D }

function shapesOf(countries: readonly Country[]): { all: Path2D; each: Shape[] } {
  const all = new Path2D(), each = countries.map((c) => {
    const path = new Path2D();
    for (const r of c.rings) {
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < r.length; i += 2) { low = Math.min(low, r[i]!); high = Math.max(high, r[i]!); }
      // Shapes that cross the date line come back in on the other side.
      for (const shift of [-36000, 0, 36000]) {
        if (high + shift < -18000 || low + shift > 18000) continue;
        for (let i = 0; i < r.length; i += 2) { const x = mapX((r[i]! + shift) / 100) * UNIT, y = mapY(r[i + 1]! / 100) * UNIT; if (i) path.lineTo(x, y); else path.moveTo(x, y); }
        path.closePath();
      }
    }
    all.addPath(path);
    return { name: c.name, path };
  });
  return { all, each };
}
/** The dark half of the earth as a small soft picture of the whole map. */
function nightOf(now: number): HTMLCanvasElement {
  const n = 192, c = document.createElement("canvas"), sun = sunAt(now); c.width = n; c.height = n;
  const ctx = c.getContext("2d")!, img = ctx.createImageData(n, n), [r, g, b] = rgba(palette.bg, 1).match(/\d+/g)!.map(Number) as [number, number, number];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const t = Math.max(0, Math.min(1, (0.08 - sunHeight(placeOf((x + 0.5) / n, (y + 0.5) / n), sun)) / 0.28)), i = (y * n + x) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = Math.round(165 * t * t * (3 - 2 * t));
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function WorldMap({ id, counts, chosen, onChoose, look = "map", sun = false, marks = [], lanes = [], mark = null, onMark, box, onView }: Props) {
  const area = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [shapes, setShapes] = useState<{ all: Path2D; each: Shape[] } | null>(null), [failed, setFailed] = useState(""), [trouble, setTrouble] = useState(""), [scale, setScale] = useState({ px: 0, text: "" });
  const [tip, setTip] = useState<{ x: number; y: number; name: string; text: string } | null>(null);
  const themeVersion = useThemeVersion(), view = useRef<FlatView | null>(null), held = useRef<Held[]>([]), night = useRef<HTMLCanvasElement | null>(null), hover = useRef<{ mark: string | null; country: string | null }>({ mark: null, country: null });
  const now = useRef({ counts, chosen, onChoose, look, marks, lanes, mark, onMark, box, onView });
  now.current = { counts, chosen, onChoose, look, marks, lanes, mark, onMark, box, onView };
  const wake = useRef<(moved?: boolean) => void>(() => {});

  useEffect(() => { let gone = false; loadWorld().then((l) => { if (!gone) setShapes(shapesOf(l)); }, () => setFailed("The map could not be loaded.")); return () => { gone = true; }; }, []);

  useEffect(() => {
    const el = canvas.current, host = area.current, ctx = el?.getContext("2d");
    if (!el || !host || !ctx || !shapes) return;
    let frame = 0, rest = 0, asked = 0, misses = 0, over = false;
    const size = () => { const r = host.getBoundingClientRect(); return { w: r.width, h: r.height }; };
    const start = size();
    if (start.w > 0 && !view.current) view.current = viewOf(now.current.box, start.w, start.h);
    const project = (w: number, h: number): Project => (lon, lat) => ({ ...flatPoint({ lon, lat }, view.current!, w, h), front: true });

    const draw = () => {
      frame = 0;
      const { w, h } = size(), ratio = window.devicePixelRatio || 1;
      if (w < 2 || h < 2) return;
      const v = (view.current = keepInside(view.current ?? viewOf(now.current.box, w, h), w, h)), s = now.current;
      if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) { el.width = Math.round(w * ratio); el.height = Math.round(h * ratio); }
      const left = w / 2 - mapX(v.lon) * v.world, top = h / 2 - mapY(v.lat) * v.world, pictures = held.current.length > 0;
      const plain = () => ctx.setTransform(ratio, 0, 0, ratio, 0, 0), onMap = () => ctx.setTransform((ratio * v.world) / UNIT, 0, 0, (ratio * v.world) / UNIT, ratio * left, ratio * top);
      plain();
      ctx.fillStyle = mix(palette.bg, palette.accent, 0.05); ctx.fillRect(0, 0, w, h);
      const land = mix(palette.surface, palette.text, 0.18), line = UNIT / v.world;
      onMap(); ctx.fillStyle = land; ctx.fill(shapes.all, "evenodd");
      plain(); ctx.imageSmoothingQuality = "high";
      for (const p of held.current) ctx.drawImage(p.bmp, left + p.x0 * v.world, top + p.y0 * v.world, (p.x1 - p.x0) * v.world, (p.y1 - p.y0) * v.world);
      onMap();
      const most = Math.log1p(Math.max(1, ...s.counts.values()));
      for (const c of shapes.each) {
        const n = s.counts.get(c.name) ?? 0, a = c.name === s.chosen ? (pictures ? 0.3 : 0.45) : n ? (pictures ? 0.1 : 0.14) + 0.24 * (Math.log1p(n) / most) : 0;
        if (a) { ctx.fillStyle = rgba(palette.accent, a); ctx.fill(c.path, "evenodd"); }
        if (c.name === hover.current.country) { ctx.fillStyle = rgba(palette.text, 0.12); ctx.fill(c.path, "evenodd"); }
      }
      ctx.strokeStyle = pictures ? rgba(palette.text, 0.3) : mix(land, palette.text, 0.38); ctx.lineWidth = line * (pictures ? 0.8 : 1); ctx.lineJoin = "round"; ctx.stroke(shapes.all);
      plain();
      if (night.current && s.look !== "night") ctx.drawImage(night.current, left, top, v.world, v.world);
      drawScenery(ctx, project(w, h), { marks: s.marks, lanes: s.lanes, hover: hover.current.mark, chosen: s.mark }, w, h);
    };

    /** After the last movement: the scale, the part shown, and a sharp picture for it. */
    const settle = () => {
      const { w, h } = size(), v = view.current, s = now.current;
      if (!v || w < 2) return;
      const most = metresPerPixel(v) * 110, ten = 10 ** Math.floor(Math.log10(most)), nice = [5, 2, 1].map((k) => k * ten).find((k) => k <= most)!;
      setScale({ px: nice / metresPerPixel(v), text: nice >= 1000 ? `${nice / 1000} km` : `${nice} m` });
      const nw = flatPlace(0, 0, v, w, h), se = flatPlace(w, h, v, w, h);
      s.onView?.({ west: nw.lon, north: nw.lat, east: se.lon, south: se.lat });
      const look = lookOf(s.look);
      if (!look.layer) return;
      const part = windowOf(v, w, h), metres = (part.x1 - part.x0) * 40_075_016.686, finest = look.id === "today" ? 250 : 500;
      const width = Math.round(Math.min(2048, (part.x1 - part.x0) * v.world * Math.min(1.5, window.devicePixelRatio || 1), Math.max(256, metres / finest))), height = Math.max(16, Math.round((width * (part.y1 - part.y0)) / (part.x1 - part.x0)));
      const inside = windowOf(v, w, h, 0), good = (p: Held) => p.x0 <= inside.x0 && p.x1 >= inside.x1 && p.y0 <= inside.y0 && p.y1 >= inside.y1 && p.bmp.width / (p.x1 - p.x0) >= (width / (part.x1 - part.x0)) * 0.8;
      if (held.current.some(good)) return;
      const me = ++asked;
      mapPicture(look, part, width, height).then((bmp) => {
        if (me !== asked) { bmp.close(); return; }
        // The widest picture stays underneath as a first view of other places.
        const all = held.current, widest = all.reduce<Held | null>((a, p) => (!a || p.x1 - p.x0 > a.x1 - a.x0 ? p : a), null);
        for (const p of all) if (p !== widest) p.bmp.close();
        held.current = [...(widest ? [widest] : []), { ...part, bmp }];
        misses = 0; setTrouble(""); wake.current(false);
      }, (e: unknown) => {
        if (me !== asked) return;
        setTrouble(e instanceof Error ? e.message : "The picture could not be loaded.");
        const wait = nextTry(++misses);
        if (wait !== null) { window.clearTimeout(rest); rest = window.setTimeout(settle, wait); }
      });
    };
    wake.current = (moved = true) => {
      if (!frame) frame = requestAnimationFrame(draw);
      if (moved) { window.clearTimeout(rest); rest = window.setTimeout(settle, 350); }
    };
    const resized = new ResizeObserver(() => wake.current()); resized.observe(host);

    let drag: { x: number; y: number; moved: number } | null = null;
    const local = (e: PointerEvent | WheelEvent) => { const b = host.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height }; };
    const countryAt = (x: number, y: number, w: number, h: number): string | null => {
      const p = flatPlace(x, y, view.current!, w, h), ux = mapX(p.lon) * UNIT, uy = mapY(p.lat) * UNIT;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      return shapes.each.find((c) => ctx.isPointInPath(c.path, ux, uy, "evenodd"))?.name ?? null;
    };
    const down = (e: PointerEvent) => { if (e.button === 0) { el.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, moved: 0 }; } };
    const move = (e: PointerEvent) => {
      const p = local(e), v = view.current;
      if (!v) return;
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        view.current = keepInside({ ...placeOf(mapX(v.lon) - dx / v.world, mapY(v.lat) - dy / v.world), world: v.world }, p.w, p.h);
        drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
        setTip(null); wake.current();
        return;
      }
      over = true;
      const m = markAt(project(p.w, p.h), now.current.marks, p.x, p.y), c = m ? null : countryAt(p.x, p.y, p.w, p.h), n = c ? now.current.counts.get(c) ?? 0 : 0;
      if (m?.id !== hover.current.mark || c !== hover.current.country) { hover.current = { mark: m?.id ?? null, country: c }; wake.current(false); }
      setTip(m ? { x: p.x, y: p.y, name: m.name, text: m.text } : c ? { x: p.x, y: p.y, name: countryName(c), text: n ? `${n} headline${n > 1 ? "s" : ""}` : "" } : null);
    };
    const up = (e: PointerEvent) => {
      if (!drag) return;
      const p = local(e), clicked = drag.moved < 5;
      drag = null;
      if (!clicked) return;
      const m = markAt(project(p.w, p.h), now.current.marks, p.x, p.y);
      now.current.onMark?.(m);
      if (!m) now.current.onChoose(countryAt(p.x, p.y, p.w, p.h));
    };
    const leave = () => { if (over && !drag) { over = false; hover.current = { mark: null, country: null }; setTip(null); wake.current(false); } };
    const wheel = (e: WheelEvent) => { e.preventDefault(); const p = local(e); if (view.current) { view.current = zoomAt(view.current, Math.exp(-e.deltaY * 0.002), p.x, p.y, p.w, p.h); setTip(null); wake.current(); } };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointerleave", leave); el.addEventListener("wheel", wheel, { passive: false });
    wake.current();
    return () => {
      asked = Infinity; cancelAnimationFrame(frame); window.clearTimeout(rest); resized.disconnect(); wake.current = () => {};
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointerleave", leave); el.removeEventListener("wheel", wheel);
      for (const p of held.current) p.bmp.close();
      held.current = [];
    };
  }, [shapes]);

  const day = dayOfLook(look, Date.now());
  useEffect(() => { for (const p of held.current) p.bmp.close(); held.current = []; setTrouble(""); wake.current(); }, [look, day]);
  useEffect(() => { wake.current(false); }, [counts, chosen, marks, lanes, mark, themeVersion]);
  useEffect(() => {
    const set = () => { night.current = sun ? nightOf(Date.now()) : null; wake.current(false); };
    set();
    if (!sun) return;
    const t = window.setInterval(set, 60_000);
    return () => window.clearInterval(t);
  }, [sun, themeVersion]);
  useEffect(() => { const r = area.current?.getBoundingClientRect(); if (r && r.width > 0) { view.current = viewOf(box, r.width, r.height); wake.current(); } }, [box]);

  const zoom = (f: number) => { const r = area.current?.getBoundingClientRect(); if (r && view.current) { view.current = zoomAt(view.current, f, r.width / 2, r.height / 2, r.width, r.height); wake.current(); } };
  const reset = () => { const r = area.current?.getBoundingClientRect(); if (r) { view.current = viewOf(box, r.width, r.height); wake.current(); } };
  return (
    <div className="globe big flat" id={`${id}-map`} ref={area} data-look={look} data-state={failed ? "failed" : shapes ? "ready" : "loading"}>
      <canvas ref={canvas} role="img" aria-label="Map of the world: click a sign or a country" />
      {(failed || !shapes) && <p className="globe-failed muted">{failed || "Loading the map…"}</p>}
      {tip && <div className="globe-tip" style={{ left: tip.x, top: tip.y }}><b>{tip.name}</b> <span>{tip.text}</span></div>}
      <div className="globe-hint muted">{trouble || "Drag to move · scroll to zoom · click a sign or a country"}</div>
      {scale.text && <div className="map-scale" aria-hidden="true"><i style={{ width: scale.px }} />{scale.text}</div>}
      <div className="globe-tools">
        <button type="button" className="btn ghost" data-do="in" aria-label="Zoom in" onClick={() => zoom(1.6)}>+</button>
        <button type="button" className="btn ghost" data-do="out" aria-label="Zoom out" onClick={() => zoom(1 / 1.6)}>−</button>
        <button type="button" className="btn ghost" data-do="reset" aria-label="Reset the view" onClick={reset}>⟲</button>
      </div>
    </div>
  );
}
