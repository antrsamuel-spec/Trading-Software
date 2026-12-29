/** After two weeks without a copy of what you made (brief item 29). */
import { useState } from "react";

import { needsReminder, syncState } from "../sync";

export function BackupReminder() {
  const [show, setShow] = useState(() => needsReminder(Date.now()));
  if (!show) return null;
  return (
    <div className="backup-reminder" id="backup-reminder" role="status">
      Your notes, drawings or journal exist only in this browser, and no copy has been made for two weeks. The terminal function <b>SAVE</b> makes one.{" "}
      <button type="button" className="link" id="backup-later" onClick={() => { syncState({ later: Date.now() }); setShow(false); }}>Remind me later</button>
    </div>
  );
}
