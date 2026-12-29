/**
 * The in-app guide (D-090): a floating card that walks through a lesson's chart
 * demonstrations and tool tours while the real tab is on screen, plus the spotlight ring
 * that marks the element a tour step is about.
 */
import { useEffect, useLayoutEffect, useState } from "react";

import { CapIcon } from "../components/Icons";
import { SHOW } from "../components/Pop";
import { useTerminal } from "../terminal/parts";
import { shownOn, TAB_LABELS } from "./curriculum";
import { DEMO_INFO } from "./demoInfo";
import type { DemoResult } from "./demos";
import { tourTarget, type Lesson, type Stop } from "./parse";
import { Markdown } from "./Markdown";

interface Props {
  lesson: Lesson;
  stops: { stop: Stop; step: number }[];
  index: number;
  /** What the chart found for this demonstration: notes with real numbers, or still loading. */
  result: DemoResult | "loading" | null;
  /** The tab on screen; a tour target is only looked for on its own tab. */
  activeTab: string;
  onIndex: (index: number) => void;
  onLesson: () => void;
  onClose: () => void;
}

export function GuideCard({ lesson, stops, index, result, activeTab, onIndex, onLesson, onClose }: Props) {
  const [side, setSide] = useState<"left" | "right">(() => {
    try { return localStorage.getItem("academy.guideSide") === "right" ? "right" : "left"; } catch { return "left"; }
  });
  const [minimised, setMinimised] = useState(false);
  const entry = stops[index], panels = useTerminal();
  const [missing, setMissing] = useState(false);
  useEffect(() => setMinimised(false), [index]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (!entry) return null;
  const stop = entry.stop;
  const title = stop.kind === "chart" ? DEMO_INFO[stop.demo]?.title ?? stop.demo : stop.run ?? TAB_LABELS[stop.tab] ?? stop.tab;
  const moveSide = () => {
    const next = side === "left" ? "right" : "left";
    setSide(next);
    try { localStorage.setItem("academy.guideSide", next); } catch { /* not remembered */ }
  };
  return (
    <>
      {stop.kind === "tour" && activeTab === shownOn(stop.tab) && <Spotlight target={tourTarget(stop, panels.active)} onMissing={setMissing} />}
      <aside className={`guide ${side}${minimised ? " min" : ""}`} id="guide-card" aria-label="Academy guide">
        <header className="guide-head">
          <span className="guide-icon"><CapIcon size={16} /></span>
          <div className="guide-title">
            <small>{lesson.title} · step {entry.step + 1}</small>
            <b>{title}</b>
          </div>
          <button type="button" id="guide-side" title="Move to the other side" onClick={moveSide}>⇆</button>
          <button type="button" id="guide-min" title={minimised ? "Expand" : "Minimise"} onClick={() => setMinimised(!minimised)}>{minimised ? "▴" : "▾"}</button>
          <button type="button" id="guide-close" title="Close the guide (Esc)" onClick={onClose}>×</button>
        </header>
        {!minimised && (
          <div className="guide-body">
            <Markdown text={stop.text} />
            {stop.kind === "chart" && (
              <div className="guide-notes" id="guide-notes">
                {result === "loading" || result === null ? (
                  <p className="muted small guide-loading">Loading the data for this demonstration…</p>
                ) : (
                  <>
                    <b>{result.ok ? "On this chart, right now" : "Not in this data"}</b>
                    <ul>{result.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
                  </>
                )}
              </div>
            )}
            {stop.kind === "tour" && activeTab === shownOn(stop.tab) && missing && (
              <p className="muted small" id="guide-missing">{stop.run ? <>Loading, or another page is open. Type <code>{stop.run}</code> at the top to get this one back.</> : "That part is not on screen yet: it appears once you run this tab (or after the first result)."}</p>
            )}
            {stop.kind === "tour" && stop.run && activeTab === shownOn(stop.tab) && panels.full && panels.floats.length > 1 && (
              <p className="muted small">Shown alone in panel {panels.active + 1}. The button ▣ in its title brings the others back.</p>
            )}
            {stop.kind === "tour" && activeTab !== shownOn(stop.tab) && (
              <p className="muted small">You left the {TAB_LABELS[stop.tab]}. <button type="button" className="ac-link" onClick={() => onIndex(index)}>Go back</button></p>
            )}
          </div>
        )}
        <footer className="guide-foot">
          <button type="button" id="guide-lesson" onClick={onLesson}>◂ Lesson</button>
          <span className="guide-count">{index + 1} / {stops.length}</span>
          <button type="button" id="guide-prev" disabled={index === 0} onClick={() => onIndex(index - 1)}>◂</button>
          {index + 1 < stops.length
            ? <button type="button" className="primary" id="guide-next" onClick={() => onIndex(index + 1)}>Next ▸</button>
            : <button type="button" className="primary" id="guide-done" onClick={onLesson}>Back to the lesson ▸</button>}
        </footer>
      </aside>
    </>
  );
}

/** A glowing ring around the element a tour step is about; clicks pass through to the app. */
function Spotlight({ target, onMissing }: { target: string; onMissing: (missing: boolean) => void }) {
  const [box, setBox] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    let scrolled = false;
    const measure = () => {
      const el = document.querySelector(target);
      if (!el) {
        setBox(null);
        onMissing(true);
        return;
      }
      onMissing(false);
      if (!scrolled) {
        // A setting inside a closed panel: the panel opens, and the ring follows on the next measurement.
        const pop = el.closest(".pop[hidden]");
        if (pop) { pop.dispatchEvent(new Event(SHOW)); return; }
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        scrolled = true;
      }
      const r = el.getBoundingClientRect();
      setBox((old) => (old && old.x === r.x && old.y === r.y && old.width === r.width && old.height === r.height ? old : r));
    };
    measure();
    const timer = window.setInterval(measure, 200);
    return () => window.clearInterval(timer);
  }, [target, onMissing]);
  if (!box || !box.width) return null;
  const pad = 6;
  return (
    <div className="spotlight" id="spotlight" aria-hidden="true"
      style={{ left: box.left - pad, top: box.top - pad, width: box.width + 2 * pad, height: box.height + 2 * pad }} />
  );
}
