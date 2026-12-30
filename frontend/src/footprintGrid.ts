// Pure helpers for the footprint grid, kept apart from React so they can be tested.
import type { FootprintBar } from "./api";
import { palette, rgb } from "./theme";

export interface Cell {
  bid: number;
  ask: number;
  total: number;
  delta: number;
  isPoc: boolean;
}

export interface Grid {
  prices: number[];                      // row prices, highest first
  cells: (Cell | null)[][];              // [row][bar]; null where the bar didn't trade
  maxTotal: number;
}

/** Lay bars side by side on one shared price axis. */
export function buildGrid(bars: readonly FootprintBar[]): Grid {
  const priceSet = new Set<number>();
  for (const bar of bars) for (const level of bar.levels) priceSet.add(level.price);
  const prices = [...priceSet].sort((a, b) => b - a);
  const rowOf = new Map(prices.map((p, i) => [p, i]));
  const cells: (Cell | null)[][] = prices.map(() => bars.map(() => null));
  let maxTotal = 0;
  bars.forEach((bar, column) => {
    for (const level of bar.levels) {
      const row = rowOf.get(level.price)!;
      cells[row]![column] = {
        bid: level.bid, ask: level.ask, total: level.total, delta: level.delta, isPoc: level.price === bar.poc,
      };
      maxTotal = Math.max(maxTotal, level.total);
    }
  });
  return { prices, cells, maxTotal };
}

/** Green when buyers dominated the row, red when sellers did; stronger with more volume. */
export function cellColor(cell: Cell, maxTotal: number, strength = 1, colours: { up: string; down: string; neutral: string } = palette, balanced = 0.05): string {
  if (maxTotal <= 0 || cell.total <= 0) return "transparent";
  const weight = 0.12 + 0.55 * Math.sqrt(cell.total / maxTotal);
  const imbalance = cell.delta / cell.total; // -1 .. 1
  // Even a mild imbalance gets a visible tint; strength > 1 brightens (used on the chart).
  const alpha = (a: number) => Math.min(0.9, a * strength).toFixed(3);
  if (Math.abs(imbalance) < balanced) return `rgba(${rgb(colours.neutral)}, ${alpha(weight * 0.6)})`;
  const tint = weight * (0.35 + 0.65 * Math.abs(imbalance));
  return `rgba(${rgb(imbalance > 0 ? colours.up : colours.down)}, ${alpha(tint)})`;
}

/** Compact volume text: 0.5, 12.3, 1.2k, 3.4M. */
export function exact(value: number): string {
  return Math.abs(value) >= 1000 ? Math.round(value).toLocaleString("en-US") : String(Number(value.toFixed(3)));
}

export function compact(value: number): string {
  const v = Math.abs(value);
  if (v >= 1e9) return `${(value / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `${(value / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M`;
  if (v >= 10_000) return `${(value / 1000).toFixed(0)}k`;
  if (v >= 1_000) return `${(value / 1000).toFixed(1)}k`;
  if (v >= 100) return value.toFixed(0);
  if (v >= 10) return value.toFixed(1);
  return value.toFixed(v >= 1 ? 2 : 3).replace(/\.?0+$/, "") || "0";
}

/** Shorter volume text for narrow cells (D-139): whole numbers from 10, one decimal below, "1.2k" from 1,000. */
export function tight(value: number): string {
  const v = Math.abs(value);
  if (v >= 1_000) return compact(value);
  if (v >= 10) return value.toFixed(0);
  if (v >= 1) return value.toFixed(1).replace(/\.0$/, "");
  if (v === 0) return "0";
  return value.toFixed(v < 0.01 ? 3 : 2).replace(/^(-?)0\./, "$1.").replace(/0$/, "");
}

/** How many rows are combined on screen so that one row is at least `minPx` tall (D-139): 1, 2, 5, 10, 20, 50, ... */
export function mergeFactor(rowPx: number, minPx: number): number {
  if (!(rowPx > 0)) return 1;
  for (let k = 1; ; k *= 10) for (const m of [1, 2, 5]) if (rowPx * k * m >= minPx || k * m >= 1e6) return k * m;
}

export interface MergedBar { levels: FootprintBar["levels"]; poc: number }

/** One bar's rows combined into rows of `size` (a multiple of the original row). The point of control is recomputed
 * with the engine's rule: most volume, then closest to the middle of the candle, then the lower row (footprint.py). */
export function mergeRows(bar: FootprintBar, size: number): MergedBar {
  const rows = new Map<number, { price: number; bid: number; ask: number; unknown: number; delta: number; total: number }>();
  for (const l of bar.levels) {
    const k = Math.floor(l.price / size + 1e-9), row = rows.get(k);
    if (row) { row.bid += l.bid; row.ask += l.ask; row.unknown += l.unknown; row.delta += l.delta; row.total += l.total; }
    else rows.set(k, { ...l, price: k * size });
  }
  const levels = [...rows.values()].sort((a, b) => b.price - a.price);
  const middle = (bar.high + bar.low) / 2;
  const poc = [...levels].sort((a, b) => b.total - a.total || Math.abs(a.price + size / 2 - middle) - Math.abs(b.price + size / 2 - middle) || a.price - b.price)[0]?.price ?? bar.poc;
  return { levels, poc };
}

/** Which rows belong to a run of at least `length` marked rows that are neighbours in price (rows highest first). */
export function runs(levels: FootprintBar["levels"], size: number, marked: readonly boolean[], length: number): boolean[] {
  const out = levels.map(() => false);
  let from = 0;
  for (let i = 0; i <= levels.length; i++) {
    const joins = i > from && i < levels.length && marked[i] && marked[i - 1] && Math.round((levels[i - 1]!.price - levels[i]!.price) / size) === 1;
    if (joins) continue;
    if (i - from >= length && marked[from]) out.fill(true, from, i);
    from = i;
  }
  return out;
}

/** Diagonal imbalances (D-058) per row, rows highest first: bought ≥ 3 × sold one row lower, sold ≥ 3 × bought one row higher. */
export function imbalances(levels: FootprintBar["levels"], size: number, ratio = 3): { buy: boolean; sell: boolean }[] {
  const byRow = new Map(levels.map((l) => [Math.round(l.price / size), l]));
  const rows = [...byRow.keys()], top = Math.max(...rows), bottom = Math.min(...rows);
  return levels.map((l) => {
    const r = Math.round(l.price / size);
    return {
      buy: r !== bottom && l.ask > 0 && l.ask >= ratio * (byRow.get(r - 1)?.bid ?? 0),
      sell: r !== top && l.bid > 0 && l.bid >= ratio * (byRow.get(r + 1)?.ask ?? 0),
    };
  });
}
