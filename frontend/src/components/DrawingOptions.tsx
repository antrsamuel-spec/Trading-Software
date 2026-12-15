import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { addDrawing, MAX_TEXT, newId, removeDrawing, replaceDrawing, selectDrawing, selectedDrawing, subscribeDrawings,
  type Drawing, type LineDash } from "../chart/drawings";
import { optionsPosition, type Rect } from "../chart/drawbar";
import { pointsOf, riskReward, TEXT_SIZES, withPoints, withRiskReward } from "../chart/drawShapes";
import { TOOL } from "../chart/drawTools";
import { DRAW_COLORS, palette, useThemeVersion } from "../theme";
import { COPY, LOCK, TRASH, UNLOCK } from "./DrawIcons";

const SIZE_NAMES: Record<number, string> = { 12: "Small", 16: "Normal", 24: "Large", 36: "Huge" };

/** A copy a little lower, so it does not hide behind the original. */
export function shiftedCopy(d: Drawing): Drawing {
  const pts = pointsOf(d), prices = pts.map((p) => p.price);
  const down = Math.max((Math.max(...prices) - Math.min(...prices)) * 0.25, Math.abs(d.a.price) * 0.002);
  const { locked: _locked, ...rest } = withPoints(d, pts.map((p) => ({ time: p.time, price: p.price - down })));
  return { ...rest, id: newId() };
}

/**
 * Options of the drawing that was clicked (D-122): colour, thickness, line style, text, risk to reward, copy, lock, delete.
 * One box for the whole Chart tab; it opens beside the drawing, never on it. `markets` = markets of the candle charts on screen.
 */
export function DrawingOptions({ markets }: { markets: readonly string[] }) {
  const [, bump] = useState(0);
  useEffect(() => subscribeDrawings(() => bump((n) => n + 1)), []);
  useThemeVersion();
  const chosen = selectedDrawing();
  if (!chosen || !markets.includes(chosen.symbol)) return null;
  return <Options key={chosen.id} symbol={chosen.symbol} d={chosen.drawing} around={chosen.around} area={chosen.area} />;
}

function Options({ symbol, d, around, area }: { symbol: string; d: Drawing; around: Rect; area: Rect }) {
  const box = useRef<HTMLDivElement>(null), words = useRef<HTMLTextAreaElement>(null);
  const [pos, setPos] = useState({ left: around.left, top: around.top });
  const [ratioText, setRatioText] = useState<string | null>(null);
  const tool = TOOL[d.kind], ratio = riskReward(d);
  const set = (patch: Partial<Drawing>, merge: string | null = null) => replaceDrawing(symbol, { ...d, ...patch }, merge);

  useLayoutEffect(() => {
    const r = box.current!.getBoundingClientRect();
    setPos(optionsPosition(around, r.width, r.height, { ...area, bottom: Math.min(area.bottom, window.innerHeight - 8) }));
  }, [around, area]);
  // A text that was just placed: type at once.
  useEffect(() => { if (tool.text && !d.text) words.current?.focus(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={box} className="draw-options" id="draw-options" role="toolbar" aria-label={`Options of this drawing: ${tool.name}`} style={pos} data-kind={d.kind}>
      <div className="draw-options-row">
        <b>{tool.name}</b>
        {tool.line && (<>
          <select id="draw-width" aria-label="Thickness" title="Thickness" value={d.width ?? 0} onChange={(e) => set({ width: Number(e.target.value) || undefined })}>
            <option value={0}>Normal</option>
            {[1, 2, 3, 4].map((w) => <option key={w} value={w}>{w} px</option>)}
          </select>
          <select id="draw-dash" aria-label="Line style" title="Line style" value={d.dash ?? "solid"} onChange={(e) => set({ dash: e.target.value as LineDash })}>
            <option value="solid">Solid</option><option value="dashed">Dashed</option><option value="dotted">Dotted</option>
          </select>
        </>)}
        {tool.text && (
          <select id="draw-size" aria-label="Text size" title="Text size" value={d.size ?? 16} onChange={(e) => set({ size: Number(e.target.value) })}>
            {TEXT_SIZES.map((s) => <option key={s} value={s}>{SIZE_NAMES[s]}</option>)}
          </select>
        )}
        {(d.kind === "long" || d.kind === "short") && (
          <label title="Moves the target so that the reward is this many times the risk">Risk : reward 1 :
            <input id="draw-ratio" type="number" min={0.1} step={0.5} value={ratioText ?? (ratio === null ? "" : String(Number(ratio.toFixed(2))))}
              onChange={(e) => {
                setRatioText(e.target.value);
                const v = Number(e.target.value);
                if (v > 0 && Number.isFinite(v)) replaceDrawing(symbol, withRiskReward(d, v), `ratio:${d.id}`);
              }}
              onBlur={() => setRatioText(null)} />
          </label>
        )}
        <span className="grow" />
        <button type="button" id="draw-copy" className="draw-btn" aria-label="Copy" title="Place a copy" onClick={() => {
          const copy = shiftedCopy(d);
          addDrawing(symbol, copy);
          selectDrawing({ symbol, id: copy.id, around, area });
        }}>{COPY}</button>
        <button type="button" id="draw-lock" className={`draw-btn${d.locked ? " active" : ""}`} aria-pressed={!!d.locked} aria-label="Lock"
          title={d.locked ? "Unlock: it can be moved again" : "Lock: it cannot be moved or erased by accident"} onClick={() => set({ locked: !d.locked || undefined })}>
          {d.locked ? LOCK : UNLOCK}</button>
        <button type="button" id="draw-delete" className="draw-btn danger" aria-label="Delete" title="Delete (Del)"
          onClick={() => { removeDrawing(symbol, d.id); selectDrawing(null); }}>{TRASH}</button>
      </div>
      {tool.color && (
        <div className="draw-options-row draw-swatches" role="group" aria-label="Colour">
          <button type="button" data-color="" className={d.color ? "" : "on"} title="The theme's colour" aria-label="The theme's colour"
            style={{ background: palette.accent }} onClick={() => set({ color: undefined })}>A</button>
          {DRAW_COLORS.map((c) => (
            <button key={c} type="button" data-color={c} className={d.color === c ? "on" : ""} aria-label={`Colour ${c}`} title={c} style={{ background: c }}
              onClick={() => set({ color: c })} />
          ))}
          <input type="color" id="draw-color" aria-label="Any other colour" title="Any other colour" value={d.color ?? palette.accent}
            onChange={(e) => set({ color: e.target.value }, `color:${d.id}`)} />
        </div>
      )}
      {tool.text && (
        <textarea ref={words} id="draw-text" rows={2} maxLength={MAX_TEXT} placeholder="Type your text" aria-label="Text" value={d.text ?? ""}
          onChange={(e) => set({ text: e.target.value }, `text:${d.id}`)} />
      )}
    </div>
  );
}
