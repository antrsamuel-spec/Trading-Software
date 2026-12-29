/**
 * Floating windows (W2, D-178). A floating window is a rectangle like a tile, in fractions of the screen; the list's
 * order is the stacking order, the last one on top. Docking puts a window into the tiled area, floating takes it out.
 */
import { addTile, removeTile, tilesOf, type Tile } from "./tiles";

export type Float = Tile;
export type Rect = Omit<Tile, "cell">;
export type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export const EDGES: Edge[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
const LEAST = 0.2;

const between = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
const tidy = (v: number) => Math.round(v * 10000) / 10000;
const fit = (cell: number, x: number, y: number, w: number, h: number): Float => {
  const wide = between(w, LEAST, 1), high = between(h, LEAST, 1);
  return { cell, x: tidy(between(x, 0, 1 - wide)), y: tidy(between(y, 0, 1 - high)), w: tidy(wide), h: tidy(high) };
};

export function cleanFloats(raw: unknown, taken: ReadonlySet<number>, max: number): Float[] {
  const out: Float[] = [], used = new Set(taken);
  for (const x of Array.isArray(raw) ? raw as Partial<Float>[] : []) {
    const cell = x?.cell;
    if (typeof cell !== "number" || !Number.isInteger(cell) || cell < 0 || cell >= max || used.has(cell)) continue;
    if (![x.x, x.y, x.w, x.h].every((v) => typeof v === "number" && Number.isFinite(v))) continue;
    used.add(cell);
    out.push(fit(cell, x.x!, x.y!, x.w!, x.h!));
  }
  return out;
}

/** A new window, a step further along than the one before, so that none hides another completely. */
export function openFloat(floats: readonly Float[], cell: number): Float[] {
  const step = floats.length % 6;
  return [...floats, fit(cell, 0.06 + 0.05 * step, 0.06 + 0.055 * step, 0.6, 0.64)];
}

export const raise = (floats: readonly Float[], cell: number): Float[] => [...floats.filter((f) => f.cell !== cell), ...floats.filter((f) => f.cell === cell)];
export const moveFloat = (f: Float, dx: number, dy: number): Float => fit(f.cell, f.x + dx, f.y + dy, f.w, f.h);

/** Drags the named edge or corner to (x, y); the opposite side stays where it is. */
export function stretchFloat(f: Float, edge: Edge, x: number, y: number): Float {
  let left = f.x, top = f.y, right = f.x + f.w, bottom = f.y + f.h;
  if (edge.includes("w")) left = between(x, 0, right - LEAST);
  if (edge.includes("e")) right = between(x, left + LEAST, 1);
  if (edge.includes("n")) top = between(y, 0, bottom - LEAST);
  if (edge.includes("s")) bottom = between(y, top + LEAST, 1);
  return { cell: f.cell, x: tidy(left), y: tidy(top), w: tidy(right - left), h: tidy(bottom - top) };
}

/** Where a window lands when it is let go at an edge: a half, a quarter or, at the top, the whole screen. */
export function snapRect(x: number, y: number, rim: { x: number; y: number }): Rect | null {
  const left = x <= rim.x, right = x >= 1 - rim.x, top = y <= rim.y, bottom = y >= 1 - rim.y;
  if (left || right) return { x: right ? 0.5 : 0, y: bottom ? 0.5 : 0, w: 0.5, h: top || bottom ? 0.5 : 1 };
  if (top) return { x: 0, y: 0, w: 1, h: 1 };
  return bottom ? { x: 0, y: 0.5, w: 1, h: 0.5 } : null;
}

export function dock(tiles: readonly Tile[], floats: readonly Float[], cell: number, ratio: number): { tiles: Tile[]; floats: Float[] } {
  const last = tiles[tiles.length - 1];
  return { tiles: last ? addTile(tiles, last.cell, cell, ratio) : tilesOf({ cell }), floats: floats.filter((f) => f.cell !== cell) };
}
export function undock(tiles: readonly Tile[], floats: readonly Float[], cell: number): { tiles: Tile[]; floats: Float[] } {
  return { tiles: tiles.length > 1 ? removeTile(tiles, cell) : [], floats: openFloat(floats, cell) };
}
