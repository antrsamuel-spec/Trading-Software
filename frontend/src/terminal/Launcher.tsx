/** The list of everything that can be opened on the desktop, with a field to search it. */
import { useState } from "react";

import { Pop } from "../components/Pop";
import { FN_GROUPS, FUNCTIONS, type Fn } from "./functions";

const GROUPS = [...FN_GROUPS].sort((a, b) => Number(b === "Charts") - Number(a === "Charts"));
const fits = (f: Fn, words: string[]) => words.every((w) => [f.code, f.name, f.group, ...f.also].join(" ").toLowerCase().includes(w));

export function Launcher({ visible, onOpen }: { visible: boolean; onOpen: (code: string) => void }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean), found = FUNCTIONS.filter((f) => f.code !== "HELP" && fits(f, words));
  return (
    <Pop id="term-add" panelId="desk-launcher" name="Open a window" keep visible={visible} label="+ Open" title="Everything that can be opened on the desktop">
      {(close) => {
        const open = (code: string) => { close(); setQuery(""); onOpen(code); };
        return (
          <div className="launcher">
            <input id="launcher-search" autoFocus placeholder="Search: chart, funding, options…" aria-label="Search everything that can be opened" value={query}
              onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter" && found[0]) open(found[0].code); if (e.key === "Escape") close(); }} />
            <div className="launcher-groups">
              {GROUPS.map((g) => found.some((f) => f.group === g) && (
                <section key={g}><h4>{g}</h4>
                  {found.filter((f) => f.group === g).map((f) => <button key={f.code} type="button" data-fn={f.code} title={f.about} onClick={() => open(f.code)}>{f.name} <kbd>{f.code}</kbd></button>)}
                </section>
              ))}
              {found.length === 0 && <p className="muted">Nothing by that name.</p>}
            </div>
          </div>
        );
      }}
    </Pop>
  );
}
