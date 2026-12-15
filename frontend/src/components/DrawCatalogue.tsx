import { useLayoutEffect, useRef, useState } from "react";

import { panelPosition, type DrawBarPrefs } from "../chart/drawbar";
import { TOOL_GROUPS, TOOLS, toolTitle, type Tool } from "../chart/drawTools";
import { PIN, TOOL_ICONS } from "./DrawIcons";

interface Props {
  prefs: DrawBarPrefs;
  tool: Tool;
  /** Where the drawing bar is now: the catalogue opens next to it. */
  bar: () => DOMRect;
  onPick: (t: Tool) => void;
  onToggle: (t: Tool) => void;
  onOrient: () => void;
  onReset: () => void;
  onClose: () => void;
}

/** Every drawing tool in groups (D-122): the name uses it now, the star keeps it on the bar. */
export function DrawCatalogue({ prefs, tool, bar, onPick, onToggle, onOrient, onReset, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 8, top: 8 });
  useLayoutEffect(() => {
    const r = box.current!.getBoundingClientRect();
    setPos(panelPosition(bar(), r.width, r.height, window.innerWidth, window.innerHeight, prefs.horizontal));
  }, [prefs]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={box} className="draw-catalogue" id="draw-edit-panel" role="dialog" aria-label="All drawing tools" style={pos}>
      <div className="alarm-head"><b>All drawing tools</b>
        <button type="button" className="btn ghost" aria-label="Close" onClick={onClose}>×</button></div>
      <p className="muted small">Click a name to use the tool now. Click its star to keep it on the bar or take it off.</p>
      <div className="draw-groups">
        {TOOL_GROUPS.map((g) => (
          <section key={g}>
            <h4>{g}</h4>
            {TOOLS.filter((t) => t.group === g).map((t) => {
              const on = prefs.shown.includes(t.id);
              return (
                <div key={t.id} className={`draw-row${tool === t.id ? " active" : ""}`}>
                  <button type="button" className="draw-pick" data-pick={t.id} title={toolTitle(t)} onClick={() => onPick(t.id)}>
                    {TOOL_ICONS[t.id]}<span>{t.name}</span>{t.key && <kbd>{t.key}</kbd>}
                  </button>
                  <button type="button" className={`draw-pin${on ? " on" : ""}`} data-tool={t.id} aria-pressed={on} disabled={t.id === "none"}
                    aria-label={`${t.name} on the bar`} title={t.id === "none" ? "The cursor is always on the bar" : on ? "Take it off the bar" : "Keep it on the bar"}
                    onClick={() => onToggle(t.id)}><PIN on={on} /></button>
                </div>
              );
            })}
          </section>
        ))}
      </div>
      <div className="draw-edit-actions">
        <button type="button" id="draw-orient" className="btn ghost" onClick={onOrient}>{prefs.horizontal ? "Stand it upright" : "Lay it flat"}</button>
        <button type="button" id="draw-reset" className="btn ghost" title="The usual tools, upright, back in its first place" onClick={onReset}>Reset</button>
      </div>
    </div>
  );
}
