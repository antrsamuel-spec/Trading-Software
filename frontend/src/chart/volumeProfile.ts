/** Volume profile (D-143): how much traded at each price, drawn as bars from the chart's left edge with the amount in every row.
 * The rows are those of the high volume nodes, joined on screen until a number fits, as in the footprint (D-139). */
import { compact } from "../footprintGrid";
import { fonts, palette, rgba } from "../theme";

/** Volume per price row: row k covers [first + k, first + k + 1) × step. */
export interface Profile { first: number; step: number; volume: number[] }
/** One row as drawn. `area`: inside the value area. `tag`: point of control, value area high or low. */
export interface ProfileRow { from: number; to: number; volume: number; share: number; area: boolean; tag: "" | "POC" | "VAH" | "VAL" }

/** Share of the volume that makes the value area, and the smallest height of a row that carries a number. */
const VALUE_AREA = 0.7, NUMBER_HEIGHT = 13;

/** Joins `by` neighbouring rows (at round prices) and finds the point of control and the value area among the joined rows. */
export function profileRows(p: Profile, by: number): ProfileRow[] {
  const start = Math.floor(p.first / by), rows: ProfileRow[] = [], total = p.volume.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return [];
  p.volume.forEach((v, k) => {
    const n = Math.floor((p.first + k) / by) - start;
    while (rows.length <= n) rows.push({ from: (start + rows.length) * by * p.step, to: (start + rows.length + 1) * by * p.step, volume: 0, share: 0, area: false, tag: "" });
    rows[n]!.volume += v;
  });
  for (const r of rows) r.share = r.volume / total;
  // From the point of control outwards, always towards the busier neighbour, until 70 % of the volume is inside.
  const poc = rows.reduce((best, r, i) => (r.volume > rows[best]!.volume ? i : best), 0);
  let low = poc, high = poc, inside = rows[poc]!.volume;
  while (inside < VALUE_AREA * total && (low > 0 || high < rows.length - 1)) {
    const down = rows[low - 1]?.volume ?? -1, up = rows[high + 1]?.volume ?? -1;
    if (up >= down) inside += rows[++high]!.volume; else inside += rows[--low]!.volume;
  }
  for (let i = low; i <= high; i++) rows[i]!.area = true;
  rows[high]!.tag = "VAH"; rows[low]!.tag = "VAL"; rows[poc]!.tag = "POC";
  return rows;
}

/** How many rows to join so that a row of `height` pixels grows tall enough for a number: 1, 2, 5, 10, 20 ... */
export function joined(height: number): number {
  for (let ten = 1; ten < 1e6; ten *= 10) for (const m of [1, 2, 5]) if (m * ten * height >= NUMBER_HEIGHT) return m * ten;
  return 1e6;
}

type Y = (price: number) => number | null;
interface Paint { ctx: CanvasRenderingContext2D; width: number; height: number; hr: number; vr: number }

/** The bars, behind the candles. `width` is the longest bar's share of the chart; `busy` says whether a price lies in a high volume node. */
export function drawBars({ ctx, width, hr, vr }: Paint, rows: readonly ProfileRow[], y: Y, share: number, busy: (price: number) => boolean): void {
  const most = Math.max(...rows.map((r) => r.volume)), long = Math.min(width * share, 420 * hr);
  for (const r of rows) {
    const top = y(r.to), floor = y(r.from);
    if (top === null || floor === null || r.volume <= 0) continue;
    const y0 = Math.round(top * vr), h = Math.max(1, Math.round(floor * vr) - y0 - Math.max(1, Math.round(vr)));
    ctx.fillStyle = r.tag === "POC" ? rgba(palette.accent, 0.75) : busy((r.from + r.to) / 2) ? rgba(palette.accent, 0.5) : rgba(palette.muted, r.area ? 0.38 : 0.2);
    ctx.fillRect(0, y0, Math.max(1, Math.round(long * (r.volume / most))), h);
  }
}

/** The amounts, above the candles so that they stay readable; rows under the readout stay without one. */
export function drawAmounts({ ctx, height, hr, vr }: Paint, rows: readonly ProfileRow[], y: Y, clear: number): void {
  ctx.font = `500 ${Math.round(9.5 * vr)}px ${fonts.mono}`;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  for (const r of rows) {
    const top = y(r.to), floor = y(r.from);
    if (top === null || floor === null || r.volume <= 0 || floor - top < NUMBER_HEIGHT - 2) continue;
    const middle = (top + floor) / 2;
    if (middle < clear || (middle + 6) * vr > height) continue;
    const text = `${compact(r.volume)}${r.tag && ` ${r.tag}`}`, x = 4 * hr, w = ctx.measureText(text).width;
    ctx.fillStyle = rgba(palette.surface, 0.6);
    ctx.fillRect(x - 2 * hr, (middle - 5.5) * vr, w + 4 * hr, 11 * vr);
    ctx.fillStyle = r.area ? palette.text : palette.muted;
    ctx.fillText(text, x, middle * vr);
  }
}
