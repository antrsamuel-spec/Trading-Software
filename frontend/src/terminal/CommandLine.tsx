/** The function bar in the top bar (D-123, D-193): every market and page. Click it to see them all; Enter opens a window, Shift+Enter uses the one in front. */
import { useEffect, useMemo, useRef, useState } from "react";

import type { SymbolInfo } from "../api";
import { Catalogue } from "./Catalogue";
import { suggestCommands } from "./command";
import { selectedDrawing } from "../chart/drawings";
import { chartTakes } from "./DeskTools";
import { findFn, FN } from "./functions";
import { useTerminal } from "./parts";
import { CHART_FNS, goBack, openCells, runIn, setActive, terminal } from "./store";

interface Props {
  symbols: SymbolInfo[];
  /** The desktop is on screen: every key that is not used elsewhere goes to the command line. */
  inTerminal: boolean;
  /** Runs a command; `fresh`: in a window of its own. Returns what was wrong, or null. */
  onRun: (text: string, fresh: boolean) => string | null;
}

const typing = (e: KeyboardEvent): boolean => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable);
};

export function CommandLine({ symbols, inTerminal, onRun }: Props) {
  const s = useTerminal(), panel = s.panels[s.active]!;
  const [text, setText] = useState(""), [open, setOpen] = useState(false), [at, setAt] = useState(-1), [problem, setProblem] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => (open && text.trim() ? suggestCommands(text, symbols, s.recent) : []), [open, text, symbols, s.recent]);
  const [pointed, setPointed] = useState<string | null>(null);
  // One line about the page under the pointer or the cursor.
  const about = open ? findFn((at >= 0 && list[at] ? list[at]!.code : pointed ?? list[0]?.code) ?? "") : undefined;
  const browsing = open && !text.trim();

  const run = (command: string, here = false) => {
    const wrong = onRun(command, !here);
    setProblem(wrong);
    setAt(-1);
    if (wrong) { input.current?.select(); return; }
    setText("");
    setOpen(false);
    setPointed(null);
    input.current?.blur();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
        return;
      }
      if (!inTerminal) return;
      const { active, panels } = terminal();
      if (e.key === "F1") {
        e.preventDefault();
        const now = panels[active]!.fn;
        runIn(active, { symbol: null, fn: FN("HELP"), arg: now === "HELP" ? "" : now });
      } else if (e.altKey && !e.ctrlKey && /^Digit[1-9]$/.test(e.code)) {
        const n = Number(e.code.slice(5)) - 1;
        if (openCells(terminal()).includes(n)) { e.preventDefault(); setActive(n); }
      } else if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      // With a chart in front its single keys are its own, and Delete or Backspace may be a drawing's.
      else if (CHART_FNS.includes(panels[active]!.fn) && openCells(terminal()).includes(active) && chartTakes(e.key)) return;
      else if (e.key === "Backspace") { if (selectedDrawing()) return; e.preventDefault(); goBack(active); }
      // The key itself arrives in the field, because the field has the focus before it is typed.
      else if (e.key.length === 1 && e.key !== " ") input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inTerminal]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (list.length) setAt((n) => (e.key === "ArrowDown" ? (n + 1) % list.length : (n <= 0 ? list.length : n) - 1));
    } else if (e.key === "Tab" && list.length && text.trim()) {
      e.preventDefault();
      setText(`${list[Math.max(0, at)]!.run} `);
      setAt(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const command = at >= 0 && list[at] ? list[at]!.run : text;
      if (command.trim()) run(command, e.shiftKey);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      if (!text) input.current?.blur();
      setText(""); setProblem(null); setAt(-1); setOpen(false);
    }
  };

  return (
    <div className="command-line" id="command-line" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) { setOpen(false); setPointed(null); } }}>
      <span className="command-now" title={`Enter opens a new window; Shift+Enter uses window ${s.active + 1}`}><b>{s.active + 1}</b>{/* In the Terminal the window itself says what it shows. */}{!inTerminal && <span>{`${FN(panel.fn).market ? `${panel.symbol} ` : ""}${panel.fn}`}</span>}</span>
      <div className="command-box">
        <input ref={input} id="command" value={text} autoComplete="off" spellCheck={false} role="combobox" aria-expanded={open} aria-controls="command-drop"
          aria-label="Function bar" placeholder="Click for every page, or type: BTC GP"
          onChange={(e) => { setText(e.target.value); setOpen(true); setAt(-1); setProblem(null); setPointed(null); }} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={onKey} />
        {/* Kept in the page while closed, so that a lesson or a check can reach it. A click in it leaves the cursor in the bar. */}
        <div id="command-drop" className={`command-drop${browsing ? " wide" : ""}`} hidden={!open} onMouseDown={(e) => e.preventDefault()}>
          {list.length > 0 && (
            <ul id="command-list" role="listbox">
              {list.map((x, n) => (
                <li key={`${x.kind}${x.run}`} role="option" aria-selected={n === at} className={n === at ? "active" : ""} data-run={x.run}
                  onMouseEnter={() => setAt(n)} onClick={(e) => run(x.run, e.shiftKey)}>
                  <b>{x.run}</b><span>{x.label}</span><i>{x.kind === "recent" ? "used before" : x.kind}</i>
                </li>
              ))}
            </ul>
          )}
          <div id="desk-launcher" hidden={!browsing}><Catalogue recent={s.recent} onRun={(c) => run(c)} onPoint={setPointed} /></div>
          {about && <p className="command-about" id="command-about"><b>{about.code}</b> {about.about}</p>}
          <p className="command-hint">For a full lesson on a page, type <kbd>{about?.code ?? "GP"} academy</kbd>.</p>
        </div>
      </div>
      <button type="button" id="command-go" className="primary" title="Open in a new window (Enter). With Shift: in the window in front" disabled={!text.trim()} onMouseDown={(e) => e.preventDefault()} onClick={(e) => run(text, e.shiftKey)}>GO</button>
      <span id="command-message" role="status" className={problem ? "warn" : "muted"}>{problem ?? "Ctrl+K"}</span>
    </div>
  );
}
