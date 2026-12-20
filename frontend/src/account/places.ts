/** The three places of the app (D-138) and which tabs belong to each. Legal and Appearance are reachable from all of them. */
export type Place = "terminal" | "chart" | "academy";
export const PLACES: { id: Place; label: string; text: string }[] = [
  { id: "terminal", label: "Terminal", text: "Live panels for every market, news, and the tools to build and test strategies." },
  { id: "chart", label: "Charts", text: "Candles, footprint, orderbook and heatmap, with indicators and drawing tools." },
  { id: "academy", label: "Academy", text: "Lessons, exercises and tests, from the first candle to your own strategy." },
];
const SHARED = ["legal", "appearance"];

export function placeOf(tab: string): Place | null {
  return SHARED.includes(tab) ? null : tab === "chart" || tab === "academy" ? tab : "terminal";
}
/** Is this tab offered while you are in `place`? On the way from the start page to a legal text there is no place yet. */
export const belongs = (tab: string, place: Place | null): boolean => SHARED.includes(tab) || (place !== null && placeOf(tab) === place);
