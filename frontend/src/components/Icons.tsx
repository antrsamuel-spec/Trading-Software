/** Thin line icons for the navigation ribbon (inline SVG, no icon library). */
import type { ReactNode } from "react";

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const ICONS: Record<string, ReactNode> = {
  start: <Svg><path d="M4 11 12 4.5 20 11" /><path d="M6 9.8V19.5h12V9.8" /><path d="M10 19.5v-5h4v5" /></Svg>,
  terminal: <Svg><rect x="3" y="4.5" width="18" height="15" rx="1.5" /><path d="m7 9.5 3 2.5-3 2.5M12.5 15H17" /></Svg>,
  chart: <Svg><path d="M7 4v16M17 4v16" /><rect x="5" y="8" width="4" height="7" rx="0.5" /><rect x="15" y="6" width="4" height="9" rx="0.5" /></Svg>,
  news: <Svg><rect x="4" y="5.5" width="16" height="14.5" rx="1.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /><path d="M12 12.5v3l2 1" /></Svg>,
  research: <Svg><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /><path d="M8.5 12.5l1.8-2 1.6 1.4 2-2.4" /></Svg>,
  builder: <Svg><rect x="4" y="4" width="7" height="7" rx="1" /><rect x="13" y="4" width="7" height="7" rx="1" /><rect x="4" y="13" width="7" height="7" rx="1" /><path d="M16.5 14v6M13.5 17h6" /></Svg>,
  backtest: <Svg><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4h4" /><path d="M12 8v4l3 2" /></Svg>,
  optimize: <Svg><path d="M5 6h9M18 6h1M5 12h3M12 12h7M5 18h11M20 18h-1" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></Svg>,
  robustness: <Svg><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /><path d="m9 12 2 2 4-4" /></Svg>,
  portfolio: <Svg><path d="M12 3a9 9 0 1 0 9 9h-9z" /><path d="M15 3.5A9 9 0 0 1 20.5 9H15z" /></Svg>,
  legal: <Svg><path d="M12 3.5v16.5M8 20h8M4.5 7h15" /><path d="M4.5 7 2 13M4.5 7 7 13M19.5 7 17 13M19.5 7 22 13" /><path d="M2 13a2.5 2.5 0 0 0 5 0zM17 13a2.5 2.5 0 0 0 5 0z" /></Svg>,
  academy: <Svg><path d="M2.5 9.2 12 4.6l9.5 4.6L12 13.8z" /><path d="M6.6 11.6v4.2c0 1.5 2.4 3 5.4 3s5.4-1.5 5.4-3v-4.2" /><path d="M21.5 9.2v5.6" /><circle cx="21.5" cy="15.6" r="0.9" /></Svg>,
  appearance: <Svg><circle cx="12" cy="12" r="3" /><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" /></Svg>,
};

/** The Academy's cap at any size (Learn links, guide card). */
export function CapIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 9.2 12 4.6l9.5 4.6L12 13.8z" /><path d="M6.6 11.6v4.2c0 1.5 2.4 3 5.4 3s5.4-1.5 5.4-3v-4.2" /><path d="M21.5 9.2v5.6" />
    </svg>
  );
}

/** The brand mark (D-091): three rising candlesticks in a rounded square, drawn in the accent colour. */
export function BrandMark() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" strokeWidth="1.5" />
      <path d="M7.5 11.5v7M12 8.5v7.5M16.5 5.5v7.5" strokeWidth="1.2" />
      <rect x="6.2" y="13" width="2.6" height="3.6" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="10.7" y="10" width="2.6" height="4.4" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="15.2" y="7" width="2.6" height="4.8" rx="0.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Scales of justice: the Legal tab. */
export function ScalesIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5v16.5M8 20h8M4.5 7h15" /><circle cx="12" cy="3.5" r="0.6" />
      <path d="M4.5 7 2 13M4.5 7 7 13M19.5 7 17 13M19.5 7 22 13" />
      <path d="M2 13a2.5 2.5 0 0 0 5 0zM17 13a2.5 2.5 0 0 0 5 0z" />
    </svg>
  );
}
