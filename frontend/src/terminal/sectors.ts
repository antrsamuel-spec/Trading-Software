/**
 * Sectors of the crypto market (D-124), from the exchange's own categories, and of stocks, metals, energy and
 * currencies (D-145), from the app's own table. A coin with several categories counts once, in the first one below
 * that fits: otherwise totals would count it twice.
 */
import type { SymbolInfo } from "../api";
import { assetSector, classOf, CLASSES, isCoin, type MarketClass } from "../assets";
import type { MarketRow } from "../live/allMarkets";

const COIN_SECTORS: { id: string; name: string; tags: string[] }[] = [
  { id: "INDEX", name: "Indices", tags: ["Index"] },
  { id: "MEME", name: "Meme coins", tags: ["Meme"] },
  { id: "RWA", name: "Real-world assets", tags: ["RWA"] },
  { id: "AI", name: "AI", tags: ["AI"] },
  { id: "GAMES", name: "Games and NFTs", tags: ["Gaming", "NFT", "Metaverse"] },
  { id: "DEFI", name: "DeFi", tags: ["DeFi"] },
  { id: "L2", name: "Layer 2", tags: ["Layer-2"] },
  { id: "L1", name: "Layer 1", tags: ["Layer-1"] },
  { id: "PAY", name: "Payments", tags: ["Payment"] },
  { id: "INFRA", name: "Infrastructure", tags: ["Infrastructure", "Storage"] },
  { id: "POW", name: "Proof of work", tags: ["PoW"] },
  { id: "REST", name: "Other coins", tags: [] },
];
const OTHER_SECTORS: { id: string; name: string; cls: MarketClass }[] = [
  { id: "CHIPS", name: "Chips", cls: "STOCKS" }, { id: "TECH", name: "Computers and networks", cls: "STOCKS" }, { id: "SOFTWARE", name: "Software and internet", cls: "STOCKS" },
  { id: "AICO", name: "AI companies", cls: "STOCKS" }, { id: "CRYPTOCO", name: "Crypto companies", cls: "STOCKS" }, { id: "FINANCE", name: "Banks and finance", cls: "STOCKS" },
  { id: "CONSUMER", name: "Consumer", cls: "STOCKS" }, { id: "HEALTH", name: "Health", cls: "STOCKS" }, { id: "INDUSTRY", name: "Industry, energy, space", cls: "STOCKS" },
  { id: "COMPANY", name: "Other companies", cls: "STOCKS" }, { id: "PREIPO", name: "Not on an exchange yet", cls: "STOCKS" },
  { id: "ETF", name: "Funds", cls: "STOCKS" }, { id: "LEVERAGED", name: "Leveraged funds", cls: "STOCKS" },
  { id: "METALS", name: "Metals", cls: "MACRO" }, { id: "ENERGY", name: "Oil and gas", cls: "MACRO" }, { id: "RAW", name: "Other raw materials", cls: "MACRO" }, { id: "CURRENCY", name: "Currencies", cls: "MACRO" },
];
export const SECTORS: { id: string; name: string; cls: MarketClass }[] = [...COIN_SECTORS.map(({ id, name }) => ({ id, name, cls: "COINS" as const })), ...OTHER_SECTORS];
export const sectorOf = (s: SymbolInfo): string => (isCoin(s) ? COIN_SECTORS.find((x) => x.tags.some((t) => s.tags.includes(t)))?.id ?? "REST" : assetSector(s));
export const sectorName = (id: string): string => SECTORS.find((x) => x.id === id)?.name ?? "Other";

/** Other words for a class of markets or a sector. */
const WORDS: Record<string, string> = { COIN: "COINS", CRYPTO: "COINS", STOCK: "STOCKS", SHARES: "STOCKS", EQUITIES: "STOCKS", EQUITY: "STOCKS", TRADFI: "STOCKS", ETFS: "ETF", FUNDS: "ETF", COMMODITIES: "MACRO", FOREX: "CURRENCY", CURRENCIES: "CURRENCY",
  METAL: "METALS", OILGAS: "ENERGY", SEMIS: "CHIPS", CHIP: "CHIPS", BANKS: "FINANCE", LEVERAGE: "LEVERAGED", PRE: "PREIPO" };
/** "STOCKS", "CHIPS" or "AI" typed in any form: the class or the sector it names. */
export function groupNamed(word: string): string | null {
  const w = WORDS[word.toUpperCase()] ?? word.toUpperCase();
  return CLASSES.some((c) => c.id === w) || SECTORS.some((x) => x.id === w) ? w : null;
}
export const groupName = (id: string): string => CLASSES.find((c) => c.id === id)?.name ?? sectorName(id);
/** Does a market belong to this class or sector? Everything belongs to "". */
export const inGroup = (s: SymbolInfo, id: string): boolean => !id || classOf(s) === id || sectorOf(s) === id;

export interface Market { s: SymbolInfo; r: MarketRow }
export interface SectorRow {
  id: string; name: string; count: number; up: number;
  /** The market in the middle: half did better, half worse. */
  median: number;
  /** Average weighted by traded volume: large markets count more. */
  weighted: number;
  volume: number; best: Market; worst: Market;
}

const median = (v: number[]): number => { const a = [...v].sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m]! : (a[m - 1]! + a[m]!) / 2; };

export function summary(id: string, name: string, list: readonly Market[]): SectorRow | null {
  if (!list.length) return null;
  const volume = list.reduce((a, x) => a + x.r.volume, 0), byChange = [...list].sort((a, b) => b.r.change - a.r.change);
  return { id, name, count: list.length, up: list.filter((x) => x.r.change > 0).length, median: median(list.map((x) => x.r.change)),
    weighted: volume > 0 ? list.reduce((a, x) => a + x.r.change * x.r.volume, 0) / volume : 0, volume, best: byChange[0]!, worst: byChange[byChange.length - 1]! };
}
export const bySector = (markets: readonly Market[]): SectorRow[] =>
  SECTORS.flatMap((x) => summary(x.id, x.name, markets.filter((m) => sectorOf(m.s) === x.id)) ?? []);
