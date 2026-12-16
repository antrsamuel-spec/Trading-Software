/** The command line under the top bar (D-123): on every tab, for every market and function. */
import { useEffect, useMemo, useRef, useState } from "react";

import type { SymbolInfo } from "../api";
import { suggestCommands } from "./command";
import { FN } from "./functions";
import { useTerminal } from "./parts";
import { goBack, runIn, setActive, terminal } from "./store";
import { presetById } from "../chart/layouts";

interface Props {
  symbols: SymbolInfo[];
  /** The Terminal tab is on screen: every key that is not used elsewhere goes to the command line. */
  inTerminal: boolean;
  /** Runs a command; returns what was wrong, or null. */
  onRun: (text: string) => string | null;
}

const typing = (e: KeyboardEvent): boolean => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable);
};

export function CommandLine({ symbols, inTerminal, onRun }: Props) {
  const s = useTerminal(), panel = s.panels[s.active]!;
  const [text, setText] = useState(""), [open, setOpen] = useState(false), [at, setAt] = useState(-1), [problem, setProblem] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => (open ? suggestCommands(text, symbols, s.recent) : []), [open, text, symbols, s.recent]);

  const run = (command: string) => {
    const wrong = onRun(command);
    setProblem(wrong);
    setAt(-1);
    if (wrong) { input.current?.select(); return; }
    setText("");
    setOpen(false);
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
      const { active, layout, panels } = terminal();
      if (e.key === "F1") {
        e.preventDefault();
        const now = panels[active]!.fn;
        runIn(active, { symbol: null, fn: FN("HELP"), arg: now === "HELP" ? "" : now });
      } else if (e.altKey && !e.ctrlKey && /^Digit[1-4]$/.test(e.code)) {
        const n = Number(e.code.slice(5)) - 1;
        if (n < presetById(layout).cells) { e.preventDefault(); setActive(n); }
      } else if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      else if (e.key === "Backspace") { e.preventDefault(); goBack(active); }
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
      if (command.trim()) run(command);
    } else if (e.key === "Escape") {
      e.stopPropagation();
      if (!text) input.current?.blur();
      setText(""); setProblem(null); setAt(-1); setOpen(false);
    }
  };

  return (
    <div className="command-line" id="command-line">
      <span className="command-now" title={`Commands run in panel ${s.active + 1} of the terminal`}><b>{s.active + 1}</b>{/* In the Terminal tab the panel itself says what it shows. */}{!inTerminal && `${FN(panel.fn).market ? `${panel.symbol} ` : ""}${panel.fn}`}</span>
      <div className="command-box">
        <input ref={input} id="command" value={text} autoComplete="off" spellCheck={false} role="combobox" aria-expanded={open && list.length > 0} aria-controls="command-list"
          aria-label="Command line" placeholder="Market and function, for example BTC GP. HELP lists all functions."
          onChange={(e) => { setText(e.target.value); setOpen(true); setAt(-1); setProblem(null); }} onFocus={() => setOpen(true)} onBlur={() => window.setTimeout(() => setOpen(false), 120)} onKeyDown={onKey} />
        {open && list.length > 0 && (
          <ul id="command-list" role="listbox">
            {list.map((x, n) => (
              <li key={`${x.kind}${x.run}`} role="option" aria-selected={n === at} className={n === at ? "active" : ""} data-run={x.run}
                onMouseEnter={() => setAt(n)} onMouseDown={(e) => { e.preventDefault(); run(x.run); }}>
                <b>{x.run}</b><span>{x.label}</span><i>{x.kind === "recent" ? "used before" : x.kind}</i>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="button" id="command-go" className="primary" title="Run (Enter)" disabled={!text.trim()} onMouseDown={(e) => e.preventDefault()} onClick={() => run(text)}>GO</button>
      <span id="command-message" role="status" className={problem ? "warn" : "muted"}>{problem ?? "Ctrl+K"}</span>
    </div>
  );
}
