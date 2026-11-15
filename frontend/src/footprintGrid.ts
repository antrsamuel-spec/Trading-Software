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
export function cellColor(cell: Cell, maxTotal: number, strength = 1): string {
  if (maxTotal <= 0 || cell.total <= 0) return "transparent";
  const weight = 0.12 + 0.55 * Math.sqrt(cell.total / maxTotal);
  const imbalance = cell.delta / cell.total; // -1 .. 1
  // Even a mild imbalance gets a visible tint; strength > 1 brightens (used on the chart).
  const alpha = (a: number) => Math.min(0.9, a * strength).toFixed(3);
  if (Math.abs(imbalance) < 0.05) return `rgba(${rgb(palette.neutral)}, ${alpha(weight * 0.6)})`;
  const tint = weight * (0.35 + 0.65 * Math.abs(imbalance));
  return `rgba(${rgb(imbalance > 0 ? palette.up : palette.down)}, ${alpha(tint)})`;
}

/** Compact volume text: 0.5, 12.3, 1.2k. */
export function compact(value: number): string {
  const v = Math.abs(value);
  if (v >= 10_000) return `${(value / 1000).toFixed(0)}k`;
  if (v >= 1_000) return `${(value / 1000).toFixed(1)}k`;
  if (v >= 100) return value.toFixed(0);
  if (v >= 10) return value.toFixed(1);
  return value.toFixed(v >= 1 ? 2 : 3).replace(/\.?0+$/, "") || "0";
}
