/** The globe above the headlines (D-140): turn it, zoom it, click a country to see its news. Countries with headlines glow. */
import { useEffect, useMemo, useRef, useState } from "react";

import { countryName } from "../news/countries";
import { centreOf, type Country, Globe, MAX_ZOOM, MIN_ZOOM } from "../news/globe";
import { calm } from "../chart/glide";
import { useThemeVersion } from "../theme";

interface Props {
  /** Headlines per country (Natural Earth name). */
  counts: ReadonlyMap<string, number>;
  chosen: string | null;
  onChoose: (natural: string | null) => void;
  /** Hands the list of country names up once the map has loaded. */
  onCountries: (naturals: string[]) => void;
}

let world: Promise<Country[]> | null = null;
/** The map loads only when the News page is first opened. */
const loadWorld = () => (world ??= import("../news/world.json").then((m) => (m.default as { countries: Country[] }).countries));

const SPIN = 4; // degrees per second when nobody touches it
const IDLE_MS = 5000;

export function NewsGlobe({ counts, chosen, onChoose, onCountries }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<Globe | null>(null);
  const [countries, setCountries] = useState<Country[]>([]);
  const [failed, setFailed] = useState("");
  const [tip, setTip] = useState<{ x: number; y: number; id: number } | null>(null);
  const themeVersion = useThemeVersion();
  const wake = useRef<() => void>(() => {});
  const touched = useRef(0);
  const target = useRef<{ lon: number; lat: number } | null>(null);
  const indexOf = useMemo(() => new Map(countries.map((c, i) => [c.name, i + 1])), [countries]);
  const onChooseRef = useRef(onChoose);
  onChooseRef.current = onChoose;
  const countriesRef = useRef(countries);
  countriesRef.current = countries;

  useEffect(() => {
    let gone = false;
    loadWorld().then((list) => { if (!gone) { setCountries(list); onCountries(list.map((c) => c.name)); } }, () => setFailed("The map could not be loaded."));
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
    const still = calm();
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
        if (Math.abs(dLon) < 0.05 && Math.abs(dLat) < 0.05) target.current = null; else moving = true;
      } else if (Math.abs(spin.lon) + Math.abs(spin.lat) > 0.5) {
        g.view.lon += spin.lon * dt; g.view.lat = Math.max(-80, Math.min(80, g.view.lat + spin.lat * dt));
        spin = { lon: spin.lon * Math.pow(0.04, dt), lat: spin.lat * Math.pow(0.04, dt) };
        moving = true;
      } else if (!still && now - touched.current > IDLE_MS) {
        g.view.lon += SPIN * dt;
        moving = true;
      }
      g.view.lon = ((g.view.lon + 540) % 360) - 180;
      const r = area.getBoundingClientRect();
      g.draw(r.width, r.height, window.devicePixelRatio || 1);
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
      const id = g.pick(p.x, p.y, p.w, p.h);
      if (id !== g.hover) { g.hover = id; wake.current(); }
      setTip(id ? { x: p.x, y: p.y, id } : null);
    };
    const up = (e: PointerEvent) => {
      if (!drag) return;
      const p = local(e), clicked = drag.moved < 5;
      if (performance.now() - drag.t > 80) spin = { lon: 0, lat: 0 }; // let go after resting: no throw
      drag = null;
      if (clicked) { const id = g.pick(p.x, p.y, p.w, p.h); onChooseRef.current(id ? countriesRef.current[id - 1]!.name : null); }
      wake.current();
    };
    const leave = () => { if (!drag && g.hover) { g.hover = 0; wake.current(); } setTip(null); };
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

  const zoom = (f: number) => { const g = globe.current; if (!g) return; g.view.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, g.view.zoom * f)); touched.current = performance.now(); wake.current(); };
  const reset = () => { const g = globe.current; if (!g) return; g.view.zoom = 1; target.current = { lon: 10, lat: 25 }; touched.current = performance.now(); wake.current(); };
  const tipName = tip ? countries[tip.id - 1]?.name ?? "" : "";
  const tipCount = counts.get(tipName) ?? 0;

  return (
    <div className="globe" id="news-globe" ref={box} data-state={failed ? "failed" : countries.length ? "ready" : "loading"}>
      {!failed && <canvas ref={canvas} id="globe-canvas" aria-label="Globe of the world: click a country to see its news" role="img" />}
      {failed && <p className="globe-failed muted">{failed}</p>}
      {!countries.length && !failed && <p className="globe-failed muted">Loading the map…</p>}
      {tip && (
        <div className="globe-tip" style={{ left: tip.x, top: tip.y }}>
          <b>{countryName(tipName)}</b> <span>{tipCount ? `${tipCount} headline${tipCount > 1 ? "s" : ""}` : "no headlines now"}</span>
        </div>
      )}
      <div className="globe-hint muted">Drag to turn · scroll to zoom · click a country</div>
      <div className="globe-tools">
        <button type="button" className="btn ghost" id="globe-zoom-in" aria-label="Zoom in" onClick={() => zoom(1.35)}>+</button>
        <button type="button" className="btn ghost" id="globe-zoom-out" aria-label="Zoom out" onClick={() => zoom(1 / 1.35)}>−</button>
        <button type="button" className="btn ghost" id="globe-reset" aria-label="Reset the view" onClick={reset}>⟲</button>
      </div>
    </div>
  );
}
