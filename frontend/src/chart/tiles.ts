/**
 * Free arrangement of panels (D-130): rectangles that always fill the whole area, without gaps or overlaps.
 * Moving an edge, adding, moving or closing a panel makes its neighbours fill the space. All values are shares of the area (0 to 1).
 */
/** A starting layout is a tree of splits; leaves are cells (0, 1, 2 ...). "row" = side by side, "col" = stacked. */
export type SplitNode = { cell: number } | { dir: "row" | "col"; children: SplitNode[] };
/** Smallest share of a split in layouts stored before D-130. */
const MIN_SHARE = 0.12;
/** Equal shares, or the stored ones if they fit (right count, every share at least MIN_SHARE, summing to 1). */
export function sharesFor(stored: number[] | undefined, count: number): number[] {
  if (stored && stored.length === count && stored.every((s) => Number.isFinite(s) && s >= MIN_SHARE - 1e-9)) {
    const total = stored.reduce((a, b) => a + b, 0);
    if (Math.abs(total - 1) < 0.01) return stored;
  }
  return Array.from({ length: count }, () => 1 / count);
}

export interface Tile { cell: number; x: number; y: number; w: number; h: number }
export type Side = "left" | "right" | "top" | "bottom";
/** A border that can be dragged: the panels before it (left or above) and after it. */
export interface Border { vertical: boolean; at: number; from: number; to: number; before: number[]; after: number[] }

/** Smallest width and height of a panel, as shares of the area. */
export const MIN_W = 0.1, MIN_H = 0.12;
const EPS = 1e-6, SNAP = 0.012;
const near = (a: number, b: number) => Math.abs(a - b) < EPS;
const least = (vertical: boolean) => (vertical ? MIN_W : MIN_H);

export function tilesOf(node: SplitNode, sizes: Record<string, number[]> = {}, path = "", box = { x: 0, y: 0, w: 1, h: 1 }): Tile[] {
  if ("cell" in node) return [{ cell: node.cell, ...box }];
  const shares = sharesFor(sizes[path], node.children.length);
  let at = 0;
  return node.children.flatMap((child, i) => {
    const s = shares[i]!, start = at;
    at += s;
    return tilesOf(child, sizes, path ? `${path}.${i}` : String(i), node.dir === "row"
      ? { x: box.x + box.w * start, y: box.y, w: box.w * s, h: box.h } : { x: box.x, y: box.y + box.h * start, w: box.w, h: box.h * s });
  });
}
/** Panels in reading order: from top to bottom, then from left to right. */
export const reading = (tiles: readonly Tile[]): Tile[] => [...tiles].sort((a, b) => (Math.abs(a.y - b.y) > SNAP ? a.y - b.y : a.x - b.x));

/** True if the rectangles fill the area exactly, and no panel is too small or there twice. */
export function fills(tiles: readonly Tile[]): boolean {
  if (!tiles.length || new Set(tiles.map((t) => t.cell)).size !== tiles.length) return false;
  let area = 0;
  for (const [i, t] of tiles.entries()) {
    if (![t.x, t.y, t.w, t.h].every(Number.isFinite) || t.x < -EPS || t.y < -EPS || t.x + t.w > 1 + EPS || t.y + t.h > 1 + EPS) return false;
    if (tiles.length > 1 && (t.w < MIN_W / 2 || t.h < MIN_H / 2)) return false;
    area += t.w * t.h;
    for (const o of tiles.slice(i + 1)) {
      if (Math.min(t.x + t.w, o.x + o.w) - Math.max(t.x, o.x) > 1e-4 && Math.min(t.y + t.h, o.y + o.h) - Math.max(t.y, o.y) > 1e-4) return false;
    }
  }
  return Math.abs(area - 1) < 1e-3;
}

/** Saved rectangles if they are usable, else null. */
export function cleanTiles(raw: unknown, max: number): Tile[] | null {
  if (!Array.isArray(raw) || raw.length > max) return null;
  const tiles = raw.map((r) => { const t = (r ?? {}) as Tile; return { cell: t.cell, x: t.x, y: t.y, w: t.w, h: t.h }; });
  return tiles.every((t) => Number.isInteger(t.cell) && t.cell >= 0 && t.cell < max) && fills(tiles) ? tiles : null;
}

/** Edges that are the same line up to rounding errors become exactly the same, so that errors cannot add up over many moves. */
function tidy(tiles: readonly Tile[]): Tile[] {
  const snapTo = (values: number[]) => {
    const lines: number[] = [0];
    for (const v of values.sort((a, b) => a - b)) if (v - lines[lines.length - 1]! > 2e-4) lines.push(v);
    if (1 - lines[lines.length - 1]! < 4e-4) lines[lines.length - 1] = 1;
    return (v: number) => lines.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  };
  const fx = snapTo(tiles.flatMap((t) => [t.x, t.x + t.w])), fy = snapTo(tiles.flatMap((t) => [t.y, t.y + t.h]));
  return tiles.map((t) => { const x = fx(t.x), y = fy(t.y); return { cell: t.cell, x, y, w: fx(t.x + t.w) - x, h: fy(t.y + t.h) - y }; });
}

/** Equal sizes: rows of panels in the order given. */
export function evenTiles(cells: readonly number[]): Tile[] {
  const n = cells.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), out: Tile[] = [];
  for (let r = 0, i = 0; r < rows; r++) {
    const inRow = Math.floor(n / rows) + (r < n % rows ? 1 : 0);
    for (let k = 0; k < inRow; k++) out.push({ cell: cells[i++]!, x: k / inRow, y: r / rows, w: 1 / inRow, h: 1 / rows });
  }
  return out;
}

const start = (t: Tile, vertical: boolean) => (vertical ? t.x : t.y);
const size = (t: Tile, vertical: boolean) => (vertical ? t.w : t.h);
const end = (t: Tile, vertical: boolean) => start(t, vertical) + size(t, vertical);

/**
 * Every border, each as short as possible: where the corners of four panels meet, the line ends, so that
 * a panel can be resized together with only the neighbour on the other side of the line.
 */
export function borders(tiles: readonly Tile[]): Border[] {
  const out: Border[] = [];
  for (const vertical of [true, false]) {
    const lines = [...new Set(tiles.map((t) => Math.round(end(t, vertical) * 1e6) / 1e6))].filter((v) => v < 1 - 1e-4).sort((a, b) => a - b);
    for (const at of lines) {
      const along = (list: Tile[]) => list.sort((a, b) => start(a, !vertical) - start(b, !vertical));
      const before = along(tiles.filter((t) => Math.abs(end(t, vertical) - at) < 1e-5)), after = along(tiles.filter((t) => Math.abs(start(t, vertical) - at) < 1e-5));
      let b: Tile[] = [], a: Tile[] = [];
      for (let i = 0, k = 0; i < before.length || k < after.length;) {
        // The side that reaches less far takes the next panel, until both sides end at the same point.
        const endB = b.length ? end(b[b.length - 1]!, !vertical) : -1, endA = a.length ? end(a[a.length - 1]!, !vertical) : -1;
        if (i < before.length && (endB <= endA || k >= after.length)) b.push(before[i++]!);
        else if (k < after.length) a.push(after[k++]!);
        if (a.length && b.length && Math.abs(end(b[b.length - 1]!, !vertical) - end(a[a.length - 1]!, !vertical)) < 1e-5) {
          out.push({ vertical, at, from: start(b[0]!, !vertical), to: end(b[b.length - 1]!, !vertical), before: b.map((t) => t.cell), after: a.map((t) => t.cell) });
          a = []; b = [];
        }
      }
    }
  }
  return out;
}

/** Moves a border to a new place. Panels keep their smallest size; close to another line it snaps, so that panels line up again. */
export function moveBorder(tiles: readonly Tile[], line: Border, to: number, snap = true): Tile[] {
  const v = line.vertical, min = least(v), of = (cells: number[]) => tiles.filter((t) => cells.includes(t.cell));
  const low = Math.max(...of(line.before).map((t) => start(t, v))) + min, high = Math.min(...of(line.after).map((t) => end(t, v))) - min;
  if (low > high) return [...tiles];
  if (snap) {
    const other = tiles.filter((t) => !line.before.includes(t.cell)).map((t) => end(t, v)).filter((x) => x < 1 - EPS && Math.abs(x - to) < SNAP)
      .sort((p, q) => Math.abs(p - to) - Math.abs(q - to))[0];
    if (other !== undefined) to = other;
  }
  const at = Math.min(high, Math.max(low, to));
  return tidy(tiles.map((t) => {
    if (line.before.includes(t.cell)) return v ? { ...t, w: at - t.x } : { ...t, h: at - t.y };
    if (line.after.includes(t.cell)) return v ? { ...t, x: at, w: t.x + t.w - at } : { ...t, y: at, h: t.y + t.h - at };
    return t;
  }));
}
/** The border on one side of a panel, or undefined at the edge of the area. */
export const borderOf = (tiles: readonly Tile[], cell: number, side: Side): Border | undefined =>
  borders(tiles).find((b) => b.vertical === (side === "left" || side === "right") && (side === "left" || side === "top" ? b.after : b.before).includes(cell));
/** Every border on the same straight line that touches this one, as one: all these panels move together. */
export function wholeLine(tiles: readonly Tile[], line: Border): Border {
  const same = borders(tiles).filter((b) => b.vertical === line.vertical && Math.abs(b.at - line.at) < 1e-5).sort((a, b) => a.from - b.from);
  let i = same.findIndex((b) => near(b.from, line.from)), k = i;
  if (i < 0) return line;
  while (i > 0 && Math.abs(same[i - 1]!.to - same[i]!.from) < 1e-5) i--;
  while (k < same.length - 1 && Math.abs(same[k]!.to - same[k + 1]!.from) < 1e-5) k++;
  const run = same.slice(i, k + 1);
  return { ...line, from: run[0]!.from, to: run[run.length - 1]!.to, before: run.flatMap((b) => b.before), after: run.flatMap((b) => b.after) };
}

/** Takes a panel away. The neighbours along one whole side fill its space; if there is no such side, all get equal sizes. */
export function removeTile(tiles: readonly Tile[], cell: number): Tile[] {
  const gone = tiles.find((t) => t.cell === cell), rest = tiles.filter((t) => t.cell !== cell);
  if (!gone || !rest.length) return [...tiles];
  let best: { tiles: Tile[]; count: number } | null = null;
  for (const v of [true, false]) {
    for (const before of [true, false]) {
      const touch = rest.filter((t) => Math.abs((before ? end(t, v) : start(t, v)) - (before ? start(gone, v) : end(gone, v))) < 1e-5
        && start(t, !v) >= start(gone, !v) - 1e-5 && end(t, !v) <= end(gone, !v) + 1e-5);
      if (!touch.length || Math.abs(touch.reduce((s, t) => s + size(t, !v), 0) - size(gone, !v)) > 1e-4) continue;
      if (best && best.count <= touch.length) continue;
      const grown = rest.map((t) => (!touch.includes(t) ? t : v ? { ...t, x: before ? t.x : gone.x, w: t.w + gone.w } : { ...t, y: before ? t.y : gone.y, h: t.h + gone.h }));
      best = { tiles: grown, count: touch.length };
    }
  }
  return best ? tidy(best.tiles) : evenTiles(reading(rest).map((t) => t.cell));
}

/** Puts a panel on one side of another, which gives it half of its space; null if that would be too small. */
export function splitTile(tiles: readonly Tile[], target: number, side: Side, cell: number): Tile[] | null {
  const t = tiles.find((x) => x.cell === target), v = side === "left" || side === "right";
  if (!t || size(t, v) / 2 < least(v) - EPS) return null;
  const half = size(t, v) / 2, first = side === "left" || side === "top";
  const one = v ? { x: t.x, y: t.y, w: half, h: t.h } : { x: t.x, y: t.y, w: t.w, h: half };
  const two = v ? { x: t.x + half, y: t.y, w: half, h: t.h } : { x: t.x, y: t.y + half, w: t.w, h: half };
  return tidy([...tiles.filter((x) => x !== t), { cell: target, ...(first ? two : one) }, { cell, ...(first ? one : two) }]);
}

/** Puts a panel along a whole side of the area; all others move together to make room. */
export function edgeTile(tiles: readonly Tile[], side: Side, cell: number): Tile[] | null {
  const v = side === "left" || side === "right", first = side === "left" || side === "top", share = v ? 0.3 : 0.35, left = 1 - share;
  if (tiles.some((t) => size(t, v) * left < least(v) - EPS)) return null;
  const shrunk = tiles.map((t) => (v ? { ...t, x: t.x * left + (first ? share : 0), w: t.w * left } : { ...t, y: t.y * left + (first ? share : 0), h: t.h * left }));
  return tidy([...shrunk, { cell, x: side === "right" ? left : 0, y: side === "bottom" ? left : 0, w: v ? share : 1, h: v ? 1 : share }]);
}

/** A new panel next to the one in use, or where there is most room. `ratio` is width divided by height of the area in pixels. */
export function addTile(tiles: readonly Tile[], beside: number, cell: number, ratio: number): Tile[] {
  const by = (t: Tile): Side => (t.w * ratio >= t.h * 1.2 ? "right" : "bottom"), large = [...tiles].sort((a, b) => b.w * b.h - a.w * a.h);
  // Many equal panels stay equal: halving one of them would leave it unreadably small.
  if (tiles.length >= 5 && tiles.every((t) => Math.abs(t.w * t.h * tiles.length - 1) < 0.25)) return evenTiles([...reading(tiles).map((t) => t.cell), cell]);
  // Below a quarter of the area halves become hard to read: then the largest panel gives up space.
  const own = tiles.find((t) => t.cell === beside), first = own && own.w * own.h >= 0.24 ? [own] : [];
  for (const t of [...first, ...large]) {
    const made = splitTile(tiles, t.cell, by(t), cell) ?? splitTile(tiles, t.cell, by(t) === "right" ? "bottom" : "right", cell);
    if (made) return made;
  }
  return evenTiles([...reading(tiles).map((t) => t.cell), cell]);
}

export const swapTiles = (tiles: readonly Tile[], a: number, b: number): Tile[] => tiles.map((t) => (t.cell === a ? { ...t, cell: b } : t.cell === b ? { ...t, cell: a } : t));

/** Where a dragged panel would go: on a side of another panel, in its place, or along a whole side of the area. */
export type Drop = { kind: "swap"; cell: number } | { kind: "side"; cell: number; side: Side } | { kind: "edge"; side: Side };
export function dropAt(tiles: readonly Tile[], moving: number, x: number, y: number, rim: { x: number; y: number }): Drop | null {
  if (x < 0 || y < 0 || x > 1 || y > 1) return null;
  if (tiles.length > 2) {
    const edge: Side | null = x < rim.x ? "left" : x > 1 - rim.x ? "right" : y < rim.y ? "top" : y > 1 - rim.y ? "bottom" : null;
    if (edge) return { kind: "edge", side: edge };
  }
  const t = tiles.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  if (!t || t.cell === moving) return null;
  const px = (x - t.x) / t.w, py = (y - t.y) / t.h;
  const [side, d] = ([["left", px], ["right", 1 - px], ["top", py], ["bottom", 1 - py]] as [Side, number][]).reduce((a, b) => (b[1] < a[1] ? b : a));
  return d < 0.28 ? { kind: "side", cell: t.cell, side } : { kind: "swap", cell: t.cell };
}
/** The arrangement after the drop, or null if a panel would become too small. */
export function dropTile(tiles: readonly Tile[], moving: number, drop: Drop): Tile[] | null {
  if (drop.kind === "swap") return swapTiles(tiles, moving, drop.cell);
  const rest = removeTile(tiles, moving);
  return drop.kind === "edge" ? edgeTile(rest, drop.side, moving) : splitTile(rest, drop.cell, drop.side, moving);
}

/** The panel next to this one on a side: the one that shares the longest piece of border. */
export function neighbour(tiles: readonly Tile[], cell: number, side: Side): number | null {
  const me = tiles.find((t) => t.cell === cell), v = side === "left" || side === "right", back = side === "left" || side === "top";
  if (!me) return null;
  const shared = (t: Tile) => Math.min(end(t, !v), end(me, !v)) - Math.max(start(t, !v), start(me, !v));
  return tiles.filter((t) => Math.abs(back ? end(t, v) - start(me, v) : start(t, v) - end(me, v)) < 1e-5 && shared(t) > 1e-4).sort((a, b) => shared(b) - shared(a))[0]?.cell ?? null;
}
