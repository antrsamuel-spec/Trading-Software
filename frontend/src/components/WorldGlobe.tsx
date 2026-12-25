/** The globe above the headlines (D-140) and on the world page (D-144): turn it, zoom it, click a country. Countries with
 * headlines glow. It can wear a satellite picture, show day and night, and carry signs and sea lanes. */
import { useEffect, useMemo, useRef, useState } from "react";

import { countryName } from "../news/countries";
import { centreOf, type Country, Globe, MAX_ZOOM, MIN_ZOOM, projector } from "../news/globe";
import { calm } from "../chart/glide";
import { nextTry } from "../nextTry";
import { useThemeVersion } from "../theme";
import { drawScenery, markAt, type Lane, type Mark, type Project } from "../world/draw";
import { sunAt, type Place } from "../world/earth";
import { dayOfLook, globePicture, lookOf, type LookId } from "../world/pictures";

export interface WorldProps {
  /** "news" for the News page; anything else where several can be open. */
  id: string;
  /** Headlines per country (Natural Earth name). */
  counts: ReadonlyMap<string, number>;
  chosen: string | null;
  onChoose: (natural: string | null) => void;
  /** Hands the list of country names up once the map has loaded. */
  onCountries?: (naturals: string[]) => void;
  look?: LookId; sun?: boolean;
  marks?: readonly Mark[]; lanes?: readonly Lane[];
  /** The chosen sign, and what happens when another one is clicked. */
  mark?: string | null; onMark?: (m: Mark | null) => void;
}
/** `target`: turns there whenever another one is handed in. */
interface Props extends WorldProps { target?: (Place & { zoom: number }) | null }
const NONE: readonly never[] = [];

let world: Promise<Country[]> | null = null;
/** The map loads only when a page with it is first opened. */
export const loadWorld = () => (world ??= import("../news/world.json").then((m) => (m.default as { countries: Country[] }).countries));

const SPIN = 4; // degrees per second when nobody touches it
const IDLE_MS = 5000;

export function WorldGlobe({ id, counts, chosen, onChoose, onCountries, look = "map", sun = false, marks = NONE, lanes = NONE, mark = null, onMark, target: place = null }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const globe = useRef<Globe | null>(null);
  const [countries, setCountries] = useState<Country[]>([]);
  const [failed, setFailed] = useState("");
  const [trouble, setTrouble] = useState("");
  const [tip, setTip] = useState<{ x: number; y: number; id: number; mark?: Mark } | null>(null);
  const themeVersion = useThemeVersion();
  const wake = useRef<() => void>(() => {});
  const touched = useRef(0);
  const target = useRef<(Place & { zoom?: number }) | null>(null);
  const indexOf = useMemo(() => new Map(countries.map((c, i) => [c.name, i + 1])), [countries]);
  const onChooseRef = useRef(onChoose);
  onChooseRef.current = onChoose;
  const countriesRef = useRef(countries);
  countriesRef.current = countries;
  const scene = useRef({ marks, lanes, hover: null as string | null, chosen: mark, onMark });
  scene.current = { ...scene.current, marks, lanes, chosen: mark, onMark };

  useEffect(() => {
    let gone = false;
    loadWorld().then((list) => { if (!gone) { setCountries(list); onCountries?.(list.map((c) => c.name)); } }, () => setFailed("The map could not be loaded."));
    return () => { gone = true; };
  }, [onCountries]);

  // The drawing loop runs while something moves, then sleeps until the next touch.
  useEffect(() => {
    const el = canvas.current, area = box.current;
    if (!el || !area || !countries.length) return;
    let g: Globe;
    try { g = new Globe(el, countries); } catch (e) { setFailed(e instanceof Error && /WebGL/.test(e.message) ? "This browser cannot draw the globe (WebGL 2 is off). Choose a country from the list instead." : "The globe could not be drawn."); return; }
    globe.current = g;
    let frame = 0, last = performance.now(), spin = { lon: 0, lat: 0 }, visible = true;
    const still = calm(), flat = over.current?.getContext("2d") ?? null;
    /** Turns a place into a point of the drawing area. */
    const projection = (w: number, h: number): Project => { const at = projector(g.view), r = g.radius(w, h); return (lon, lat) => { const p = at(lon, lat); return { x: w / 2 + p.x * r, y: h / 2 - p.y * r, front: p.front }; }; };
    const loop = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let moving = false;
      const to = target.current;
      if (to) {
        // Turn towards a chosen country, the short way round.
        const dLon = ((to.lon - g.view.lon + 540) % 360) - 180, dLat = to.lat - g.view.lat, k = still ? 1 : Math.min(1, dt * 5);
        g.view.lon += dLon * k; g.view.lat += dLat * k;
        const dZoom = to.zoom ? to.zoom - g.view.zoom : 0;
        g.view.zoom += dZoom * k;
        if (Math.abs(dLon) < 0.05 && Math.abs(dLat) < 0.05 && Math.abs(dZoom) < 0.005) target.current = null; else moving = true;
      } else if (Math.abs(spin.lon) + Math.abs(spin.lat) > 0.5) {
        g.view.lon += spin.lon * dt; g.view.lat = Math.max(-80, Math.min(80, g.view.lat + spin.lat * dt));
        spin = { lon: spin.lon * Math.pow(0.04, dt), lat: spin.lat * Math.pow(0.04, dt) };
        moving = true;
      } else if (!still && !scene.current.chosen && now - touched.current > IDLE_MS) {
        g.view.lon += SPIN * dt;
        moving = true;
      }
      g.view.lon = ((g.view.lon + 540) % 360) - 180;
      if (g.fade(dt, still)) moving = true;
      const r = area.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
      g.draw(r.width, r.height, ratio);
      if (flat) {
        const c = flat.canvas, w = Math.round(r.width * ratio), h = Math.round(r.height * ratio);
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        flat.setTransform(ratio, 0, 0, ratio, 0, 0); flat.clearRect(0, 0, r.width, r.height);
        if (scene.current.marks.length || scene.current.lanes.length) drawScenery(flat, projection(r.width, r.height), scene.current, r.width, r.height);
      }
      if (moving && visible && !document.hidden) frame = requestAnimationFrame(loop);
    };
    wake.current = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); } };
    const seen = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible) wake.current(); });
    seen.observe(area);
    const resized = new ResizeObserver(() => wake.current());
    resized.observe(area);
    const shown = () => { if (!document.hidden) wake.current(); };
    document.addEventListener("visibilitychange", shown);

    // Dragging turns the globe; a click without dragging chooses the country under the pointer.
    let drag: { x: number; y: number; moved: number; t: number } | null = null;
    const local = (e: PointerEvent | WheelEvent) => { const b = area.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height }; };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
      spin = { lon: 0, lat: 0 }; target.current = null; touched.current = performance.now();
    };
    const move = (e: PointerEvent) => {
      const p = local(e);
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y, r = g.radius(p.w, p.h), now = performance.now();
        const lon = (-dx / r) * 57.3, lat = (dy / r) * 57.3, dt = Math.max(1, now - drag.t) / 1000;
        g.view.lon += lon; g.view.lat = Math.max(-80, Math.min(80, g.view.lat + lat));
        spin = { lon: lon / dt, lat: lat / dt };
        drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy), t: now };
        touched.current = now;
        setTip(null);
        wake.current();
        return;
      }
      const over = scene.current.marks.length ? markAt(projection(p.w, p.h), scene.current.marks, p.x, p.y) : null, id = over ? 0 : g.pick(p.x, p.y, p.w, p.h);
      if (id !== g.hover || (over?.id ?? null) !== scene.current.hover) { g.hover = id; scene.current.hover = over?.id ?? null; wake.current(); }
      setTip(over ? { x: p.x, y: p.y, id: 0, mark: over } : id ? { x: p.x, y: p.y, id } : null);
    };
    const up = (e: PointerEvent) => {
      if (!drag) return;
      const p = local(e), clicked = drag.moved < 5;
      if (performance.now() - drag.t > 80) spin = { lon: 0, lat: 0 }; // let go after resting: no throw
      drag = null;
      if (clicked) {
        const sign = scene.current.marks.length ? markAt(projection(p.w, p.h), scene.current.marks, p.x, p.y) : null, id = sign ? 0 : g.pick(p.x, p.y, p.w, p.h);
        scene.current.onMark?.(sign);
        if (!sign) onChooseRef.current(id ? countriesRef.current[id - 1]!.name : null);
      }
      wake.current();
    };
    const leave = () => { if (!drag && (g.hover || scene.current.hover)) { g.hover = 0; scene.current.hover = null; wake.current(); } setTip(null); };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      g.view.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, g.view.zoom * Math.exp(-e.deltaY * 0.0015)));
      touched.current = performance.now();
      wake.current();
    };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up);
    el.addEventListener("pointerleave", leave); el.addEventListener("wheel", wheel, { passive: false });
    wake.current();
    return () => {
      cancelAnimationFrame(frame); seen.disconnect(); resized.disconnect(); document.removeEventListener("visibilitychange", shown);
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up);
      el.removeEventListener("pointerleave", leave); el.removeEventListener("wheel", wheel);
      g.dispose(); globe.current = null; wake.current = () => {};
    };
  }, [countries]);


  // Headlines, the chosen country and the colours reach the drawing without rebuilding it.
  useEffect(() => {
    const g = globe.current;
    if (!g) return;
    g.setNews(new Map([...counts].flatMap(([name, n]) => { const id = indexOf.get(name); return id ? [[id, n] as [number, number]] : []; })));
    wake.current();
  }, [counts, indexOf]);
  useEffect(() => {
    const g = globe.current, id = chosen ? indexOf.get(chosen) ?? 0 : 0;
    if (!g) return;
    g.chosen = id;
    if (id) { target.current = centreOf(countries[id - 1]!); touched.current = performance.now(); }
    wake.current();
  }, [chosen, indexOf, countries]);
  useEffect(() => { globe.current?.paintMap(); wake.current(); }, [themeVersion]);
  useEffect(() => { wake.current(); }, [marks, lanes, mark]);
  useEffect(() => { if (place) { target.current = { ...place }; touched.current = performance.now(); wake.current(); } }, [place]);

  // The satellite picture: a small one first, a fine one when the globe is large on the screen. A page that stays open gets the next day's.
  const day = dayOfLook(look, Date.now());
  useEffect(() => {
    const g = globe.current, l = lookOf(look), area = box.current;
    if (!g || !area) return;
    setTrouble("");
    if (!l.layer) { g.setPhoto(null); wake.current(); return; }
    let gone = false, timer = 0, misses = 0;
    const show = (width: number) => globePicture(l, width).then((p) => { if (gone || globe.current !== g) return false; g.setPhoto(p, l.id === "today"); wake.current(); return true; });
    const refine = () => { const r = area.getBoundingClientRect(); if (g.radius(r.width, r.height) * (window.devicePixelRatio || 1) > 480) show(4096).catch(() => { /* the small one stays */ }); else timer = window.setTimeout(refine, 1500); };
    const load = (): void => void show(2048).then((ok) => { if (ok) { setTrouble(""); refine(); } }, (e: unknown) => {
      if (gone) return;
      setTrouble(e instanceof Error ? e.message : "The picture could not be loaded.");
      const wait = nextTry(++misses);
      if (wait !== null) timer = window.setTimeout(load, wait);
    });
    load();
    return () => { gone = true; window.clearTimeout(timer); };
  }, [look, day, countries]);
  // Day and night: the sun moves a quarter of a degree a minute.
  useEffect(() => {
    const g = globe.current;
    if (!g) return;
    const on = sun && look !== "night";
    const set = () => { g.sun = on ? sunAt(Date.now()) : null; wake.current(); };
    set();
    if (!on) return;
    let gone = false;
    globePicture(lookOf("night"), 2048).then((p) => { if (!gone && globe.current === g) { g.setLights(p); wake.current(); } }, () => { /* the dark side stays without lights */ });
    const t = window.setInterval(set, 60_000);
    return () => { gone = true; window.clearInterval(t); };
  }, [sun, look, countries]);

  const zoom = (f: number) => { const g = globe.current; if (!g) return; g.view.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, g.view.zoom * f)); touched.current = performance.now(); wake.current(); };
  const reset = () => { const g = globe.current; if (!g) return; target.current = { lon: 10, lat: 25, zoom: 1 }; touched.current = performance.now(); wake.current(); };
  const tipName = tip ? countries[tip.id - 1]?.name ?? "" : "";
  const tipCount = counts.get(tipName) ?? 0, own = id === "news";

  return (
    <div className={own ? "globe" : "globe big"} id={own ? "news-globe" : `${id}-globe`} ref={box} data-look={look} data-state={failed ? "failed" : countries.length ? "ready" : "loading"}>
      {!failed && <canvas ref={canvas} id={own ? "globe-canvas" : undefined} aria-label={own ? "Globe of the world: click a country to see its news" : "Globe of the world: click a sign or a country"} role="img" />}
      {!failed && <canvas ref={over} className="globe-over" aria-hidden="true" />}
      {failed && <p className="globe-failed muted">{failed}</p>}
      {!countries.length && !failed && <p className="globe-failed muted">Loading the map…</p>}
      {tip && (
        <div className="globe-tip" style={{ left: tip.x, top: tip.y }}>
          {tip.mark ? <><b>{tip.mark.name}</b> <span>{tip.mark.text}</span></> : <><b>{countryName(tipName)}</b> <span>{tipCount ? `${tipCount} headline${tipCount > 1 ? "s" : ""}` : "no headlines now"}</span></>}
        </div>
      )}
      <div className="globe-hint muted">{trouble || `Drag to turn · scroll to zoom · click ${own ? "a country" : "a sign or a country"}`}</div>
      <div className="globe-tools">
        <button type="button" className="btn ghost" id={own ? "globe-zoom-in" : undefined} data-do="in" aria-label="Zoom in" onClick={() => zoom(1.35)}>+</button>
        <button type="button" className="btn ghost" id={own ? "globe-zoom-out" : undefined} data-do="out" aria-label="Zoom out" onClick={() => zoom(1 / 1.35)}>−</button>
        <button type="button" className="btn ghost" id={own ? "globe-reset" : undefined} data-do="reset" aria-label="Reset the view" onClick={reset}>⟲</button>
      </div>
    </div>
  );
}
