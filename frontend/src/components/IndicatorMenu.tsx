// "Indicators" menu of a chart (D-097, D-131): add, set up and remove overlays, panes and the chart's extra layers.
import { DEF, INDICATORS, indicatorTitle, newIndicator, type IndicatorConfig, type IndicatorKind } from "../chart/indicators";
import { usePid } from "../ids";
import { Pop } from "./Pop";

/** Something this chart can draw that is either on or off: the Orderbook profile, a footprint's delta. */
export interface Extra { id: string; label: string; where: string; description: string; on: boolean; set: (on: boolean) => void }

interface Props {
  value: IndicatorConfig[];
  onChange: (next: IndicatorConfig[]) => void;
  extras?: Extra[];
  /** A footprint chart: indicators that need its trades can be drawn. */
  trades?: boolean;
  visible?: boolean;
}

export const MAX_INDICATORS = 8;
/** Indicators that make no sense twice on one chart. */
const ONCE: IndicatorKind[] = ["volume", "vp", "hvn", "absorption", "expected", "quarters"];

export function IndicatorMenu({ value, onChange, extras = [], trades = false, visible }: Props) {
  const pid = usePid(), shown = extras.filter((x) => x.on);

  const add = (kind: IndicatorKind) => onChange([...value, newIndicator(kind, value)]);
  const remove = (id: string) => onChange(value.filter((c) => c.id !== id));
  const setParam = (id: string, key: string, v: number) =>
    onChange(value.map((c) => (c.id === id ? { ...c, params: { ...c.params, [key]: v } } : c)));

  const count = value.length + shown.length;

  return (
    <Pop id={pid("indicators-button")} panelId={pid("indicators-menu")} name="Indicators" visible={visible}
      title="Moving averages, RSI, MACD and more; drag the line between panes to resize them"
      label={<><span className="long">Indicators</span><span className="short" aria-hidden="true">ƒ</span>{count > 0 && <i className="count">{count}</i>}</>}>
          <div className="ind-section">On the chart</div>
          {count === 0 && <div className="muted ind-empty">None. Add one below.</div>}
          {value.map((c) => (
            <div key={c.id} className="ind-row" data-indicator={c.id}>
              <span className="ind-name" title={DEF[c.kind].description}>{DEF[c.kind].label}
                <small className="muted">{DEF[c.kind].placement === "overlay" ? " on price" : " own pane"}{DEF[c.kind].footprintOnly && !trades && ", footprint charts only"}</small></span>
              {DEF[c.kind].params.map((p) => (
                <label key={p.key} className="ind-param" title={p.label}>
                  <span className="muted">{p.label}</span>
                  {p.choices
                    ? <select value={c.params[p.key] ?? p.value} data-param={p.key} onChange={(e) => setParam(c.id, p.key, Number(e.target.value))}>
                      {p.choices.map((name, v) => <option key={name} value={v}>{name}</option>)}
                    </select>
                    : <input type="number" min={p.min} max={p.max} step={p.step ?? 1} value={c.params[p.key] ?? p.value}
                      data-param={p.key} onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v >= p.min && v <= p.max) setParam(c.id, p.key, v);
                      }} />}
                </label>
              ))}
              <button type="button" className="ind-remove" aria-label={`Remove ${indicatorTitle(c)}`} title="Remove"
                onClick={() => remove(c.id)}>×</button>
            </div>
          ))}
          {shown.map((x) => (
            <div key={x.id} className="ind-row" data-indicator={x.id}>
              <span className="ind-name" title={x.description}>{x.label}<small className="muted"> {x.where}</small></span>
              <button type="button" className="ind-remove" aria-label={`Remove ${x.label}`} title="Remove" onClick={() => x.set(false)}>×</button>
            </div>
          ))}
          <div className="ind-section">Add</div>
          <div className="ind-add">
            {extras.map((x) => (
              <button key={x.id} type="button" className="btn ghost" data-add={x.id} title={x.description} disabled={x.on} onClick={() => x.set(true)}>{x.label}</button>
            ))}
            {INDICATORS.map((d) => (
              <button key={d.kind} type="button" className="btn ghost" data-add={d.kind}
                title={d.footprintOnly && !trades ? `${d.description}. For footprint charts: change the chart type first` : d.description}
                disabled={value.length >= MAX_INDICATORS || (!!d.footprintOnly && !trades) || (ONCE.includes(d.kind) && value.some((c) => c.kind === d.kind))}
                onClick={() => add(d.kind)}>
                {d.label}
              </button>
            ))}
          </div>
          <div className="muted ind-hint">Indicators are drawn for reading the chart only; strategies use the Builder's indicators.
            Drag the line between two panes to resize them.</div>
    </Pop>
  );
}
