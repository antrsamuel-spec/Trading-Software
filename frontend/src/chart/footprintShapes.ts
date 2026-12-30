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
export function split(x: number, width: number, side: "off" | "left" | "right", percent: number, room = 0, numbersAt: "left" | "right" = "left") {
  if (side === "off") return { cells: { x, w: width }, profile: null, numbers: undefined };
  const part = Math.round(width * percent / 100), block = part + room;
  // The cells always keep two fifths of the candle: whatever is longer reaches out past it, over the neighbour (D-193).
  const taken = Math.min(block, Math.round(width * (room ? 0.75 : 0.6)));
  const cells = side === "left" ? { x: x + taken, w: width - taken } : { x, w: width - taken };
  const start = side === "left" ? x + taken - block : x + width - taken + 2;
  return { cells, profile: { x: numbersAt === "left" ? start + room : start, w: part - 2 },
    numbers: room ? { x: numbersAt === "left" ? start : start + part - 2, w: room } : undefined };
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

/** The cells' width shared between the first column (two parts) and `extra` more (one part each), `gap` apart. */
export function columns(x: number, width: number, extra: number, gap: number): { x: number; w: number }[] {
  const part = Math.floor((width - gap * extra) / (extra + 2)), first = width - (part + gap) * extra;
  return [{ x, w: first }, ...Array.from({ length: extra }, (_, k) => ({ x: x + first + gap + k * (part + gap), w: part }))];
}

interface Rows { time: number; levels: readonly { price: number; total: number }[] }
/**
 * For each candle, the row prices no other candle of the same UTC day has traded at: passed through once. A day with one
 * candle has none, since there is nothing to compare with.
 */
export function singlePrints(list: readonly Rows[], size: number): Map<number, Set<number>> {
  const day = (t: number) => Math.floor(t / 86_400), key = (p: number) => Math.round(p / size);
  const seen = new Map<string, number>(), candles = new Map<number, number>();
  for (const bar of list) {
    candles.set(day(bar.time), (candles.get(day(bar.time)) ?? 0) + 1);
    for (const l of bar.levels) { const k = `${day(bar.time)}:${key(l.price)}`; seen.set(k, (seen.get(k) ?? 0) + 1); }
  }
  return new Map(list.map((bar) => [bar.time, new Set((candles.get(day(bar.time))! > 1 ? bar.levels : []).filter((l) => seen.get(`${day(bar.time)}:${key(l.price)}`) === 1).map((l) => l.price))]));
}

/** Runs of at least `least` neighbouring rows, each holding `times` the candle's average row or more: [first, last]. */
export function clusters(rows: readonly { price: number; total: number }[], size: number, times: number, least: number): [number, number][] {
  const average = rows.length ? rows.reduce((s, r) => s + r.total, 0) / rows.length : 0, out: [number, number][] = [];
  let from = -1;
  const close = (to: number) => { if (from >= 0 && to - from + 1 >= least) out.push([from, to]); from = -1; };
  rows.forEach((r, i) => {
    const big = r.total >= average * times, next = from >= 0 && Math.abs(r.price - rows[i - 1]!.price - size) < size / 2;
    if (from >= 0 && (!big || !next)) close(i - 1);
    if (big && from < 0) from = i;
  });
  close(rows.length - 1);
  return out;
}
