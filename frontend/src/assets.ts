/**
 * What the contracts on stocks, funds, metals, energy and currencies follow (D-145): a readable name, a sector and,
 * for funds that multiply a daily move, what they follow and how many times. Names from Nasdaq's symbol directory
 * and the exchanges; a contract that is not listed here still works, with its ticker as its name.
 */
import type { SymbolInfo } from "./api";

export type MarketClass = "COINS" | "STOCKS" | "MACRO";
export const CLASSES: { id: MarketClass; name: string; one: string }[] = [
  { id: "COINS", name: "Coins", one: "coin" },
  { id: "STOCKS", name: "Stocks and funds", one: "stock or fund" },
  { id: "MACRO", name: "Metals, energy, currencies", one: "market" },
];

/** Name, sector, and for leveraged funds what they follow and how many times its daily move. */
type Row = [ticker: string, name: string, of?: string, times?: number];
const TABLE: Record<string, Row[]> = {
  CHIPS: [["NVDA", "Nvidia"], ["MU", "Micron"], ["SNDK", "Sandisk"], ["INTC", "Intel"], ["AMD", "AMD Advanced Micro Devices"], ["AVGO", "Broadcom"], ["MRVL", "Marvell"], ["TSM", "TSMC Taiwan Semiconductor (New York)"],
    ["ARM", "Arm Holdings"], ["QCOM", "Qualcomm"], ["ASML", "ASML"], ["AMAT", "Applied Materials"], ["LRCX", "Lam Research"], ["KLAC", "KLA"], ["TER", "Teradyne"], ["TXN", "Texas Instruments"], ["STM", "STMicroelectronics"],
    ["ALAB", "Astera Labs"], ["CRDO", "Credo Technology"], ["CBRS", "Cerebras Systems"], ["WDC", "Western Digital"], ["AXTI", "AXT"], ["SKHY", "SK hynix (New York)"], ["SKHYNIX", "SK hynix (Seoul)"], ["SAMSUNG", "Samsung Electronics"],
    ["SAMSUNGEM", "Samsung Electro-Mechanics"], ["HANMI", "Hanmi Semiconductor"], ["TSMC", "TSMC Taiwan Semiconductor (Taipei)"], ["MEDIATEK", "MediaTek"], ["ASE", "ASE Technology"], ["CXMT", "CXMT ChangXin Memory"], ["GIGADEV", "GigaDevice"],
    ["SNPS", "Synopsys"], ["PENG", "Penguin Solutions"]],
  TECH: [["AAPL", "Apple"], ["DELL", "Dell"], ["SMCI", "Super Micro Computer"], ["HPE", "Hewlett Packard Enterprise"], ["CSCO", "Cisco"], ["ANET", "Arista Networks"], ["CIEN", "Ciena"], ["NOK", "Nokia"], ["GLW", "Corning"],
    ["LITE", "Lumentum"], ["COHR", "Coherent"], ["AAOI", "Applied Optoelectronics"], ["ZHONGJI", "Zhongji Innolight"], ["FLEX", "Flex"], ["GPRO", "GoPro"], ["SONY", "Sony"], ["XIAOMI", "Xiaomi (in dollars)"], ["HK1810", "Xiaomi (in Hong Kong dollars)"],
    ["HK0992", "Lenovo"], ["HK1888", "Kingboard Laminates"], ["FOXCONN", "Foxconn Hon Hai"], ["LGELECTRONICS", "LG Electronics"], ["VRT", "Vertiv"], ["IONQ", "IonQ"], ["QNTX", "Quantinuum"], ["BBX", "BlackBerry"], ["UNITREE", "Unitree Robotics"]],
  SOFTWARE: [["MSFT", "Microsoft"], ["GOOGL", "Alphabet Google"], ["META", "Meta Platforms Facebook"], ["ORCL", "Oracle"], ["PLTR", "Palantir"], ["IBM", "IBM"], ["ADBE", "Adobe"], ["CRM", "Salesforce"], ["NOW", "ServiceNow"], ["SNOW", "Snowflake"],
    ["PANW", "Palo Alto Networks"], ["CRWD", "CrowdStrike"], ["ZS", "Zscaler"], ["FTNT", "Fortinet"], ["NET", "Cloudflare"], ["AKAM", "Akamai"], ["DDOG", "Datadog"], ["MDB", "MongoDB"], ["TEAM", "Atlassian"], ["GTLB", "GitLab"], ["PATH", "UiPath"],
    ["ACN", "Accenture"], ["APP", "AppLovin"], ["SHOP", "Shopify"], ["ZM", "Zoom"], ["RDDT", "Reddit"], ["NFLX", "Netflix"], ["RBLX", "Roblox"], ["TTWO", "Take-Two"], ["BSP", "Bending Spoons"], ["RUM", "Rumble"], ["DJT", "Trump Media"],
    ["TENCENT", "Tencent (in dollars)"], ["HK0700", "Tencent (in Hong Kong dollars)"], ["KUAISHOU", "Kuaishou"], ["NAVER", "Naver"]],
  AICO: [["ANT", "Anthropic"], ["NBIS", "Nebius"], ["CRWV", "CoreWeave"], ["IREN", "IREN"], ["APLD", "Applied Digital"], ["SHAZ", "SharonAI"], ["AGPU", "Axe Compute"], ["TEM", "Tempus AI"], ["BOT", "RoboStrategy"], ["MINIMAX", "MiniMax"], ["ZHIPU", "Zhipu AI"]],
  CRYPTOCO: [["MSTR", "Strategy (MicroStrategy)"], ["COIN", "Coinbase"], ["CRCL", "Circle"], ["BMNR", "BitMine Immersion"], ["MARA", "MARA"], ["HUT", "Hut 8"], ["STRC", "Strategy preferred stock"], ["CYPH", "Cypherpunk Technologies"], ["BNC", "BNB Standard"],
    ["FWDI", "Forward Industries"], ["USDEX", "StablecoinX"], ["SECZ", "Securitize"]],
  FINANCE: [["JPM", "JPMorgan Chase"], ["BAC", "Bank of America"], ["GS", "Goldman Sachs"], ["V", "Visa"], ["BRKB", "Berkshire Hathaway"], ["BX", "Blackstone"], ["IBKR", "Interactive Brokers"], ["HOOD", "Robinhood"], ["SOFI", "SoFi"], ["PYPL", "PayPal"],
    ["NU", "Nubank"], ["FRHC", "Freedom Holding"], ["PAYP", "PayPay"]],
  CONSUMER: [["TSLA", "Tesla"], ["AMZN", "Amazon"], ["WMT", "Walmart"], ["COST", "Costco"], ["HD", "Home Depot"], ["MCD", "McDonald's"], ["KO", "Coca-Cola"], ["NKE", "Nike"], ["DIS", "Disney"], ["EBAY", "eBay"], ["UBER", "Uber"], ["MELI", "MercadoLibre"],
    ["GME", "GameStop"], ["AMC", "AMC Entertainment"], ["CVNA", "Carvana"], ["RIVN", "Rivian"], ["NIO", "NIO"], ["BYD", "BYD"], ["HYUNDAI", "Hyundai Motor"], ["DKNG", "DraftKings"], ["WEN", "Wendy's"], ["BABA", "Alibaba"], ["PDD", "PDD Pinduoduo Temu"],
    ["JD", "JD.com"], ["MEITUAN", "Meituan"], ["POPMART", "Pop Mart"], ["HK0625", "Shein"]],
  HEALTH: [["LLY", "Eli Lilly"], ["JNJ", "Johnson & Johnson"], ["MRNA", "Moderna"], ["UNH", "UnitedHealth"], ["PFE", "Pfizer"], ["MRK", "Merck"], ["ABBV", "AbbVie"], ["AMGN", "Amgen"], ["NVO", "Novo Nordisk"], ["HIMS", "Hims & Hers"], ["MDT", "Medtronic"],
    ["TWST", "Twist Bioscience"], ["VKTX", "Viking Therapeutics"]],
  INDUSTRY: [["SPCX", "SpaceX"], ["RKLB", "Rocket Lab"], ["ASTS", "AST SpaceMobile"], ["RDW", "Redwire"], ["ONDS", "Ondas"], ["CAT", "Caterpillar"], ["ETN", "Eaton"], ["XOM", "ExxonMobil"], ["OXY", "Occidental Petroleum"], ["EQT", "EQT natural gas"],
    ["CEG", "Constellation Energy"], ["VST", "Vistra"], ["GEV", "GE Vernova"], ["BE", "Bloom Energy"], ["FLNC", "Fluence Energy"], ["SMR", "NuScale Power"], ["OKLO", "Oklo"], ["CCJ", "Cameco uranium"], ["USAR", "USA Rare Earth"], ["CRML", "Critical Metals"], ["MP", "MP Materials"]],
  ETF: [["SPY", "S&P 500 fund (SPY)"], ["IVV", "S&P 500 fund (IVV)"], ["QQQ", "Nasdaq 100 fund (QQQ)"], ["IWM", "Small US companies fund (Russell 2000)"], ["SOXX", "Chip stocks fund (SOXX)"], ["SMH", "Chip stocks fund (SMH)"], ["DRAM", "Memory chips fund"],
    ["IGV", "Software stocks fund"], ["ARTY", "AI stocks fund"], ["LYTE", "Photonics stocks fund"], ["XBI", "Biotech stocks fund"], ["XLE", "US energy stocks fund"], ["GDX", "Gold miners fund"], ["URNM", "Uranium miners fund"], ["BWET", "Oil tanker freight fund"],
    ["EWY", "South Korea fund"], ["EWJ", "Japan fund"], ["EWT", "Taiwan fund"], ["EWZ", "Brazil fund"], ["EWZS", "Brazil small companies fund"], ["EIDO", "Indonesia fund"], ["KSTR", "China technology fund (STAR 50)"], ["KODEX200", "Korea's 200 largest companies fund"],
    ["IBIT", "Bitcoin fund (iShares)"], ["BITO", "Bitcoin futures fund"], ["ZCSH", "Zcash fund"]],
  LEVERAGED: [["SOXL", "Chip stocks, 3 times", "US chip stocks (NYSE Semiconductor Index)", 3], ["SOXS", "Chip stocks, 3 times the other way", "US chip stocks (NYSE Semiconductor Index)", -3], ["TQQQ", "Nasdaq 100, 3 times", "QQQ", 3],
    ["SQQQ", "Nasdaq 100, 3 times the other way", "QQQ", -3], ["TZA", "Small US companies, 3 times the other way", "IWM", -3], ["KORU", "South Korea, 3 times", "EWY", 3], ["UVXY", "Expected volatility (VIX futures), 1.5 times", "short VIX futures", 1.5],
    ["TMF", "Long US government bonds, 3 times", "US government bonds of 20 years and more", 3], ["TBT", "Long US government bonds, 2 times the other way", "US government bonds of 20 years and more", -2], ["NVDL", "Nvidia, 2 times", "NVDA", 2],
    ["NVD", "Nvidia, 2 times the other way", "NVDA", -2], ["TSLL", "Tesla, 2 times", "TSLA", 2], ["MSTU", "Strategy, 2 times", "MSTR", 2], ["AMDL", "AMD, 2 times", "AMD", 2], ["DAMD", "AMD, 2 times the other way", "AMD", -2], ["INTW", "Intel, 2 times", "INTC", 2],
    ["MUU", "Micron, 2 times", "MU", 2], ["MVLL", "Marvell, 2 times", "MRVL", 2], ["SNXX", "Sandisk, 2 times", "SNDK", 2], ["STXX", "Seagate, 2 times", "Seagate (STX)", 2], ["RAM", "Memory chips fund, 2 times", "DRAM", 2], ["SKUU", "SK hynix, 2 times", "SKHY", 2],
    ["SKDD", "SK hynix, 2 times the other way", "SKHY", -2], ["ANUU", "Anthropic, 2 times", "ANT", 2], ["ANDD", "Anthropic, 2 times the other way", "ANT", -2], ["CSOPSKHYNIX2L", "SK hynix, 2 times (Hong Kong)", "SKHYNIX", 2], ["CSOPSAMSUNG2L", "Samsung, 2 times (Hong Kong)", "SAMSUNG", 2]],
  METALS: [["XAU", "Gold"], ["XAG", "Silver"], ["XPT", "Platinum"], ["XPD", "Palladium"], ["COPPER", "Copper"]],
  ENERGY: [["CL", "US crude oil (WTI)"], ["BZ", "Brent crude oil"], ["NATGAS", "US natural gas"]],
  CURRENCY: [["EURUSD", "Euro in dollars"], ["GBPUSD", "British pound in dollars"], ["USDJPY", "Dollar in Japanese yen"], ["USDBRL", "Dollar in Brazilian real"]],
  PREIPO: [["OPENAI", "OpenAI"], ["MOONSHOT", "Moonshot AI"], ["OURA", "Oura"]],
};

export interface Asset { name: string; sector: string; of?: string; times?: number }
const ASSETS = new Map<string, Asset>(Object.entries(TABLE).flatMap(([sector, rows]) => rows.map(([t, name, of, times]) => [t, { name, sector, ...(of ? { of, times } : {}) }] as const)));
/** Tickers in the order of the table above, the widely known ones of each sector first. */
export const ASSET_TICKERS: readonly string[] = [...ASSETS.keys()];

/** Is this ticker a stock, fund, metal, energy or currency of the table? */
export const isAsset = (ticker: string): boolean => ASSETS.has(ticker);

/** The readable name of a ticker, or the ticker itself. */
export const nameOf = (ticker: string): string => ASSETS.get(ticker)?.name ?? ticker;

/** Coins are the default: an older engine does not say what a contract follows. */
export const isCoin = (s: SymbolInfo): boolean => !s.underlying || s.underlying === "COIN" || s.underlying === "INDEX";
export const classOf = (s: SymbolInfo): MarketClass => (isCoin(s) ? "COINS" : s.underlying === "COMMODITY" || s.underlying === "FX" ? "MACRO" : "STOCKS");
export const className = (id: MarketClass): string => CLASSES.find((c) => c.id === id)!.name;
export const assetOf = (s: SymbolInfo): Asset | undefined => (isCoin(s) ? undefined : ASSETS.get(s.base_asset ?? s.symbol));

/** The sector of a contract that is not in the table yet. */
export function assetSector(s: SymbolInfo): string {
  return assetOf(s)?.sector ?? (s.underlying === "COMMODITY" ? "RAW" : s.underlying === "FX" ? "CURRENCY" : s.underlying === "PREMARKET" ? "PREIPO" : "COMPANY");
}

/** Everyday words for a market, where they are not a ticker themselves. */
export const ALIASES: Record<string, string> = {
  GOLD: "XAU", SILVER: "XAG", PLATINUM: "XPT", PALLADIUM: "XPD", OIL: "CL", WTI: "CL", CRUDE: "CL", USOIL: "CL", BRENT: "BZ", UKOIL: "BZ", GAS: "NATGAS", NATURALGAS: "NATGAS", XAUUSD: "XAU", XAGUSD: "XAG",
  EUR: "EURUSD", EURO: "EURUSD", GBP: "GBPUSD", POUND: "GBPUSD", JPY: "USDJPY", YEN: "USDJPY", BRL: "USDBRL", GOOG: "GOOGL", "BRK.B": "BRKB", SPX: "SPY", SP500: "SPY", "S&P500": "SPY", NDX: "QQQ", NASDAQ: "QQQ", RUSSELL: "IWM", RUSSELL2000: "IWM",
  FACEBOOK: "META", GOOGLE: "GOOGL", SPACEX: "SPCX", ANTHROPIC: "ANT", TSMC: "TSM", MICROSTRATEGY: "MSTR",
};
/** Hong Kong contracts with a number are quoted in Hong Kong dollars and settled one to one in dollars. */
export const isQuanto = (s: SymbolInfo): boolean => s.underlying === "HK_EQUITY" && /^HK\d+$/.test(s.base_asset ?? s.symbol);
