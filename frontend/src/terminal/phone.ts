/** One window at a time on a phone, changed by swiping (brief item 31). */
import { useEffect, useState } from "react";

export const PHONE = "(max-width: 760px)";

/** The window after (1) or before (-1) this one, round and round. */
export function turn(open: readonly number[], active: number, step: 1 | -1): number {
  const at = open.indexOf(active);
  return at < 0 ? open[0] ?? active : open[(at + step + open.length) % open.length]!;
}

/** What a finger's path means: 1 for the next window (dragged to the left), -1 for the one before, 0 for a tap or a scroll. */
export function swipeOf(dx: number, dy: number): 1 | -1 | 0 {
  return Math.abs(dx) < 50 || Math.abs(dx) < 2 * Math.abs(dy) ? 0 : dx < 0 ? 1 : -1;
}

export function usePhone(): boolean {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const query = window.matchMedia(PHONE), change = () => setPhone(query.matches);
    change();
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  return phone;
}
