/** The list of everything that can be opened on the desktop: favourites, the main pages, the rest under Advanced, and a search field. */
import { useState } from "react";

import { Pop } from "../components/Pop";
import { FN_GROUPS, type Fn } from "./functions";
import { loadFavourites, saveFavourites, shelves } from "./shelves";

export function Launcher({ visible, onOpen }: { visible: boolean; onOpen: (code: string) => void }) {
  const [query, setQuery] = useState(""), [favourites, setFavourites] = useState(loadFavourites), [advanced, setAdvanced] = useState(false);
  const searching = query.trim() !== "", list = shelves(query, favourites), first = list[0]?.items[0];
  const star = (code: string) => {
    const next = favourites.includes(code) ? favourites.filter((c) => c !== code) : [...favourites, code];
    setFavourites(next); saveFavourites(next);
  };
  return (
    <Pop id="term-add" panelId="desk-launcher" name="Open a window" keep visible={visible} label="+ Open" title="Everything that can be opened on the desktop">
      {(close) => {
        const open = (code: string) => { close(); setQuery(""); onOpen(code); };
        const row = (f: Fn) => {
          const on = favourites.includes(f.code);
          return (
            <span className="launcher-row" key={f.code}>
              <button type="button" data-fn={f.code} title={f.about} onClick={() => open(f.code)}>{f.name} <kbd>{f.code}</kbd></button>
              <button type="button" className="launcher-star" data-fav={f.code} aria-pressed={on} aria-label={`Favourite: ${f.name}`} title={on ? "Remove from favourites" : "Add to favourites"} onClick={() => star(f.code)}>{on ? "★" : "☆"}</button>
            </span>
          );
        };
        const groups = (items: Fn[]) => (
          <div className="launcher-groups">
            {FN_GROUPS.map((g) => items.some((f) => f.group === g) && <section key={g}><h4>{g}</h4>{items.filter((f) => f.group === g).map(row)}</section>)}
          </div>
        );
        return (
          <div className="launcher">
            <input id="launcher-search" autoFocus placeholder="Search: chart, funding, options…" aria-label="Search everything that can be opened" value={query}
              onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter" && first) open(first.code); if (e.key === "Escape") close(); }} />
            {list.map((s) => s.name === "Advanced" ? (
              <details key={s.name} id="launcher-advanced" open={searching || advanced} onToggle={(e) => { if (!searching) setAdvanced(e.currentTarget.open); }}>
                <summary>Advanced ({s.items.length})</summary>{groups(s.items)}
              </details>
            ) : (
              <section key={s.name} className="launcher-shelf" data-shelf={s.name}><h3>{s.name}</h3><div className="launcher-groups">{s.items.map(row)}</div></section>
            ))}
            {list.length === 0 && <p className="muted">Nothing by that name.</p>}
          </div>
        );
      }}
    </Pop>
  );
}
