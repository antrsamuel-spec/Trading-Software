/** Every page of the app with the code that opens it: what the function bar shows before anything is typed (D-193). Favourites stand first, then the main pages, then the rest under Advanced (D-192). Nothing is hidden. */
import { useState } from "react";

import { FN_GROUPS, FUNCTIONS } from "./functions";
import { loadFavourites, saveFavourites, shelves } from "./shelves";

const GROUPS = [...FN_GROUPS].sort((a, b) => Number(b === "Charts") - Number(a === "Charts"));
/** HELP is what the "?" of a window shows; it is not a page to start from. */
export const OFFERED = FUNCTIONS.filter((f) => f.code !== "HELP");

export function Catalogue({ recent, onRun, onPoint }: { recent: readonly string[]; onRun: (command: string) => void; onPoint: (code: string | null) => void }) {
  const [favourites, setFavourites] = useState(loadFavourites);
  const star = (code: string) => {
    const next = favourites.includes(code) ? favourites.filter((c) => c !== code) : [...favourites, code];
    setFavourites(next);
    saveFavourites(next);
  };
  return (
    <div className="catalogue">
      {recent.length > 0 && (
        <p className="catalogue-recent"><span className="muted">Used before</span>
          {recent.slice(0, 8).map((r) => <button key={r} type="button" data-recent={r} onClick={() => onRun(r)}>{r}</button>)}
        </p>
      )}
      {shelves("", favourites).map((shelf) => (
        <div key={shelf.name} className="catalogue-shelf" data-shelf={shelf.name}>
          <h3>{shelf.name === "Main" ? "Main pages" : shelf.name}</h3>
          <div className="catalogue-groups">
            {GROUPS.filter((g) => shelf.items.some((f) => f.group === g)).map((g) => (
              <section key={g}><h4>{g}</h4>
                {shelf.items.filter((f) => f.group === g).map((f) => (
                  <div key={f.code} className="catalogue-row">
                    <button type="button" data-fn={f.code} onClick={() => onRun(f.code)} onMouseEnter={() => onPoint(f.code)} onFocus={() => onPoint(f.code)}>
                      <span>{f.name}</span><kbd>{f.code}</kbd>
                    </button>
                    <button type="button" className="catalogue-star" data-star={f.code} aria-pressed={favourites.includes(f.code)} aria-label={`Favourite: ${f.name}`} title={favourites.includes(f.code) ? "Remove from favourites" : "Keep at the top, under Favourites"}
                      onClick={() => star(f.code)}>{favourites.includes(f.code) ? "★" : "☆"}</button>
                  </div>
                ))}
              </section>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
