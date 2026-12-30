/** Words that hide a headline everywhere, typed with commas between them (brief item 39). */
import { useState, useSyncExternalStore } from "react";

import { newsFilter, setNewsFilter, subscribeNewsFilter } from "../news/rank";

export function MutedWords({ id }: { id: string }) {
  const f = useSyncExternalStore(subscribeNewsFilter, newsFilter), [typed, setTyped] = useState<string | null>(null);
  const keep = () => { if (typed !== null) setNewsFilter({ muted: typed.split(",") }); setTyped(null); };
  return (
    <label title="Headlines with one of these words or phrases are not shown. Put commas between them">
      Muted words <input id={id} value={typed ?? f.muted.join(", ")} size={20} placeholder="musk, price prediction"
        onChange={(e) => setTyped(e.target.value)} onBlur={keep} onKeyDown={(e) => { if (e.key === "Enter") keep(); }} />
    </label>
  );
}
