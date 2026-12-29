/** JRNL: the prop firm guard (brief item 27). The rules are the owner's to type in; none are built in. */
import { useState } from "react";

import type { Trade } from "./journal";
import { PROP_KEY, cleanRules, guard, type Rules } from "./prop";

const stored = (): Rules => { try { return cleanRules(JSON.parse(localStorage.getItem(PROP_KEY) ?? "{}")); } catch { return cleanRules(null); } };
const BOXES: [keyof Rules, string, string][] = [
  ["start", "Starting balance", "Money in the account on day one"], ["dailyLoss", "Daily loss limit", "Money; empty: no such rule"], ["maxLoss", "Largest loss or drawdown", "Money"],
  ["resetHour", "Day begins (hour, UTC)", "0 to 23"], ["consistency", "Best day at most % of profit", "The consistency rule"], ["maxRisk", "Most at risk per trade", "Money, against 'Money at risk' of a trade"],
  ["stopMinutes", "Minutes to set a stop", "Counts down for open trades with no stop"], ["target", "Profit target", "Money above the starting balance"],
];

export function PropGuard({ i, trades }: { i: number; trades: Trade[] }) {
  const [rules, setRules] = useState(stored);
  const change = (more: Partial<Rules>) => { const next = cleanRules({ ...rules, ...more }); setRules(next); try { localStorage.setItem(PROP_KEY, JSON.stringify(next)); } catch { /* kept until the page closes */ } };
  const g = guard(rules, trades, Date.now()), worst = g.rows.some((r) => r.level === "broken") ? "broken" : g.rows.some((r) => r.level === "close") || g.warnings.length ? "close" : "fine";
  return (
    <details className="journal-extra" id={`jrnl-prop-${i}`}>
      <summary>Prop firm rules{g.rows.length > 0 && worst !== "fine" && <span className={worst === "broken" ? "down" : "warn-text"}> · {worst === "broken" ? "a limit is broken" : "look at your limits"}</span>}</summary>
      <div className="journal-form">
        {BOXES.map(([key, label, hint]) => (
          <label key={key} title={hint}>{label}<input id={`prop-${key}-${i}`} type="number" min="0" step="any" size={9} defaultValue={(rules[key] as number) || ""} onChange={(e) => change({ [key]: Number(e.target.value) })} /></label>
        ))}
        <label title="How the firm measures the drawdown">Drawdown floor<select id={`prop-trailing-${i}`} value={rules.trailing} onChange={(e) => change({ trailing: e.target.value as Rules["trailing"] })}>
          <option value="none">fixed below the starting balance</option><option value="trade">follows the best balance after any trade</option><option value="day">follows the best end of day balance</option></select></label>
      </div>
      {g.rows.length > 0 && <ul id={`prop-rows-${i}`}>{g.rows.map((r) => <li key={r.key} data-row={r.key} data-level={r.level} className={r.level === "broken" ? "down" : r.level === "close" ? "warn-text" : ""}><b>{r.name}</b>: {r.text}{r.level === "broken" ? " · broken" : r.level === "close" ? " · close to the limit" : ""}</li>)}</ul>}
      {g.warnings.map((w) => <p key={w} className="down" role="alert">{w}</p>)}
      <p className="muted term-note">It knows only the closed trades in this journal that have a money figure{g.unknown ? ` (${g.unknown} have none and are not counted)` : ""}. A loss still open, fees not entered and anything you did elsewhere are missing, and a firm may measure on open equity. The firm's own figure is the one that counts.</p>
    </details>
  );
}
