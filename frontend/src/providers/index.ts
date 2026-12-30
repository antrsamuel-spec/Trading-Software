/** The provider the app's market data comes from (D-196). Asked each time, so that another can take its place. */
import { binance } from "./binance";
import type { MarketProvider } from "./types";

let chosen: MarketProvider = binance;
export const market = (): MarketProvider => chosen;
export function setMarket(provider: MarketProvider = binance): void { chosen = provider; }
