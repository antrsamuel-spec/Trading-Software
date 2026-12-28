/** Ready-made arrangements of panels (D-144): one choice in "View" opens a whole desk. All panels share their market. */
import { isAsset } from "../assets";
import { hasOptions } from "../options/chain";

export interface Desk { id: string; name: string; about: string; layout: string; pages: [fn: string, arg?: string][]; /** Only coins with options make sense here. */ options?: boolean; /** Opens with a stock. */ stocks?: boolean }
export const DESKS: Desk[] = [
  { id: "overview", name: "Overview", about: "Your list, a chart, the news and what comes next", layout: "4", pages: [["W"], ["GP", "15M"], ["N"], ["ECO"]] },
  { id: "chart", name: "Day trading", about: "A large chart with the order book and the trades beside it", layout: "3l", pages: [["GP", "5M"], ["MDM"], ["QR"]] },
  { id: "stocks", name: "Stocks", about: "Strength of the sectors, the busiest stocks, what they did while the exchange was closed, and a chart", layout: "4", pages: [["PERF", "STOCKS SECTORS"], ["W", "STOCKS"], ["NITE"], ["GP", "30M"]], stocks: true },
  { id: "edge", name: "Looking for an edge", about: "Hours and weekdays, who moves first, times that looked like this one, and markets that belong together", layout: "4", pages: [["SEAS"], ["LEAD"], ["LIKE"], ["PAIR"]] },
  { id: "options", name: "Options", about: "Gamma field, levels by strike, who pays for what, and the state of the market", layout: "4", pages: [["GXF"], ["GEX"], ["FLOW"], ["RGM"]], options: true },
  { id: "volatility", name: "Volatility", about: "The surface, its history, the option chain and the what-if map", layout: "4", pages: [["OVDV"], ["GV"], ["OMON"], ["GRK"]], options: true },
  { id: "economy", name: "Economy", about: "Yields, the Fed's way, the US figures and the calendar", layout: "4", pages: [["GC"], ["WIRP"], ["ECST"], ["ECO"]] },
  { id: "world", name: "World", about: "The globe, the straits, and US oil and gas", layout: "3l", pages: [["GLOB"], ["SHIP"], ["ENRG"]] },
];
export const marketFor = (d: Desk, symbol: string): string => (d.options && !hasOptions(symbol) ? "BTC" : d.stocks && !isAsset(symbol) ? "NVDA" : symbol);
