/** Thin line icons of the drawing bar (inline SVG, drawn for this app, no icon library). */
import type { ReactNode } from "react";

import type { Tool } from "../chart/drawTools";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
  );
}
const End = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r="1.8" />;

export const TOOL_ICONS: Record<Tool, ReactNode> = {
  none: <Icon><path d="M6 3.5 18 13l-5.2.9 3 5.6-2.1 1.1-3-5.7L6 18.5z" /></Icon>,
  trend: <Icon><path d="M6.3 17.7 17.7 6.3" /><End x={5} y={19} /><End x={19} y={5} /></Icon>,
  tray: <Icon><path d="m6.3 17.7 15-15" /><End x={5} y={19} /><End x={13} y={11} /></Icon>,
  extended: <Icon><path d="M2.5 21.5 21.5 2.5" /><End x={8.5} y={15.5} /><End x={15.5} y={8.5} /></Icon>,
  arrow: <Icon><path d="M5 19 19 5M11 5h8v8" /></Icon>,
  hline: <Icon><path d="M3 12h7.2M13.8 12H21" /><End x={12} y={12} /></Icon>,
  ray: <Icon><End x={5} y={12} /><path d="M6.8 12H21" /></Icon>,
  frvp: <Icon><path d="M4 3v18M4 6h7M4 10h13M4 14h16M4 18h9" /></Icon>,
  avwap: <Icon><path d="M4 18c4-1 5-8 9-8s4-2 7-4" /><circle cx="4" cy="18" r="1.6" /></Icon>,
  avwapbands: <Icon><path d="M4 18c4-1 5-8 9-8s4-2 7-4" /><path d="M5 13c3-1 4-7 8-7s4-1 6-3M7 21c3-1 4-6 8-6s3-2 5-3" opacity=".5" /><circle cx="4" cy="18" r="1.6" /></Icon>,
  vline: <Icon><path d="M12 3v7.2M12 13.8V21" /><End x={12} y={12} /></Icon>,
  cross: <Icon><path d="M12 3v18M3 12h18" /></Icon>,
  channel: <Icon><path d="M3.5 14.5 15 4M9 20 20.5 9.5" /><path d="m6.5 17 11.3-10.3" strokeDasharray="1.5 2.5" /></Icon>,
  fib: <Icon><path d="M4 5h16M4 9.5h16M4 14h16M4 19h16" /><End x={4.5} y={19} /><End x={19.5} y={5} /></Icon>,
  fibext: <Icon><path d="m3 18 5-9 4 5M12 14h9M12 9h9M12 4h9" /></Icon>,
  pitchfork: <Icon><path d="m3 19 18-9M8.5 8 20 2.5M12.5 20 22 15.5M8.5 8l4 12" /></Icon>,
  box: <Icon><rect x="4" y="6.5" width="16" height="11" rx="0.5" /></Icon>,
  ellipse: <Icon><ellipse cx="12" cy="12" rx="9" ry="6" /></Icon>,
  triangle: <Icon><path d="M12 5 20.5 19h-17z" /></Icon>,
  brush: <Icon><path d="M20 4c-5 2-9 6-10.5 9.5l2 2C15 14 18 9 20 4z" /><path d="M9 14c-3 0-2.5 4-6 5 3 2 8 1 8-3" /></Icon>,
  highlighter: <Icon><path d="m8 13 8-9 4 4-9 8H8zM8 16l-3 3h5l1-3" /><path d="M13 21h8" /></Icon>,
  text: <Icon><path d="M5 7.500V5h14v2.500M12 5v14M9.5 19h5" /></Icon>,
  note: <Icon><path d="M4 4h16v11h-9l-5 5v-5H4zM8 8h8M8 11h5" /></Icon>,
  pricelabel: <Icon><path d="M4 6h16v8h-9l-4 5v-5H4z" /><path d="M14.5 8.500h-4a1.2 1.2 0 0 0 0 1.500h3a1 1 0 0 1 0 1.800h-4" /></Icon>,
  arrowup: <Icon><path d="m12 4 7 8h-4v8H9v-8H5z" /></Icon>,
  arrowdown: <Icon><path d="m12 20 7-8h-4V4H9v8H5z" /></Icon>,
  flag: <Icon><path d="M6 21V4l12 4-12 4.5" /></Icon>,
  measure: <Icon><path d="m3.5 16 12.5-12.5 4.5 4.500L8 20.500zM7 12.500l2 2M10 9.500l2 2M13 6.500l2 2" /></Icon>,
  pricerange: <Icon><path d="M5 4h14M5 20h14M12 7v10M9.5 9.5 12 7l2.5 2.500M9.5 14.5 12 17l2.5-2.5" /></Icon>,
  daterange: <Icon><path d="M4 5v14M20 5v14M7 12h10M9.5 9.5 7 12l2.5 2.500M14.5 9.5 17 12l-2.5 2.5" /></Icon>,
  long: <Icon><rect x="4" y="4" width="16" height="10" /><path d="M4 14v5h16v-5M12 11.500V7M9.8 9 12 7l2.2 2" /></Icon>,
  short: <Icon><rect x="4" y="10" width="16" height="10" /><path d="M4 10V5h16v5M12 12.500V17M9.8 15l2.2 2 2.2-2" /></Icon>,
  alarm: <Icon><path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.8 1.800H4.200z" /><path d="M10 20.500a2 2 0 0 0 4 0" /></Icon>,
  erase: <Icon><path d="m4.5 15.5 9-9 6 6-7 7H8z" /><path d="m9.5 10.5 6 6M13 19.500h7" /></Icon>,
};

export const TRASH = <Icon><path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.5 11v5.500M13.5 11v5.5" /></Icon>;
export const UNDO = <Icon><path d="M8 5 4 9l4 4" /><path d="M4 9h10a5 5 0 0 1 0 10h-4" /></Icon>;
/** Customise: a grid of tools with a plus. */
export const CUSTOMISE = <Icon><rect x="4" y="4" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
  <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" /><path d="M16.75 13.500V20M13.5 16.75H20" /></Icon>;
export const COPY = <Icon><rect x="8.5" y="8.5" width="11" height="11" rx="1.5" /><path d="M15.5 8.500v-3a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3" /></Icon>;
export const LOCK = <Icon><rect x="5" y="11" width="14" height="9" rx="1.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Icon>;
export const UNLOCK = <Icon><rect x="5" y="11" width="14" height="9" rx="1.5" /><path d="M8 11V8a4 4 0 0 1 7.5-2" /></Icon>;
export const PIN = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.900L3.5 9.700l5.9-.8z" /></svg>
);
export const GRIP = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
    {[8, 12, 16].flatMap((y) => [9, 15].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.4" />))}
  </svg>
);
