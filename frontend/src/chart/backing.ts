/** What lies behind a chart's drawings (D-193): filled under volume bars, footprint cells and profiles, so that grid lines
 * stop at them instead of running through. */
import type { IChartApi } from "lightweight-charts";

import { palette, rgba } from "../theme";

/** The chart's own background; over a moving background (a see-through chart) a nearly solid patch of the panel colour. */
export function backing(chart: IChartApi): string {
  const background = chart.options().layout.background;
  const colour = "color" in background ? background.color : background.topColor;
  return colour === "transparent" ? rgba(palette.surface, 0.85) : colour;
}

/** A see-through "rgba(…)" colour as it looks on the backing, made solid. Anything else is returned unchanged. */
export function solidOn(colour: string, back: string): string {
  const top = /^rgba\((\d+), *(\d+), *(\d+), *([\d.]+)\)$/.exec(colour), hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(back), seen = /^rgba?\((\d+), *(\d+), *(\d+)/.exec(back);
  const under = hex ? [1, 2, 3].map((i) => parseInt(hex[i]!, 16)) : seen ? [1, 2, 3].map((i) => Number(seen[i])) : null;
  if (!top || !under) return colour;
  const share = Number(top[4]);
  const part = (i: number) => Math.round(Number(top[i + 1]) * share + under[i]! * (1 - share)).toString(16).padStart(2, "0");
  return `#${part(0)}${part(1)}${part(2)}`;
}
