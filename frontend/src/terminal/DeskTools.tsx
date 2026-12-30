/** What the chart windows share on the desktop: the drawing tool's bar and the keyboard shortcuts (D-108, D-121, D-132). */
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { drawBarShown, showDrawBar, subscribeDrawBar } from "../chart/drawbar";
import { clearDrawings, drawingsFor, redoDrawing, removeDrawing, selectDrawing, selectedDrawing, subscribeDrawings, undoDrawing } from "../chart/drawings";
import { TOOLS, type Tool } from "../chart/drawTools";
import { actionFor } from "../chart/shortcuts";
import { DrawingBar } from "../components/DrawingBar";
import { DrawingOptions } from "../components/DrawingOptions";

const NUMBERED = ["1m", "5m", "15m", "30m", "1h", "2h", "4h", "1d"];
/** A key that the chart in front acts on, so it does not go to the command line. */
export const chartTakes = (key: string): boolean => key === "?" || /^[1-9]$/.test(key) || actionFor(key) !== null;

function typing(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable);
}

interface Props {
  visible: boolean;
  /** Markets of the candle charts in sight: only these take drawings. */
  markets: string[];
  /** The market that "remove drawings" acts on. */
  market: string | null;
  /** The window in front is a candle chart, so the single keys belong to it. */
  chartInFront: boolean;
  intervals: string[];
  tool: Tool;
  onTool: (tool: Tool | ((now: Tool) => Tool)) => void;
  help: boolean;
  onHelp: (open: boolean | ((now: boolean) => boolean)) => void;
}

export function DeskTools({ visible, markets, market, chartInFront, intervals, tool, onTool, help, onHelp }: Props) {
  const any = markets.length > 0, barOut = useSyncExternalStore(subscribeDrawBar, drawBarShown);
  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onHelp(false); onTool("none"); selectDrawing(null); return; }
      if (typing(e) || !any) return;
      const k = e.key.toLowerCase(), chosen = selectedDrawing();
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === "z" || k === "y")) {
        e.preventDefault();
        if (k === "y" || e.shiftKey) redoDrawing(); else undoDrawing();
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && chosen && !chosen.drawing.locked) {
        e.preventDefault();
        removeDrawing(chosen.symbol, chosen.id);
        selectDrawing(null);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || !chartInFront) return;
      if (e.key === "?") { e.preventDefault(); onHelp((h) => !h); return; }
      // Tool keys work for every tool, also those hidden from the bar.
      const chosenKey = actionFor(e.key);
      const t = TOOLS.find((x) => x.id === chosenKey && x.id !== "none");
      if (!t) return;
      e.preventDefault();
      onTool((cur) => (cur === t.id ? "none" : t.id));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, any, chartInFront, onTool, onHelp]);
  useEffect(() => { if (!any) onTool("none"); }, [any, onTool]);
  // Picking up a tool, or leaving the tab, lets go of the selected drawing.
  useEffect(() => { if (tool !== "none" || !visible) selectDrawing(null); }, [tool, visible]);

  const [drawCount, setDrawCount] = useState(0);
  useEffect(() => {
    const count = () => setDrawCount(market ? drawingsFor(market).length : 0);
    count();
    return subscribeDrawings(count);
  }, [market]);
  const home = useCallback(() => {
    // The first time it stands at the left edge of the desktop.
    const r = document.getElementById("term-grid")?.getBoundingClientRect();
    return r?.width ? { x: Math.round(r.left + 8), y: Math.round(r.top + 8) } : { x: 82, y: 152 };
  }, []);

  return (
    <>
      {help && <ShortcutHelp intervals={intervals} onClose={() => onHelp(false)} />}
      {visible && any && <DrawingOptions markets={markets} />}
      {visible && barOut && <DrawingBar tool={tool} onTool={onTool} market={market} drawCount={drawCount} home={home} onClear={() => { if (market) clearDrawings(market); }}
        onClose={() => { showDrawBar(false); onTool("none"); }} />}
    </>
  );
}

function ShortcutHelp({ intervals, onClose }: { intervals: string[]; onClose: () => void }) {
  const rows: [string, string][] = [
    [`1 – ${intervals.filter((v) => NUMBERED.includes(v)).length}`, `Timeframe (${intervals.filter((v) => NUMBERED.includes(v)).join(", ")})`],
    ["/", "Search a market"],
    ...TOOLS.filter((t) => t.key).map((t): [string, string] => [t.key, t.id === "none" ? "Stop drawing; let go of the selected drawing" : t.name]),
    ["Del", "Delete the selected drawing"],
    ["Ctrl+Z / Ctrl+Y", "Undo or redo a change to the drawings"],
    ["F", "Fit: show every loaded candle"],
    ["?", "Show or hide this list"],
  ];
  return (
    <div className="shortcut-help" id="shortcut-help" role="dialog" aria-label="Keyboard shortcuts">
      <div className="alarm-head"><b>Keyboard shortcuts</b><button type="button" className="btn ghost" onClick={onClose}>×</button></div>
      <p className="muted small">They act on the chart you clicked last. Not while typing in a field.</p>
      <table><tbody>{rows.map(([k, v]) => <tr key={k}><td><kbd>{k}</kbd></td><td>{v}</td></tr>)}</tbody></table>
    </div>
  );
}
