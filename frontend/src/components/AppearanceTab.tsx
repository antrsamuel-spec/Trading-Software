import {
  DEFAULT_APPEARANCE, LAYOUTS, PRESETS, TOKENS, resolvePalette,
  type Appearance, type TokenKey,
} from "../theme";
import { LearnLink } from "../academy/LearnLink";
import { Step } from "./Forms";

interface Props {
  appearance: Appearance;
  onChange: (a: Appearance) => void;
}

/** Small schematic of each layout template. */
function LayoutPreview({ id }: { id: string }) {
  const cells: Record<string, { cols: string; rows: string; parts: { area: string; on?: boolean }[] }> = {
    ribbon: { cols: "10px 1fr", rows: "8px 1fr", parts: [{ area: "1 / 1 / 3 / 2", on: true }, { area: "1 / 2 / 2 / 3" }, { area: "2 / 2 / 3 / 3" }] },
    sidebar: { cols: "36px 1fr", rows: "8px 1fr", parts: [{ area: "1 / 1 / 3 / 2", on: true }, { area: "1 / 2 / 2 / 3" }, { area: "2 / 2 / 3 / 3" }] },
    tabs: { cols: "1fr", rows: "9px 1fr", parts: [{ area: "1 / 1 / 2 / 2", on: true }, { area: "2 / 1 / 3 / 2" }] },
    compact: { cols: "7px 1fr", rows: "6px 1fr", parts: [{ area: "1 / 1 / 3 / 2", on: true }, { area: "1 / 2 / 2 / 3" }, { area: "2 / 2 / 3 / 3" }] },
    focus: { cols: "6px 1fr", rows: "1fr", parts: [{ area: "1 / 1 / 2 / 2", on: true }, { area: "1 / 2 / 2 / 3" }] },
  };
  const c = cells[id] ?? cells.ribbon!;
  return (
    <div className="mini-layout" style={{ gridTemplateColumns: c.cols, gridTemplateRows: c.rows }} aria-hidden="true">
      {c.parts.map((p, i) => <i key={i} className={p.on ? "on" : ""} style={{ gridArea: p.area }} />)}
    </div>
  );
}

const SWATCH_KEYS: TokenKey[] = ["bg", "surface", "border", "text", "accent", "orange", "up", "down"];

export function AppearanceTab({ appearance, onChange }: Props) {
  const current = resolvePalette(appearance);
  const changed = Object.keys(appearance.overrides).length;
  let lastGroup = "";

  return (
    <div className="panel">
      <h2 className="with-learn">Appearance <LearnLink lesson="workspace" label="Learn" /></h2>
      <p className="muted small">
        Choose a layout and colours. Changes apply immediately to every tab and chart and are remembered in this browser.
      </p>

      <Step n={1} title="Layout template" hint="How the sections are arranged around the content." id="ap-step-layout">
        <div className="choice-grid">
          {LAYOUTS.map((l) => (
            <button key={l.id} id={`layout-${l.id}`} type="button" className="choice" aria-pressed={appearance.layout === l.id}
              onClick={() => onChange({ ...appearance, layout: l.id })}>
              <LayoutPreview id={l.id} />
              <b>{l.label}</b>
              <small>{l.description}</small>
            </button>
          ))}
        </div>
      </Step>

      <Step n={2} title="Colour theme" hint="A starting palette. Your own colour changes below are kept on top of it." id="ap-step-theme">
        <div className="choice-grid">
          {PRESETS.map((p) => (
            <button key={p.id} id={`theme-${p.id}`} type="button" className="choice" aria-pressed={appearance.preset === p.id}
              onClick={() => onChange({ ...appearance, preset: p.id })}>
              <div className="swatches" aria-hidden="true">
                {SWATCH_KEYS.map((k) => <i key={k} style={{ background: p.colors[k] }} />)}
              </div>
              <b>{p.label}</b>
            </button>
          ))}
        </div>
      </Step>

      <Step n={3} title="Custom colours" hint="Every colour in the app, including the charts. Changed colours are highlighted." id="ap-step-colors">
        <div className="color-grid">
          {TOKENS.map((t) => {
            const header = t.group !== lastGroup ? t.group : null;
            lastGroup = t.group;
            const isChanged = t.key in appearance.overrides;
            return (
              <div key={t.key} style={{ display: "contents" }}>
                {header && <div className="color-group">{header}</div>}
                <label className="color-row">
                  <input id={`color-${t.key}`} type="color" value={current[t.key]}
                    onChange={(e) => onChange({ ...appearance, overrides: { ...appearance.overrides, [t.key]: e.target.value } })} />
                  {t.label}
                  <code className={isChanged ? "changed" : ""}>{current[t.key]}</code>
                </label>
              </div>
            );
          })}
        </div>
        <div className="param-row">
          <button id="colors-reset" type="button" disabled={!changed}
            onClick={() => onChange({ ...appearance, overrides: {} })}>
            Reset colours to the theme{changed ? ` (${changed} changed)` : ""}
          </button>
          <button id="appearance-reset" type="button" onClick={() => onChange(DEFAULT_APPEARANCE)}>
            Restore all defaults
          </button>
        </div>
      </Step>

      <Step n={4} title="Preview" hint="A sample of the main elements with the current settings." id="ap-step-preview">
        <div className="preview-strip">
          <button type="button" className="primary">Primary button</button>
          <button type="button">Button</button>
          <span className="badge fresh" style={{ marginLeft: 0 }}>FRESH · data as of 12:00</span>
          <span className="badge stale" style={{ marginLeft: 0 }}>STALE</span>
          <span className="up">+1,250.00</span>
          <span className="down">-830.50</span>
          <span className="estimate-tag">ESTIMATE</span>
          <span className="step-no">1</span>
          <span className="muted">Secondary text</span>
        </div>
      </Step>
    </div>
  );
}
