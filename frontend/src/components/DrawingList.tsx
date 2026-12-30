/** Every drawing of the market in front: hide, lock or delete each one (brief item 40). */
import { useEffect, useState } from "react";

import { drawingsFor, removeDrawing, replaceDrawing, subscribeDrawings, type Drawing } from "../chart/drawings";
import { TOOLS } from "../chart/drawTools";

export function DrawingList({ market }: { market: string }) {
  const [list, setList] = useState<Drawing[]>(() => drawingsFor(market));
  useEffect(() => {
    const read = () => setList(drawingsFor(market));
    read();
    return subscribeDrawings(read);
  }, [market]);
  return (
    <div className="draw-list" id="draw-list" role="dialog" aria-label={`Drawings on ${market}`}>
      <b>Drawings on {market}</b>
      {list.length === 0 && <p className="muted">None yet. Pick a tool and click on the chart.</p>}
      <ul>
        {list.map((d, k) => {
          const name = `${TOOLS.find((t) => t.id === d.kind)?.name ?? d.kind} at ${Number(d.a.price.toPrecision(7))}`;
          return (
            <li key={d.id} data-drawing={d.kind}>
              <span className={d.hidden ? "muted" : ""}>{k + 1}. {name}{d.text ? `: ${d.text.slice(0, 30)}` : ""}</span>
              <button type="button" className="btn ghost" data-do="hide" aria-pressed={!!d.hidden} aria-label={`Hide ${name}`} onClick={() => { const { hidden, ...rest } = d; replaceDrawing(market, hidden ? rest : { ...rest, hidden: true }); }}>{d.hidden ? "Show" : "Hide"}</button>
              <button type="button" className="btn ghost" data-do="lock" aria-pressed={!!d.locked} aria-label={`Lock ${name}`} onClick={() => { const { locked, ...rest } = d; replaceDrawing(market, locked ? rest : { ...rest, locked: true }); }}>{d.locked ? "Unlock" : "Lock"}</button>
              <button type="button" className="btn ghost" data-do="delete" aria-label={`Delete ${name}`} onClick={() => removeDrawing(market, d.id)}>×</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
