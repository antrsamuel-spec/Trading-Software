/** The Backtest tab: one market, or a ranking over many coins (D-135). Every part stays as you left it when you switch. */
import { useEffect, useState, type ComponentProps } from "react";

import { BacktestTab } from "./BacktestTab";
import { RankingBacktest } from "./RankingBacktest";
import { LearnLink } from "../academy/LearnLink";

export type BacktestMode = "one" | "ranking";
const MODES: { id: BacktestMode; label: string; lesson: string; about: string }[] = [
  { id: "one", label: "One market", lesson: "backtest-basics", about: "" },
  { id: "ranking", label: "Ranking of many coins", lesson: "q-xs-momentum",
    about: "Sorts the largest coins by one number, buys one end of the list, shorts the other, and does it again every few days. The rules are yours; no result here means that a strategy makes money." },
];
/** Which part of the tab an element belongs to, so that a guided tour can show it. */
export const modeOf = (target: string): BacktestMode => (target.startsWith("rk-") ? "ranking" : "one");

export function BacktestModes({ target, ...props }: ComponentProps<typeof BacktestTab> & { /** element a guided tour points at */ target: string | null }) {
  const [mode, setMode] = useState<BacktestMode>("one"), m = MODES.find((x) => x.id === mode)!;
  useEffect(() => { if (target) setMode(modeOf(target)); }, [target]);
  useEffect(() => { if (props.seed) setMode("one"); }, [props.seed]);
  return (
    <>
      <div className="timeframes mode-bar" id="bt-modes" role="group" aria-label="What to test">
        {MODES.map((x) => <button key={x.id} id={`bt-mode-${x.id}`} type="button" aria-pressed={mode === x.id} onClick={() => setMode(x.id)}>{x.label}</button>)}
      </div>
      <div hidden={mode !== "one"}><BacktestTab {...props} /></div>
      <div className="panel" hidden={mode === "one"}>
        <h2 className="with-learn">{m.label} <LearnLink lesson={m.lesson} label="Learn" /></h2>
        <p className="muted small" title={m.about}>{m.about}</p>
        <div hidden={mode !== "ranking"}><RankingBacktest zone={props.zone} /></div>
      </div>
    </>
  );
}
