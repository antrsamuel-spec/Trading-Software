/**
 * The tools that used to be tabs of their own, as desktop windows (D-189). The app builds each once, from the start, into
 * a box of its own. A box waits out of sight until a window borrows it, so nothing of a half-finished test is lost when
 * the window moves, closes or opens again.
 */
export const TOOL_IDS = ["news", "research", "builder", "backtest", "optimize", "robustness", "portfolio"] as const;
export type ToolId = (typeof TOOL_IDS)[number];
export const isTool = (tab: string | undefined | null): tab is ToolId => (TOOL_IDS as readonly string[]).includes(tab ?? "");

const boxes = new Map<ToolId, HTMLDivElement>();
let waiting: HTMLDivElement | null = null;
/** Takes a box back from its window: it stays in the page, unseen. */
export function putAway(box: HTMLDivElement): void {
  if (!waiting) {
    waiting = document.createElement("div");
    waiting.id = "tool-store";
    waiting.hidden = true;
    document.body.appendChild(waiting);
  }
  waiting.appendChild(box);
}
export function toolBox(id: ToolId): HTMLDivElement {
  let box = boxes.get(id);
  if (!box) {
    box = document.createElement("div");
    box.className = "tab-panel scroll tool-box";
    box.id = `tool-${id}`;
    boxes.set(id, box);
    putAway(box);
  }
  return box;
}
