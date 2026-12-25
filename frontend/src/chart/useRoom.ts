/** The room a drawing has: its width, and a height at which the whole of it is seen without scrolling the panel (D-144). */
import { useEffect, useState, type RefObject } from "react";

const LEAST = 230, GAP = 18;
/** `wanted` when there is plenty of room, more in a very tall panel, less in a small one. `around`: title and frame, `below`: what belongs to the drawing and stands under it. */
export const fitHeight = (panel: number, around: number, wanted: number, below = 0): number => Math.round(Math.max(LEAST, Math.min(panel - around - below - GAP, Math.max(wanted, panel * 0.62))));

export function useRoom(canvas: RefObject<HTMLCanvasElement | null>, wanted: number, narrowest: number, below = 0): { width: number; height: number } {
  const [room, setRoom] = useState({ width: 600, height: wanted });
  useEffect(() => {
    const el = canvas.current?.parentElement;
    if (!el) return;
    const panel = el.closest(".term-scroll"), frame = el.closest("figure") ?? el;
    const look = () => {
      const width = Math.max(narrowest, el.clientWidth), height = panel?.clientHeight ? fitHeight(panel.clientHeight, frame.offsetHeight - el.offsetHeight, wanted, below) : wanted;
      setRoom((r) => (r.width === width && r.height === height ? r : { width, height }));
    };
    const o = new ResizeObserver(look);
    o.observe(el);
    if (panel) o.observe(panel);
    return () => o.disconnect();
  }, [canvas, wanted, narrowest, below]);
  return room;
}
