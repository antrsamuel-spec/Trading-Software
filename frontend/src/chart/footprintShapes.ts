/** The geometry of a footprint candle (W4, D-179): cell shapes, the profile beside it and its value area. */
export type CellShape = "box" | "histogram" | "facing";
export interface Bar { x: number; w: number; side: "both" | "sell" | "buy" }

/** The bars of one row in a cell from `x`, `width` wide. `most` is the busiest row, `mostSide` the busiest single side. */
export function bars(shape: CellShape, level: { bid: number; ask: number; total: number }, most: number, mostSide: number, x: number, width: number): Bar[] {
  if (shape === "box") return [{ x, w: width, side: "both" }];
  const share = (v: number, of: number) => (of > 0 ? Math.min(1, v / of) : 0);
  if (shape === "histogram") return [{ x, w: share(level.total, most) * width, side: "both" }];
  const half = width / 2, sell = share(level.bid, mostSide) * half;
  return [{ x: x + half - sell, w: sell, side: "sell" }, { x: x + half, w: share(level.ask, mostSide) * half, side: "buy" }];
}

/** Shares a candle's width between its cells and a profile of `percent` on one side, two units apart. */
export function split(x: number, width: number, side: "off" | "left" | "right", percent: number) {
  if (side === "off") return { cells: { x, w: width }, profile: null };
  const part = Math.round(width * percent / 100);
  return side === "left" ? { cells: { x: x + part, w: width - part }, profile: { x, w: part - 2 } }
    : { cells: { x, w: width - part }, profile: { x: x + width - part + 2, w: part - 2 } };
}

/** First and last index of the rows that hold `percent` of the volume, grown from the busiest towards the larger neighbour. */
export function valueArea(rows: readonly { total: number }[], percent: number): [number, number] | null {
  if (!rows.length) return null;
  let low = 0;
  rows.forEach((r, i) => { if (r.total > rows[low]!.total) low = i; });
  let high = low, held = rows[low]!.total;
  const wanted = rows.reduce((s, r) => s + r.total, 0) * percent / 100;
  while (held < wanted - 1e-9 && (low > 0 || high < rows.length - 1)) {
    const before = rows[low - 1]?.total ?? -1, after = rows[high + 1]?.total ?? -1;
    if (after >= before) held += rows[++high]!.total; else held += rows[--low]!.total;
  }
  return [low, high];
}
