import {
  DEFAULT_APPEARANCE, LAYOUTS, NAME_LENGTH, PRESETS, TOKENS, NUMBER_FONTS, ROW_HEIGHTS, TOPBAR_PARTS, UI_FONTS, UI_SIZE, resolvePalette, useThemeVersion,
  type Appearance, type TokenKey,
} from "../theme";
import { NumberBox } from "./NumberBox";
import { showEveryColumn } from "../columns";
import { ShortcutKeys } from "./ShortcutKeys";
import { useEffect, useRef } from "react";

import { LearnLink } from "../academy/LearnLink";
import { Sky, SKIES, type SkyId } from "../chart/sky";
import { Step } from "./Forms";
import { StageSettings } from "./Stage";

interface Props {
  appearance: Appearance;
  onChange: (a: Appearance) => void;
  visible?: boolean;
}

/** Small schematic of each layout template. */
function LayoutPreview({ id }: { id: string }) {
  const cells: Record<string, { cols: string; rows: string; parts: { area: string; on?: boolean }[] }> = {
    frame: { cols: "5px 1fr", rows: "4px 1fr 2px", parts: [{ area: "1 / 1 / 4 / 2", on: true }, { area: "1 / 2 / 2 / 3" }, { area: "2 / 2 / 3 / 3" }, { area: "3 / 2 / 4 / 3" }] },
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

/** A still picture of a chart background, in the current colours. */
function SkyPreview({ kind }: { kind: SkyId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const themeVersion = useThemeVersion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Drawn when the canvas has a size: the Appearance page may still be hidden when it is built.
    const sky = new Sky(el, kind, 3), seen = new ResizeObserver(() => sky.draw(6));
    seen.observe(el);
    return () => seen.disconnect();
  }, [kind, themeVersion]);
  return <canvas ref={ref} className="sky-preview" aria-hidden="true" />;
}

const SWATCH_KEYS: TokenKey[] = ["bg", "surface", "border", "text", "accent", "orange", "up", "down"];

export function AppearanceTab({ appearance, onChange, visible = true }: Props) {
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
        <label className="ui-size">Interface size
          <input id="ap-size" type="range" min={UI_SIZE.min} max={UI_SIZE.max} step={UI_SIZE.step} value={appearance.size ?? 100}
            onChange={(e) => onChange({ ...appearance, size: Number(e.target.value) })} />
          <span className="size-box"><NumberBox id="ap-size-box" aria-label="Interface size in percent" min={UI_SIZE.least} max={UI_SIZE.most} step={UI_SIZE.step} value={appearance.size ?? 100}
            onChange={(size) => onChange({ ...appearance, size })} /> %</span>
          <button type="button" className="btn ghost" disabled={(appearance.size ?? 100) === 100} onClick={() => onChange({ ...appearance, size: 100 })}>Normal</button>
          <small className="muted">The bars around the content. Text inside a chart: right-click it, "Background and text".</small>
        </label>
        {([["ap-ui-font", "Text font", "uiFont", UI_FONTS], ["ap-number-font", "Number font (prices and charts)", "numberFont", NUMBER_FONTS]] as const).map(([id, label, key, list]) => (
          <label key={id} className="ui-size">{label}
            <select id={id} value={appearance[key] ?? list[0]!.id} onChange={(e) => onChange({ ...appearance, [key]: e.target.value })}>
              {list.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </label>
        ))}
      </Step>

      <label className="ui-size">Rows in tables
        <select id="ap-rows" value={appearance.rows ?? "normal"} onChange={(e) => onChange({ ...appearance, rows: e.target.value })}>
          {ROW_HEIGHTS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
      </label>

      <p><button type="button" className="btn ghost" id="ap-columns" onClick={() => { showEveryColumn(); window.location.reload(); }}>Show every table column again</button>
        <small className="muted"> Right-click a table heading to hide a column.</small></p>

      <div className="top-parts" id="ap-top">
        <b>In the top bar</b>
        {TOPBAR_PARTS.map((p) => (
          <label key={p.id}><input type="checkbox" data-top={p.id} checked={!appearance.hide?.includes(p.id)}
            onChange={(e) => onChange({ ...appearance, hide: e.target.checked ? (appearance.hide ?? []).filter((x) => x !== p.id) : [...(appearance.hide ?? []), p.id] })} /> {p.label}</label>
        ))}
        <small className="muted">With the data health hidden, a stopped feed is not announced there.</small>
      </div>

      <div className="ap-desktop" id="ap-desktop">
        <b>Desktop background</b>
        <p className="muted small">What the empty Terminal shows: a colour, a moving background or your own picture or video, and your words. A right-click on the desktop opens the same settings.</p>
        <StageSettings visible={visible} />
      </div>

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
          <button id="appearance-reset" type="button" onClick={() => onChange({ ...DEFAULT_APPEARANCE, name: appearance.name })}>
            Restore all defaults
          </button>
        </div>
      </Step>

      <Step n={4} title="Chart background" hint="A quiet moving background behind price charts. It stops moving if your system asks for less motion." id="ap-step-sky">
        <div className="choice-grid">
          {SKIES.map((k) => (
            <button key={k.id} id={`sky-${k.id}`} type="button" className="choice" aria-pressed={(appearance.sky ?? "none") === k.id}
              onClick={() => onChange({ ...appearance, sky: k.id })}>
              <SkyPreview kind={k.id} />
              <b>{k.label}</b>
              <small>{k.description}</small>
            </button>
          ))}
        </div>
      </Step>

      <Step n={5} title="Your name" hint="The start page then asks where you want to go by name. Kept only in this browser; leave it empty for no name." id="ap-step-name">
        <div className="param-row">
          <label>
            Name
            <input id="ap-name" type="text" value={appearance.name ?? ""} maxLength={NAME_LENGTH} size={24} autoComplete="given-name"
              onChange={(e) => onChange({ ...appearance, name: e.target.value })} />
          </label>
        </div>
      </Step>

      <Step n={6} title="Keyboard shortcuts" hint="Single keys on the chart. Giving a key to one thing takes it from another." id="ap-step-keys">
        <ShortcutKeys />
      </Step>

      <Step n={7} title="Preview" hint="A sample of the main elements with the current settings." id="ap-step-preview">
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
