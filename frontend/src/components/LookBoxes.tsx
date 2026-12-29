/**
 * Small boxes that change a chart (D-168): one box per thing, further boxes for its parts, all made from a Model (chart/look.ts).
 * They float over the page, can be dragged, and stay until closed, so several can be open side by side.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { removeTemplate, saveTemplate, templatesFor } from "../chart/templates";
import { beyond, lookFields, type Field, type Look, type Model } from "../chart/look";
import { NumberBox } from "./NumberBox";

export interface LookStart { section: string | null; x: number; y: number }
interface Box { id: string | null; x: number; y: number }

interface Props {
  model: Model;
  look: Look;
  /** Where the colour picker starts for a setting that follows the theme. */
  themeColor: (key: string) => string;
  title?: string;
  start: LookStart;
  name: string;
  onChange: (next: Look) => void;
  onClose: () => void;
  /** Gives every other chart this look; absent where there is only one. */
  onAll?: (look: Look) => void;
}

const WIDTH = 264;
const inside = (x: number, y: number) => ({ x: Math.max(6, Math.min(x, innerWidth - WIDTH - 6)), y: Math.max(6, Math.min(y, innerHeight - 180)) });

function Row({ f, look, model, themeColor, onChange }: { f: Field; look: Look; model: Model; themeColor: (key: string) => string; onChange: (next: Look) => void }) {
  const v = model.value(look, f.key), set = (value: string | number | boolean) => onChange(model.change(look, f.key, value)), id = `look-${f.key.replace(/\./g, "-")}`;
  return (
    <div className="look-row" title={f.help}>
      <label htmlFor={id}>{f.label}</label>
      {f.type === "toggle" ? <input id={id} type="checkbox" checked={v as boolean} onChange={(e) => set(e.target.checked)} />
        : f.type === "color" ? <span className="look-color">{!v && <small className="muted">theme</small>}<input id={id} type="color" value={(v as string) || themeColor(f.key)} onChange={(e) => set(e.target.value)} /></span>
          : f.type === "number" ? <span className="look-number"><input type="range" aria-hidden="true" tabIndex={-1} min={f.min} max={f.max} step={f.step} value={v as number} onChange={(e) => set(Number(e.target.value))} />
            <NumberBox id={id} min={f.min} max={beyond(f)} step={f.step} value={v as number} onChange={set} title={`Up to ${beyond(f)}`} /></span>
            : f.type === "select" ? <select id={id} value={v as string} onChange={(e) => set(e.target.value)}>{f.options.map(([k, text]) => <option key={k} value={k}>{text}</option>)}</select>
              : <input id={id} type="text" maxLength={f.max} value={v as string} onChange={(e) => set(e.target.value)} />}
      <button type="button" className="look-reset" aria-label={`${f.label}: back to the default`} title="Back to the default" style={{ visibility: f.key in look ? "visible" : "hidden" }}
        onClick={() => { const next = { ...look }; delete next[f.key]; onChange(next); }}>↺</button>
    </div>
  );
}

/** The choices of this kind of box, saved under a name and applied again. */
function Templates({ model, look, onChange }: { model: Model; look: Look; onChange: (next: Look) => void }) {
  const [name, setName] = useState(""), [, changed] = useState(0);
  const saved = templatesFor(model), chosen = saved.find(([n]) => n === name.trim());
  return (
    <div className="look-templates">
      <select aria-label="Apply a template" data-template="apply" value="" disabled={!saved.length}
        onChange={(e) => { const t = saved.find(([n]) => n === e.target.value); if (t) { setName(t[0]); onChange(t[1]); } }}>
        <option value="">{saved.length ? "Apply a template…" : "No templates yet"}</option>
        {saved.map(([n]) => <option key={n} value={n}>{n}</option>)}
      </select>
      <input type="text" data-template="name" aria-label="Name of the template" placeholder="Name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      <button type="button" className="btn ghost" data-template="save" disabled={!name.trim()} title="Save what these boxes are set to now"
        onClick={() => { saveTemplate(model, name, look); changed((n) => n + 1); }}>Save</button>
      {chosen && <button type="button" className="btn ghost" data-template="remove" onClick={() => { removeTemplate(model, chosen[0]); setName(""); changed((n) => n + 1); }}>Delete</button>}
    </div>
  );
}

export function LookBoxes({ model, look, themeColor, title = "Customise", start, name, onChange, onClose, onAll }: Props) {
  const [boxes, setBoxes] = useState<Box[]>([]);
  const drag = useRef<{ i: number; dx: number; dy: number } | null>(null);
  useEffect(() => { setBoxes([{ id: start.section, ...inside(start.x, start.y) }]); }, [start]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (boxes.length <= 1) onClose(); else setBoxes(boxes.slice(0, -1));
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [boxes, onClose]);

  /** A part's box opens beside its parent; where there is no room, a step down and across. */
  const open = (depth: number, id: string) => {
    const from = boxes[depth]!, right = from.x + WIDTH + 6, left = from.x - WIDTH - 6;
    const x = right + WIDTH < innerWidth ? right : left > 0 ? left : from.x + 28;
    setBoxes([...boxes.slice(0, depth + 1), { id, ...inside(x, right + WIDTH < innerWidth || left > 0 ? from.y + 28 * depth : from.y + 56) }]);
  };

  return createPortal(<>
    {boxes.map((box, i) => {
      const section = box.id ? model.find(box.id) : undefined, parts = box.id ? section?.sections ?? [] : model.sections;
      const keys = section ? lookFields([section]).map((f) => f.key) : Object.keys(look), changed = keys.some((k) => k in look);
      return (
        <div key={box.id ?? "all"} className="look-box" role="dialog" aria-label={section?.title ?? title} data-box={box.id ?? "all"} style={{ left: box.x, top: box.y }}
          onContextMenu={(e) => e.preventDefault()}>
          <header onPointerDown={(e) => { if ((e.target as Element).closest("button")) return; drag.current = { i, dx: e.clientX - box.x, dy: e.clientY - box.y }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { const d = drag.current; if (d?.i === i) setBoxes((was) => was.map((b, k) => (k === i ? { ...b, ...inside(e.clientX - d.dx, e.clientY - d.dy) } : b))); }}
            onPointerUp={() => { drag.current = null; }}>
            <b>{section?.title ?? title}</b><small className="muted">{name}</small>
            <button type="button" aria-label="Close" onClick={() => (i ? setBoxes(boxes.slice(0, i)) : onClose())}>×</button>
          </header>
          <div className="look-body">
            {section?.fields.map((f) => <Row key={f.key} f={f} look={look} model={model} themeColor={themeColor} onChange={onChange} />)}
            {parts.map((s) => <button key={s.id} type="button" className="look-part" data-part={s.id} aria-expanded={boxes[i + 1]?.id === s.id} onClick={() => open(i, s.id)}>
              <span>{s.title}</span><span>{lookFields([s]).some((f) => f.key in look) ? "● " : ""}›</span></button>)}
          </div>
          {i === 0 && <Templates model={model} look={look} onChange={onChange} />}
          <footer>
            <button type="button" className="btn ghost" disabled={!changed} data-reset onClick={() => { const next = { ...look }; for (const k of keys) delete next[k]; onChange(next); }}>{section ? "Reset this box" : "Reset everything"}</button>
            {!section && onAll && <button type="button" className="btn ghost" data-all onClick={() => onAll(look)}>Use on all charts</button>}
          </footer>
        </div>
      );
    })}
  </>, document.body);
}
