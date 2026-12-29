/** Every page of the app with the code that opens it: what the function bar shows before anything is typed (D-193). */
import { FN_GROUPS, FUNCTIONS } from "./functions";

const GROUPS = [...FN_GROUPS].sort((a, b) => Number(b === "Charts") - Number(a === "Charts"));
/** HELP is what the "?" of a window shows; it is not a page to start from. */
export const OFFERED = FUNCTIONS.filter((f) => f.code !== "HELP");

export function Catalogue({ recent, onRun, onPoint }: { recent: readonly string[]; onRun: (command: string) => void; onPoint: (code: string | null) => void }) {
  return (
    <div className="catalogue">
      {recent.length > 0 && (
        <p className="catalogue-recent"><span className="muted">Used before</span>
          {recent.slice(0, 8).map((r) => <button key={r} type="button" data-recent={r} onClick={() => onRun(r)}>{r}</button>)}
        </p>
      )}
      <div className="catalogue-groups">
        {GROUPS.map((g) => (
          <section key={g}><h4>{g}</h4>
            {OFFERED.filter((f) => f.group === g).map((f) => (
              <button key={f.code} type="button" data-fn={f.code} onClick={() => onRun(f.code)} onMouseEnter={() => onPoint(f.code)} onFocus={() => onPoint(f.code)}>
                <span>{f.name}</span><kbd>{f.code}</kbd>
              </button>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
