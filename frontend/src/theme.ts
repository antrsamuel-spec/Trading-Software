/**
 * One palette for the whole interface (D-084): very dark, with Binance-style yellow/orange accents.
 * The same values are CSS variables in styles.css (:root). Canvas charts cannot read CSS
 * variables, so they import these constants. Change a colour here AND in styles.css.
 */
export const palette = {
  bg: "#07080a",          // app background, near black
  surface: "#0c0d10",     // panels, chart background
  raised: "#121318",      // inputs, hovered rows
  border: "#1b1d23",
  borderStrong: "#2a2d35",
  grid: "#121419",        // chart grid lines: barely visible
  text: "#e8e4da",        // warm white, used sparingly
  muted: "#7f838c",
  faint: "#4a4e57",
  accent: "#f0b90b",      // Binance yellow: the one highlight colour
  orange: "#f7931a",      // secondary accent (cumulative lines, second series)
  up: "#0ecb81",          // gains, buyers
  down: "#f6465d",        // losses, sellers
  neutral: "#8a8d94",
} as const;

export const fonts = {
  ui: '"Space Grotesk Variable", "Segoe UI", system-ui, sans-serif',
  mono: '"JetBrains Mono Variable", ui-monospace, "Cascadia Mono", Consolas, monospace',
};

/** "#0ecb81" -> "14, 203, 129" */
export function rgb(hex: string): string {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(", ");
}

export function rgba(hex: string, alpha: number): string {
  return `rgba(${rgb(hex)}, ${Number(alpha.toFixed(3))})`;
}

/** Shared lightweight-charts options so every chart looks the same. */
export const chartLayout = {
  layout: {
    background: { color: palette.surface },
    textColor: palette.muted,
    fontFamily: fonts.mono,
    fontSize: 11,
    panes: { separatorColor: palette.border },
    attributionLogo: true,
  },
  grid: { vertLines: { color: palette.grid }, horzLines: { color: palette.grid } },
  rightPriceScale: { borderColor: palette.border },
};

export const crosshairColors = {
  vertLine: { color: rgba(palette.accent, 0.35), labelBackgroundColor: palette.raised },
  horzLine: { color: rgba(palette.accent, 0.35), labelBackgroundColor: palette.raised },
};
