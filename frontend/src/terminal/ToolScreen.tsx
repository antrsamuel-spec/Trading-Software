/** A tool (News, Backtest and the rest) as a window: it borrows the box the app built the tool into (D-189). */
import { useEffect, useRef } from "react";

import { FN } from "./functions";
import type { ScreenProps } from "./parts";
import { restorePanel, terminal } from "./store";
import { isTool, putAway, toolBox } from "./tools";

/** A window showing a tool: News, Research, Builder, Backtest, Optimize, Robustness or Portfolio. */
export function ToolScreen({ i, page }: ScreenProps) {
  const at = useRef<HTMLDivElement>(null), tool = FN(page.fn).tab;
  useEffect(() => {
    const here = at.current;
    if (!here || !isTool(tool)) return;
    const box = toolBox(tool);
    here.appendChild(box);
    // What happens inside the box does not reach the window through React, so the window listens for itself.
    const front = () => { if (terminal().active !== i) restorePanel(i); };
    here.addEventListener("pointerdown", front, true);
    return () => { here.removeEventListener("pointerdown", front, true); if (box.parentElement === here) putAway(box); };
  }, [tool, i]);
  return <div className="tool-window" ref={at} />;
}
