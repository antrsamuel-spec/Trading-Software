/**
 * Ticker search (D-095): matches what the user types against the ticker, the name and the category, and suggests
 * related markets. Since D-145 also stocks, funds, metals, energy and currencies. Pure functions, tested without a browser.
 */
import type { SymbolInfo } from "./api";
import { ALIASES, ASSET_TICKERS, assetOf, isCoin } from "./assets";
import { groupName, inGroup, sectorOf } from "./terminal/sectors";

/** Coin names, most widely followed first (the order also ranks suggestions). Missing coins still match by ticker. */
export const COIN_NAMES: [string, string][] = [
  ["BTC", "Bitcoin"], ["ETH", "Ethereum"], ["XRP", "XRP Ripple"], ["BNB", "BNB"], ["SOL", "Solana"], ["DOGE", "Dogecoin"],
  ["TRX", "Tron"], ["ADA", "Cardano"], ["LINK", "Chainlink"], ["AVAX", "Avalanche"], ["SUI", "Sui"], ["XLM", "Stellar"],
  ["BCH", "Bitcoin Cash"], ["TON", "Toncoin"], ["HBAR", "Hedera"], ["LTC", "Litecoin"], ["DOT", "Polkadot"], ["SHIB", "Shiba Inu"],
  ["1000SHIB", "Shiba Inu"], ["XMR", "Monero"], ["UNI", "Uniswap"], ["PEPE", "Pepe"], ["1000PEPE", "Pepe"], ["AAVE", "Aave"],
  ["NEAR", "Near Protocol"], ["APT", "Aptos"], ["ETC", "Ethereum Classic"], ["ICP", "Internet Computer"], ["TAO", "Bittensor"],
  ["ONDO", "Ondo"], ["POL", "Polygon"], ["ARB", "Arbitrum"], ["OP", "Optimism"], ["KAS", "Kaspa"], ["ATOM", "Cosmos"],
  ["FIL", "Filecoin"], ["RENDER", "Render"], ["ENA", "Ethena"], ["VET", "VeChain"], ["ALGO", "Algorand"], ["WLD", "Worldcoin"],
  ["SEI", "Sei"], ["INJ", "Injective"], ["TIA", "Celestia"], ["STX", "Stacks"], ["IMX", "Immutable"], ["FET", "Fetch.ai Artificial Superintelligence"],
  ["BONK", "Bonk"], ["1000BONK", "Bonk"], ["WIF", "dogwifhat"], ["FLOKI", "Floki"], ["1000FLOKI", "Floki"], ["GRT", "The Graph"],
  ["JUP", "Jupiter"], ["PYTH", "Pyth Network"], ["LDO", "Lido DAO"], ["CRV", "Curve"], ["MKR", "Maker"], ["SKY", "Sky"],
  ["THETA", "Theta Network"], ["QNT", "Quant"], ["SAND", "The Sandbox"], ["MANA", "Decentraland"], ["AXS", "Axie Infinity"],
  ["GALA", "Gala"], ["APE", "ApeCoin"], ["CHZ", "Chiliz"], ["EOS", "EOS"], ["XTZ", "Tezos"], ["FLOW", "Flow"], ["EGLD", "MultiversX"],
  ["NEO", "Neo"], ["IOTA", "IOTA"], ["ZEC", "Zcash"], ["DASH", "Dash"], ["KAVA", "Kava"], ["RUNE", "THORChain"], ["SNX", "Synthetix"],
  ["COMP", "Compound"], ["1INCH", "1inch"], ["SUSHI", "SushiSwap"], ["DYDX", "dYdX"], ["GMX", "GMX"], ["PENDLE", "Pendle"],
  ["ENS", "Ethereum Name Service"], ["STRK", "Starknet"], ["ZK", "ZKsync"], ["MANTA", "Manta Network"], ["BLUR", "Blur"],
  ["JTO", "Jito"], ["W", "Wormhole"], ["ETHFI", "ether.fi"], ["EIGEN", "EigenLayer"], ["ORDI", "Ordinals ORDI"], ["1000SATS", "SATS Ordinals"],
  ["NOT", "Notcoin"], ["PEOPLE", "ConstitutionDAO"], ["MEME", "Memecoin"], ["BOME", "Book of Meme"], ["POPCAT", "Popcat"],
  ["TRUMP", "Official Trump"], ["VIRTUAL", "Virtuals Protocol"], ["AI16Z", "ai16z"], ["HYPE", "Hyperliquid"], ["KAIA", "Kaia"],
  ["MOVE", "Movement"], ["ME", "Magic Eden"], ["PENGU", "Pudgy Penguins"], ["S", "Sonic"], ["BERA", "Berachain"], ["IP", "Story"],
  ["ZRO", "LayerZero"], ["AR", "Arweave"], ["ROSE", "Oasis"], ["ONE", "Harmony"], ["ZIL", "Zilliqa"], ["CELO", "Celo"],
  ["MINA", "Mina"], ["KSM", "Kusama"], ["LRC", "Loopring"], ["ANKR", "Ankr"], ["BAT", "Basic Attention Token"], ["ENJ", "Enjin Coin"],
  ["CFX", "Conflux"], ["ACH", "Alchemy Pay"], ["XAI", "Xai"], ["ARKM", "Arkham"], ["CYBER", "Cyber"], ["ID", "Space ID"],
  ["LPT", "Livepeer"], ["OCEAN", "Ocean Protocol"], ["AGIX", "SingularityNET"], ["RLC", "iExec"], ["YFI", "yearn.finance"],
  ["BAL", "Balancer"], ["UMA", "UMA"], ["BAND", "Band Protocol"], ["API3", "API3"], ["TRB", "Tellor"], ["SSV", "SSV Network"],
  ["RPL", "Rocket Pool"], ["FXS", "Frax Share"], ["CAKE", "PancakeSwap"], ["ASTR", "Astar"], ["GLMR", "Moonbeam"], ["SXP", "Solar"],
  ["HOT", "Holo"], ["RVN", "Ravencoin"], ["ICX", "ICON"], ["ONT", "Ontology"], ["QTUM", "Qtum"], ["WAVES", "Waves"], ["ZEN", "Horizen"],
];

const NAME = new Map(COIN_NAMES);
const RANK = new Map(COIN_NAMES.map(([t], i) => [t, i]));
/** The best known markets that are not coins, between the large coins and the small ones. */
const KNOWN = ["XAU", "NVDA", "TSLA", "SPY", "QQQ", "AAPL", "MSFT", "XAG", "CL", "MSTR", "COIN", "GOOGL", "AMZN", "META", "AMD", "PLTR", "BZ", "EURUSD", "NATGAS"];
const ASSET_RANK = new Map([...KNOWN, ...ASSET_TICKERS.filter((t) => !KNOWN.includes(t))].map((t, i) => [t, i < KNOWN.length ? 20 + i / 100 : 300 + i]));
/** Categories too broad to make coins "related". */
const BROAD = new Set(["Alpha", "Crypto", "Pre-Market", "Index"]);

/** The name of a coin, a company, a fund, a metal ... */
export function coinName(s: SymbolInfo): string {
  if (!isCoin(s)) return assetOf(s)?.name ?? s.base_asset ?? s.symbol;
  const name = NAME.get(s.symbol) ?? NAME.get(s.base_asset ?? "") ?? s.base_asset ?? s.symbol;
  return s.expires ? `${name}, ends ${endDay(s.expires)}` : name;
}
const endDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const strip = (t: string) => t.replace(/^1000+/, "").replace(/^1M/, "");
const rank = (s: SymbolInfo) => (isCoin(s) ? RANK.get(s.symbol) ?? RANK.get(strip(s.symbol)) : ASSET_RANK.get(s.base_asset ?? s.symbol)) ?? 10_000;
/** The ticker an everyday word stands for: "gold" is XAU. */
const meant = (text: string): string | undefined => ALIASES[text.trim().toUpperCase().replace(/\s+/g, "")];

function isSubsequence(q: string, text: string): boolean {
  let i = 0;
  for (const ch of text) if (ch === q[i]) i++;
  return i === q.length;
}

/** How well `q` matches a symbol; 0 = not at all. */
export function score(s: SymbolInfo, q: string): number {
  const query = q.trim().toLowerCase();
  if (!query) return 0;
  const ticker = s.symbol.toLowerCase();
  const plain = strip(s.symbol).toLowerCase();
  const name = coinName(s).toLowerCase();
  const words = name.split(/[\s.()-]+/);
  if (ticker === query || plain === query) return 100;
  if (!isCoin(s) && meant(query) === (s.base_asset ?? s.symbol)) return 98;
  if (name === query) return 96;
  if (plain.startsWith(query) || ticker.startsWith(query)) return 80 - Math.min(20, plain.length - query.length);
  if (words.some((w) => w.startsWith(query))) return 70;
  if (name.startsWith(query)) return 68;
  if (query.length >= 2 && (plain.includes(query) || name.includes(query))) return 45;
  if (s.tags.some((t) => t.toLowerCase() === query)) return 40;
  if (query.length >= 3 && isSubsequence(query, plain)) return 20;
  return 0;
}

export interface Suggestions {
  matches: SymbolInfo[];
  related: SymbolInfo[];
  relatedBy: string[];
}

/** What to show for a query: best matches, then coins related by category to the best match. */
export function suggest(symbols: SymbolInfo[], query: string, limit = 8): Suggestions {
  const q = query.trim();
  if (q.toLowerCase().startsWith("cat:")) {
    const tag = q.slice(4).toLowerCase(), group = GROUPS.find((g) => groupName(g).toLowerCase() === tag);
    const inTag = symbols.filter((s) => (group ? inGroup(s, group) : s.tags.some((t) => t.toLowerCase() === tag))).sort((a, b) => rank(a) - rank(b) || a.symbol.localeCompare(b.symbol));
    return { matches: inTag.slice(0, 60), related: [], relatedBy: [] };
  }
  if (!q) {
    return { matches: [...symbols].sort((a, b) => rank(a) - rank(b) || a.symbol.localeCompare(b.symbol)).slice(0, limit), related: [], relatedBy: [] };
  }
  const scored = symbols.map((s) => ({ s, v: score(s, q) })).filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v || rank(a.s) - rank(b.s) || a.s.symbol.localeCompare(b.s.symbol));
  const matches = scored.slice(0, limit).map((x) => x.s);
  const top = matches[0];
  if (!top) return { matches, related: [], relatedBy: [] };
  const shown = new Set(matches.map((m) => m.symbol));
  if (!isCoin(top)) {
    // What a leveraged fund follows and the funds that follow a stock come first, then the same sector.
    const mine = top.base_asset ?? top.symbol, sector = sectorOf(top);
    const near = (s: SymbolInfo) => (assetOf(top)?.of === (s.base_asset ?? s.symbol) || assetOf(s)?.of === mine ? 0 : sectorOf(s) === sector ? 1 : 2);
    const others = symbols.filter((s) => !isCoin(s) && !shown.has(s.symbol) && near(s) < 2).sort((a, b) => near(a) - near(b) || rank(a) - rank(b));
    return { matches, related: others.slice(0, 6), relatedBy: [groupName(sector)] };
  }
  const tags = top.tags.filter((t) => !BROAD.has(t));
  const related = symbols
    .filter((s) => !shown.has(s.symbol))
    .map((s) => ({ s, shared: s.tags.filter((t) => tags.includes(t)).length }))
    .filter((x) => x.shared > 0)
    .sort((a, b) => b.shared - a.shared || rank(a.s) - rank(b.s) || a.s.symbol.localeCompare(b.s.symbol))
    .slice(0, 6)
    .map((x) => x.s);
  return { matches, related, relatedBy: tags };
}

/** Sectors offered as buttons in the search, before the categories of the coins. */
const GROUPS = ["STOCKS", "ETF", "LEVERAGED", "METALS", "ENERGY", "CURRENCY", "CHIPS", "AICO", "CRYPTOCO"];
export const groupsOf = (symbols: SymbolInfo[]): string[] => GROUPS.filter((g) => symbols.some((s) => inGroup(s, g))).map(groupName);

/** Categories that actually group coins, largest first. */
export function categories(symbols: SymbolInfo[]): string[] {
  const count = new Map<string, number>();
  for (const s of symbols) for (const t of s.tags) if (!BROAD.has(t)) count.set(t, (count.get(t) ?? 0) + 1);
  return [...count.entries()].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).map(([t]) => t);
}

/** The exact ticker a typed text names, if any (Enter or leaving the box selects it). */
export function exactTicker(symbols: SymbolInfo[], text: string): SymbolInfo | undefined {
  const t = text.trim().toLowerCase(), other = meant(text);
  return symbols.find((s) => s.symbol.toLowerCase() === t) ?? symbols.find((s) => strip(s.symbol).toLowerCase() === t)
    ?? (other ? symbols.find((s) => !isCoin(s) && (s.base_asset ?? s.symbol) === other) : undefined);
}
