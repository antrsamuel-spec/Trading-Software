/** Dragging things into another order (D-173): the pure moves, and pointer handlers that leave ordinary clicks alone. */
import { useRef } from "react";

/** The list with the entry at `from` moved to `to` (kept inside the list). */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const out = [...list], [item] = out.splice(from, 1);
  if (item !== undefined) out.splice(Math.max(0, Math.min(out.length, to)), 0, item);
  return out;
}

/** `ids` in the saved order; what the saved order does not name keeps its place after it. */
export function ordered(ids: readonly string[], saved: readonly string[] | undefined): string[] {
  const first = (saved ?? []).filter((x) => ids.includes(x));
  return [...first, ...ids.filter((x) => !first.includes(x))];
}

/** A drag starts after this many points, so a shaky click stays a click. */
const SLACK = 6;

/** Handlers for the entries of one `group`: dropping entry `id` on entry `over` calls `onMove(id, over)`. */
export function useReorder(group: string, onMove: (id: string, over: string) => void) {
  const move = useRef(onMove), dragged = useRef(false);
  move.current = onMove;
  return (id: string) => ({
    "data-reorder": `${group}:${id}`,
    onPointerDown: (down: React.PointerEvent<HTMLElement>) => {
      if (down.button !== 0) return;
      const el = down.currentTarget;
      let going = false;
      dragged.current = false;
      const over = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(`[data-reorder^="${group}:"]`)?.dataset.reorder?.slice(group.length + 1);
      const onPointerMove = (e: PointerEvent) => {
        if (!going && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < SLACK) return;
        going = true;
        el.classList.add("dragging");
      };
      const end = (e: PointerEvent) => {
        document.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("pointerup", end);
        document.removeEventListener("pointercancel", end);
        el.classList.remove("dragging");
        if (!going) return;
        dragged.current = true;
        const target = e.type === "pointerup" ? over(e) : undefined;
        if (target && target !== id) move.current(id, target);
      };
      document.addEventListener("pointermove", onPointerMove);
      document.addEventListener("pointerup", end);
      document.addEventListener("pointercancel", end);
    },
    /** The click that ends a drag is not a choice. */
    onClickCapture: (e: React.MouseEvent) => { if (dragged.current) { dragged.current = false; e.stopPropagation(); e.preventDefault(); } },
  });
}
