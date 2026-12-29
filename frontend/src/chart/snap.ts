/** Where a window of the desktop opens, and the places it can be dropped into for one to six windows. */
import type { Float, Rect } from "./windows";

const r = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
const cols = (n: number, y = 0, h = 1): Rect[] => Array.from({ length: n }, (_, k) => r(k / n, y, 1 / n, h));
const rows = (n: number, x = 0, w = 1): Rect[] => Array.from({ length: n }, (_, k) => r(x, k / n, w, 1 / n));
const third = 1 / 3, two = 2 / 3;

const SETS: Rect[][][] = [
  [[r(0, 0, 1, 1)], cols(2), rows(2)],
  [cols(2), rows(2), [r(0, 0, two, 1), r(two, 0, third, 1)]],
  [[r(0, 0, 0.5, 1), ...rows(2, 0.5, 0.5)], cols(3), [...cols(2, 0, 0.5), r(0, 0.5, 1, 0.5)]],
  [[...cols(2, 0, 0.5), ...cols(2, 0.5, 0.5)], [r(0, 0, two, 1), ...rows(3, two, third)], cols(4)],
  [[...cols(2, 0, 0.5), ...cols(3, 0.5, 0.5)], [r(0, 0, 0.5, 1), r(0.5, 0, 0.25, 0.5), r(0.75, 0, 0.25, 0.5), r(0.5, 0.5, 0.25, 0.5), r(0.75, 0.5, 0.25, 0.5)], [r(0, 0, two, 1), ...rows(4, two, third)]],
  [[...cols(3, 0, 0.5), ...cols(3, 0.5, 0.5)], [...rows(3, 0, 0.5), ...rows(3, 0.5, 0.5)], [r(0, 0, two, two), ...rows(2, two, third).map((z) => r(z.x, z.y * two, z.w, z.h * two)), ...cols(3, two, third)]],
];
/** The arrangements offered while a window is dragged, for this many open windows. */
export const zoneSets = (windows: number): Rect[][] => SETS[Math.max(1, Math.min(SETS.length, windows)) - 1]!;

const tidy = (v: number) => Math.round(v * 10000) / 10000;
/** A new window: small and in the middle (a tool's page larger), a step aside from a window already there. */
export function placeNew(open: readonly Omit<Float, "cell">[], large: boolean): Rect {
  const w = large ? 0.66 : 0.46, h = large ? 0.8 : 0.6;
  let x = (1 - w) / 2, y = (1 - h) / 2;
  for (let k = 0; k < 8 && open.some((f) => Math.abs(f.x - x) < 0.01 && Math.abs(f.y - y) < 0.01); k++) {
    x = tidy(Math.min(1 - w, x + 0.03)); y = tidy(Math.min(1 - h, y + 0.035));
  }
  return r(tidy(x), tidy(y), w, h);
}
