/**
 * More names in headlines and the contracts they belong to (D-145): companies, metals, energy and currencies. A headline
 * with one of them gets a place in the list when it is about business; alerts stay with the names in classify.ts.
 */
import { assetOf } from "../assets";
import type { SymbolInfo } from "../api";

const MOVES = "(prices?|futures|rises?|falls?|jumps?|slips?|gains?|hits?|climbs?|drops?|tumbles?|surges?|soars?|slides?|steadies|rall(y|ies)|weakens?|strengthens?|sinks?|eases?|edges?|extends?|heads? for|near(s)?|above|below)";
const near = (word: string, more = "") => new RegExp(`\\b${word} ${MOVES}\\b|\\b(price of|spot) ${word}\\b${more ? `|${more}` : ""}`, "i");

export const MORE_NAMES: [string, RegExp][] = [
  ["MU", /\bMicron\b/], ["SNDK", /\bsandisk\b/i], ["ARM", /\bArm (Holdings|shares|stock|chips?|CEO)\b|\bArm['’]s\b/], ["QCOM", /\bqualcomm\b/i], ["ASML", /\bASML\b/],
  ["AMAT", /\bapplied materials\b/i], ["LRCX", /\blam research\b/i], ["KLAC", /\bKLA\b/], ["TXN", /\btexas instruments\b/i], ["MRVL", /\bmarvell\b/i],
  ["STM", /\bstmicro(electronics)?\b/i], ["CBRS", /\bcerebras\b/i], ["WDC", /\bwestern digital\b/i], ["SKHYNIX", /\bsk ?hynix\b/i], ["SAMSUNG", /\bsamsung\b/i],
  ["CXMT", /\b(CXMT|ChangXin)\b/i], ["SNPS", /\bsynopsys\b/i], ["MEDIATEK", /\bmediatek\b/i], ["DELL", /\bDell\b/], ["SMCI", /\bsuper ?micro\b/i],
  ["HPE", /\b(Hewlett Packard Enterprise|HPE)\b/], ["CSCO", /\bCisco\b/], ["ANET", /\barista networks\b/i], ["NOK", /\bnokia\b/i], ["GLW", /\bCorning\b/],
  ["SONY", /\bsony\b/i], ["XIAOMI", /\bxiaomi\b/i], ["HK0992", /\blenovo\b/i], ["FOXCONN", /\bfoxconn\b/i], ["LGELECTRONICS", /\bLG Electronics\b/],
  ["IONQ", /\bionq\b/i], ["BBX", /\bBlackBerry\b/], ["UNITREE", /\bunitree\b/i], ["ORCL", /\bOracle\b/], ["IBM", /\bIBM\b/], ["ADBE", /\bAdobe\b/],
  ["CRM", /\bsalesforce\b/i], ["NOW", /\bservicenow\b/i], ["SNOW", /\bSnowflake\b/], ["PANW", /\bpalo alto networks\b/i], ["CRWD", /\bcrowdstrike\b/i],
  ["NET", /\bcloudflare\b/i], ["SHOP", /\bshopify\b/i], ["RDDT", /\bReddit\b/], ["NFLX", /\bnetflix\b/i], ["RBLX", /\broblox\b/i], ["TTWO", /\btake-two\b/i],
  ["DJT", /\btrump media\b/i], ["TENCENT", /\btencent\b/i], ["ANT", /\banthropic\b/i], ["OPENAI", /\bopenai\b/i], ["CRWV", /\bcoreweave\b/i], ["NBIS", /\bnebius\b/i],
  ["ZHIPU", /\bzhipu\b/i], ["MINIMAX", /\bMiniMax\b/], ["MOONSHOT", /\bmoonshot ai\b/i], ["CRCL", /\bCircle (Internet|shares|stock)\b|\bCircle['’]s (USDC|shares|stock)\b/], ["BMNR", /\bbitmine\b/i],
  ["JPM", /\bjp ?morgan\b/i], ["BAC", /\bbank of america\b|\bBofA\b/i], ["GS", /\bgoldman\b/i], ["V", /\bVisa['’]s\b|\bVisa (and|or) Mastercard\b|\bMastercard (and|or) Visa\b|\bVisa,? Mastercard\b|\bMastercard, Visa\b/],
  ["BRKB", /\bberkshire hathaway\b/i], ["BX", /\bblackstone\b/i], ["IBKR", /\binteractive brokers\b/i], ["HOOD", /\bRobinhood\b/], ["SOFI", /\bSoFi\b/], ["PYPL", /\bpaypal\b/i],
  ["NU", /\bnubank\b/i], ["WMT", /\bwalmart\b/i], ["COST", /\bcostco\b/i], ["HD", /\bhome depot\b/i], ["MCD", /\bMcDonald['’]?s\b/], ["KO", /\bcoca-?cola\b/i], ["NKE", /\bNike\b/],
  ["DIS", /\bdisney\b/i], ["EBAY", /\bebay\b/i], ["UBER", /\bUber\b/], ["MELI", /\bmercadolibre\b/i], ["GME", /\bgamestop\b/i], ["AMC", /\bAMC (Entertainment|shares|stock|theat(er|re)s)\b/],
  ["CVNA", /\bcarvana\b/i], ["RIVN", /\brivian\b/i], ["NIO", /\b(NIO|Nio)\b/], ["BYD", /\bBYD\b/], ["HYUNDAI", /\bhyundai\b/i], ["DKNG", /\bdraftkings\b/i], ["WEN", /\bWendy['’]s\b/],
  ["BABA", /\balibaba\b/i], ["PDD", /\b(PDD Holdings|pinduoduo|temu)\b/i], ["JD", /\bJD\.com\b/i], ["MEITUAN", /\bmeituan\b/i], ["POPMART", /\bpop ?mart\b/i], ["HK0625", /\bshein\b/i],
  ["LLY", /\beli lilly\b/i], ["JNJ", /\bjohnson (&|and) johnson\b|\bJ&J\b/i], ["MRNA", /\bmoderna\b/i], ["UNH", /\bunitedhealth/i], ["PFE", /\bpfizer\b/i], ["MRK", /\bMerck\b/],
  ["ABBV", /\babbvie\b/i], ["AMGN", /\bamgen\b/i], ["NVO", /\bnovo nordisk\b/i], ["HIMS", /\bhims (&|and) hers\b/i], ["MDT", /\bmedtronic\b/i],
  ["SPCX", /\bspacex\b/i], ["RKLB", /\brocket lab\b/i], ["ASTS", /\bAST SpaceMobile\b/i], ["CAT", /\bCaterpillar\b/], ["XOM", /\bexxon(mobil)?\b/i], ["OXY", /\boccidental( petroleum)?\b/i],
  ["CEG", /\bconstellation energy\b/i], ["VST", /\bvistra\b/i], ["GEV", /\bge vernova\b/i], ["SMR", /\bnuscale\b/i], ["OKLO", /\bOklo\b/], ["CCJ", /\bcameco\b/i], ["MP", /\bMP Materials\b/],
  ["XAU", near("gold", "\\bbullion\\b")], ["XAG", near("silver")], ["XPT", near("platinum")], ["XPD", near("palladium")], ["COPPER", /\bcopper\b/i],
  ["CL", near("oil", "\\b(WTI|crude|opec\\+?)(?!\\w)")], ["BZ", /\bbrent\b/i], ["NATGAS", /\b(natural gas|henry hub|LNG)\b/i],
  ["EURUSD", near("euro", "\\bEUR/USD\\b")], ["GBPUSD", near("(pound|sterling)", "\\bGBP/USD\\b")], ["USDJPY", near("yen", "\\b(USD/JPY|japanese yen|dollar-yen)\\b")], ["USDBRL", /\bbrazilian real\b/i],
];

/** A headline with one of these names counts as market news when it also has a word like these. */
export const BUSINESS = /[$€£¥%]|\b(shares?|stocks?|profits?|revenue|sales|earnings|results|quarter(ly)?|outlook|guidance|forecasts?|deals?|stake|CEO|chief|chair(man|woman)?|billions?|millions?|percent|IPO|listing|lawsuit|sues?|antitrust|regulators?|factory|factories|plants?|production|output|chips?|AI|layoffs?|jobs|workers|strike|tariffs?|merger|acqui(re|res|sition)|buyback|dividends?|markets?|invest(or|ors|ment|s)?|traders?|FDA|approv(es|ed|al)|recalls?|orders?|exports?|sanctions?|prices?|demand|supply|valuation|funding|bankruptcy|hack(ed)?|breach|data cent(er|re)s?)\b/i;

/** Contracts that follow the same company as another one, and markets that read the same headlines. */
const SAME: Record<string, string[]> = {
  SKHY: ["SKHYNIX"], TSMC: ["TSM"], HK1810: ["XIAOMI"], HK0700: ["TENCENT"], STRC: ["MSTR"], BZ: ["CL"], CL: ["BZ"], IBIT: ["BTC"], BITO: ["BTC"], ETHA: ["ETH"],
  SPY: ["market"], IVV: ["market"], QQQ: ["market"], IWM: ["market"],
};
/** The names under which the headlines of a market are filed: its own, and that of what it follows. */
export function newsNames(symbol: SymbolInfo): string[] {
  const me = symbol.base_asset ?? symbol.symbol, of = assetOf(symbol)?.of;
  return [...new Set([me, ...(SAME[me] ?? []), ...(of ? [of, ...(SAME[of] ?? [])] : [])])];
}
