/** The Research tab: one measure (D-081), one condition (D-147) or many ideas at once (D-148). Every part stays as you left it when you switch. */
import { useEffect, useMemo, useState, type ComponentProps } from "react";

import { LearnLink } from "../academy/LearnLink";
import { api } from "../api";
import { comboOptions, type Catalogue } from "../builder";
import { onCondition, type ConditionSeed, type Idea } from "../lab";
import { EventLab } from "./EventLab";
import { ResearchTab } from "./ResearchTab";
import { ScanLab } from "./ScanLab";

export type ResearchMode = "condition" | "ideas" | "measure";
const MODES: { id: ResearchMode; label: string; lesson: string; about: string }[] = [
  { id: "condition", label: "One condition", lesson: "edge-events", about: "What followed every time something happened? Every case of the past, against any other moment, against its costs, and against what chance does with the same pattern. A result is a reason to test further, not advice." },
  { id: "ideas", label: "Many ideas at once", lesson: "edge-scan", about: "Over a hundred known ideas on the same prices. The best of so many always looks good, so the page also shows what the best ones of pure luck look like." },
  { id: "measure", label: "One measure", lesson: "signal-lab", about: "" },
];
/** Which part an element belongs to, so that a guided tour can show it. */
export const researchModeOf = (target: string): ResearchMode => (target.startsWith("ev-") ? "condition" : target.startsWith("sc-") ? "ideas" : "measure");

export function ResearchModes({ target, open, ...props }: ComponentProps<typeof ResearchTab> & { target: string | null; /** a command asked for one part */ open: { mode: ResearchMode; key: number } | null }) {
  const [mode, setMode] = useState<ResearchMode>("condition"), m = MODES.find((x) => x.id === mode)!, [seed, setSeed] = useState<ConditionSeed | null>(null);
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null), [ideas, setIdeas] = useState<Idea[]>([]), [error, setError] = useState<string | null>(null);
  const options = useMemo(() => (catalogue ? comboOptions(catalogue.indicators) : []), [catalogue]);
  useEffect(() => { if (target) setMode(researchModeOf(target)); }, [target]);
  useEffect(() => { if (open) setMode(open.mode); }, [open]);
  useEffect(() => onCondition((s) => { setSeed(s); setMode("condition"); }), []);
  useEffect(() => { Promise.all([api.builderCatalogue(), api.scanIdeas()]).then(([c, i]) => { setCatalogue(c); setIdeas(i.ideas); }).catch((e: unknown) => setError(e instanceof Error ? e.message : String(e))); }, []);
  return (
    <>
      <div className="timeframes mode-bar" id="rs-modes" role="group" aria-label="What to test">
        {MODES.map((x) => <button key={x.id} id={`rs-mode-${x.id}`} type="button" aria-pressed={mode === x.id} onClick={() => setMode(x.id)}>{x.label}</button>)}
      </div>
      <div hidden={mode !== "measure"}><ResearchTab {...props} /></div>
      <div className="panel" hidden={mode === "measure"}>
        <h2 className="with-learn">{m.label} <LearnLink lesson={m.lesson} label="Learn" /></h2>
        <p className="muted small">{m.about}</p>
        {error && <div className="banner" role="alert">{error}</div>}
        {!catalogue && !error && <p className="muted">Loading…</p>}
        {catalogue && <>
          <div hidden={mode !== "condition"}><EventLab meta={props.meta} zone={props.zone} catalogue={catalogue} options={options} ideas={ideas} seed={seed} onUseInBuilder={props.onUseInBuilder} /></div>
          <div hidden={mode !== "ideas"}><ScanLab meta={props.meta} zone={props.zone} ideas={ideas} onLook={(r, selection, further) => { setSeed({ section: r.section, hold: r.hold, selection, further }); setMode("condition"); document.getElementById("rs-modes")?.scrollIntoView({ block: "start" }); }} /></div>
        </>}
      </div>
    </>
  );
}
