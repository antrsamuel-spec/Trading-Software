/**
 * Sectors of the crypto market (D-124), from the exchange's own categories. A coin with several categories counts
 * once, in the first one below that fits: otherwise totals would count it twice.
 */
import type { SymbolInfo } from "../api";
import type { MarketRow } from "../live/allMarkets";

export const SECTORS: { id: string; name: string; tags: string[] }[] = [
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
  { id: "REST", name: "Other", tags: [] },
];
export const sectorOf = (s: SymbolInfo): string => SECTORS.find((x) => x.tags.some((t) => s.tags.includes(t)))?.id ?? "REST";
export const sectorName = (id: string): string => SECTORS.find((x) => x.id === id)?.name ?? "Other";

export interface Market { s: SymbolInfo; r: MarketRow }
export interface SectorRow {
  id: string; name: string; count: number; up: number;
  /** The coin in the middle: half did better, half worse. */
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
