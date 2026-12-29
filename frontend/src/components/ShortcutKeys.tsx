/** The list of keys, each changeable (customisation C5). */
import { useState } from "react";

import { ACTIONS, keyFor, resetKeys, setKey } from "../chart/shortcuts";

export function ShortcutKeys() {
  const [, redraw] = useState(0);
  const done = () => redraw((n) => n + 1);
  return (
    <>
      <div className="key-grid" id="ap-keys">
        {ACTIONS.map((a) => (
          <label key={a.id}>{a.label}
            <input data-key={a.id} value={keyFor(a.id)} maxLength={1} placeholder="none" aria-label={`Key for ${a.label}`} onFocus={(e) => e.target.select()}
              onChange={(e) => { setKey(a.id, e.target.value.slice(-1)); done(); }} />
          </label>
        ))}
      </div>
      <p><button type="button" className="btn ghost" id="ap-keys-reset" onClick={() => { resetKeys(); done(); }}>Usual keys</button>
        <small className="muted"> The number keys pick the timeframe. Ctrl+K, F1, Esc, Delete and undo stay as they are.</small></p>
    </>
  );
}
