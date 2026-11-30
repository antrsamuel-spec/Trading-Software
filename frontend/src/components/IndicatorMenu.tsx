// "Indicators" menu of a candle chart (Phase 14, D-097): add, set up and remove overlays and panes.
import { useEffect, useRef, useState } from "react";

import { DEF, INDICATORS, indicatorTitle, newIndicator, type IndicatorConfig, type IndicatorKind } from "../chart/indicators";
import { usePid } from "../ids";

interface Props {
  value: IndicatorConfig[];
  onChange: (next: IndicatorConfig[]) => void;
}

export const MAX_INDICATORS = 8;

export function IndicatorMenu({ value, onChange }: Props) {
  const pid = usePid();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", key); };
  }, [open]);

  const add = (kind: IndicatorKind) => onChange([...value, newIndicator(kind, value)]);
  const remove = (id: string) => onChange(value.filter((c) => c.id !== id));
  const setParam = (id: string, key: string, v: number) =>
    onChange(value.map((c) => (c.id === id ? { ...c, params: { ...c.params, [key]: v } } : c)));

  return (
    <div className="ind-menu" ref={box}>
      <button type="button" id={pid("indicators-button")} className="btn ghost" aria-expanded={open} onClick={() => setOpen(!open)}
        title="Moving averages, RSI, MACD and more; drag the line between panes to resize them">
        Indicators{value.length ? ` (${value.length})` : ""}
      </button>
      {open && (
        <div id={pid("indicators-menu")} className="ind-pop" role="dialog" aria-label="Indicators">
          <div className="ind-section">On the chart</div>
          {value.length === 0 && <div className="muted ind-empty">None. Add one below.</div>}
          {value.map((c) => (
            <div key={c.id} className="ind-row" data-indicator={c.id}>
              <span className="ind-name" title={DEF[c.kind].description}>{DEF[c.kind].label}
                <small className="muted">{DEF[c.kind].placement === "overlay" ? " on price" : " own pane"}</small></span>
              {DEF[c.kind].params.map((p) => (
                <label key={p.key} className="ind-param" title={p.label}>
                  <span className="muted">{p.label}</span>
                  <input type="number" min={p.min} max={p.max} step={p.step ?? 1} value={c.params[p.key] ?? p.value}
                    data-param={p.key} onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v >= p.min && v <= p.max) setParam(c.id, p.key, v);
                    }} />
                </label>
              ))}
              <button type="button" className="ind-remove" aria-label={`Remove ${indicatorTitle(c)}`} title="Remove"
                onClick={() => remove(c.id)}>×</button>
            </div>
          ))}
          <div className="ind-section">Add</div>
          <div className="ind-add">
            {INDICATORS.map((d) => (
              <button key={d.kind} type="button" className="btn ghost" data-add={d.kind} title={d.description}
                disabled={value.length >= MAX_INDICATORS || (d.kind === "volume" && value.some((c) => c.kind === "volume"))}
                onClick={() => add(d.kind)}>
                {d.label}
              </button>
            ))}
          </div>
          <div className="muted ind-hint">Indicators are drawn for reading the chart only; strategies use the Builder's indicators.
            Drag the line between two panes to resize them.</div>
        </div>
      )}
    </div>
  );
}
