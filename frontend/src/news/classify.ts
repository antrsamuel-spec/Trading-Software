/** Which headlines count as major market news, and what they may affect (D-101). Rules, not a forecast. */
import { BUSINESS, MORE_NAMES } from "./names";

export interface NewsItem {
  id: string; source: string; time: number;
  title: string; summary: string; url: string;
  /** 2 = shown at once on every tab, 1 = about markets, 0 = other. */
  level: 0 | 1 | 2; event: boolean; affects: string[]; reason: string;
}

/** Names in headlines and the markets they belong to. */
const ENTITIES: [string, RegExp][] = [
  ["BTC", /\b(bitcoin|btc|microstrategy)\b/i], ["ETH", /\b(ethereum|ether)\b/i], ["SOL", /\bsolana\b/i], ["XRP", /\b(xrp|ripple)\b/i],
  ["BNB", /\bbinance\b/i], ["DOGE", /\bdogecoin\b/i], ["ADA", /\bcardano\b/i], ["LINK", /\bchainlink\b/i],
  ["NVDA", /\bnvidia\b/i], ["TSLA", /\btesla\b/i], ["AAPL", /\bapple\b(?! (pie|cider))/i], ["MSFT", /\bmicrosoft\b/i], ["AMZN", /\bamazon\b(?! (rainforest|river|basin))/i],
  ["GOOGL", /\b(google|alphabet)\b/i], ["META", /\bMeta\b(?!-)/], ["AMD", /\bAMD\b/], ["AVGO", /\bbroadcom\b/i], ["TSM", /\btsmc\b/i],
  ["INTC", /\bIntel\b(?! (officials?|agenc))/], ["COIN", /\bcoinbase\b/i], ["MSTR", /\bmicrostrategy\b/i], ["PLTR", /\bpalantir\b/i],
];
const CRYPTO = /\b(crypto(currency|currencies)?|stablecoins?|bitcoin|ethereum|tether|usdc|binance|coinbase|blockchain)\b/i;
const MACRO = /\b(federal reserve|the fed|fed (chair|rate|cuts?|raises?|hikes?|holds?|keeps?|officials?)|fomc|interest rates?|rate (cut|hike)|inflation|consumer prices|CPI|jobs report|payrolls|unemployment rate|recession|treasury yields?|tariffs?|trade war|debt ceiling|government shutdown|downgrades? (the )?(US|U\.S\.)|stocks?( market)?|wall street|S&P 500|nasdaq|dow jones|stock futures|oil prices?|opec)\b/i;

/** Something happened (not a comment on it). */
const COMPANY_EVENT = /\b(resigns?|resigned|steps? down|stepping down|ousts?|ousted|fire[sd]|reinstate[sd]?|appoints?|named (as )?(its )?(new )?(CEO|chief)|acquires?|to (buy|acquire|merge)|merger|takeover|bankruptcy|files for|halts?|halted|sues?|charges?|charged|indict(s|ed)|bans?|banned|approves?|approved|blocks?|recalls?|hack(ed|s)?|breach|delist(s|ed)?|profit warning|opens? an? (investigation|probe)|launches? an? (investigation|probe))\b/i;
const CRYPTO_EVENT = /\b(hack(ed|s)?|exploit(ed)?|stolen|drained|halts? withdrawals|insolven(t|cy)|bankruptcy|depeg(s|ged)?|sues?|charges?|charged|bans?|banned|approves?|approved|strategic reserve|crash(es|ed)?|plunges?|plummets?|surges?|soars?|record high|all-time high)\b/i;
const MACRO_EVENT = /\b(cuts?|raises?|hikes?|holds?|keeps?|leaves?|fires?|fired|resigns?|names?|nominates?|picks?|announces?|imposes?|orders?|signs?|pauses?|suspends?|lifts?|strikes? down|plunges?|plummets?|tumbles?|crash(es)?|soars?|surges?|jumps?|rose|rises?|fell|falls?|slows?|accelerates?|accelerated|declares?|defaults?|downgrades?|collapses?|circuit breakers?|halts?|halted)\b/i;
/** Comment, preview, opinion, summary: never an event. */
const COMMENTARY = /(\?|\bopinion\b|\banalysis\b|\bexplain(s|er|ed)?\b|\bhow\b|\bwhy\b|\bwhat\b|\bhere'?s\b|\btakeaways?\b|\bnewsletter\b|\bpodcast\b|\blive updates?\b|\bfollow (our|live|the)\b|\bweek ahead\b|\bmorning bid\b|\bmarket wrap\b|\bmay\b|\bmight\b|\bcould\b|\bexpect(s|ed)?\b|\bweighs?\b|\bmulls?\b|\bconsiders?\b|\bplans?\b|\banalysts?\b|\bcolumn\b|\breview\b|\bquiz\b|\bcramer\b|\byears? ago\b|\bVIEW\b|\bfactbox\b|\btranscript\b|\bonce\b|\bpotential\b)/i;
const URGENT = /^\W*(breaking( news)?|just in|alert|urgent|flash)\b\s*[:—–-]/i;

export function classify(title: string, text: string): Pick<NewsItem, "level" | "event" | "affects" | "reason"> {
  const line = title || text, both = `${title} ${text}`;
  const fits = (list: [string, RegExp][], s: string) => list.filter(([, re]) => re.test(s)).map(([c]) => c);
  const main = fits(ENTITIES, both), named = [...main, ...fits(MORE_NAMES, both)], inLine = fits(ENTITIES, line).length > 0;
  const macro = MACRO.test(line), crypto = CRYPTO.test(line), known = macro || crypto || inLine;
  if (!known && !(BUSINESS.test(line) && fits(MORE_NAMES, line).length > 0)) return { level: 0, event: false, affects: [], reason: "" };
  const affects = macro || (crypto && main.length === 0) ? ["market", ...named] : named;
  const event = !COMMENTARY.test(line)
    && ((inLine && !crypto && COMPANY_EVENT.test(line)) || (crypto && CRYPTO_EVENT.test(line)) || (macro && MACRO_EVENT.test(line)));
  return known && URGENT.test(text) ? { level: 2, event: true, affects, reason: "the newsroom marked it as breaking" } : { level: 1, event, affects, reason: "" };
}

const STOP = new Set("the a an of to in on for and or as is are was were its his her their after with at by from has have had been be will says said breaking news just that this it new over amid who than not".split(" "));
const words = (s: string) => new Set(s.toLowerCase().replace(/https?:\S+/g, "").match(/[a-z0-9$]+/g)?.filter((w) => w.length > 2 && !STOP.has(w)) ?? []);

/** The same story from another newsroom, or repeated. Names alone are not enough: one person can be in several stories. */
export function sameStory(a: string, b: string): boolean {
  const x = words(a), y = words(b);
  let n = 0;
  for (const w of x) if (y.has(w)) n++;
  return n >= 4 && n / Math.min(x.size, y.size) >= 0.5;
}

const FOLD_MS = 12 * 3_600_000;
/** Every story once (D-124): its newest headline (a major one first), and the other newsrooms that have it too. */
export function foldStories(items: readonly NewsItem[]): { item: NewsItem; also: string[] }[] {
  const out: { item: NewsItem; also: string[] }[] = [];
  for (const n of items) {
    const have = out.find((x) => Math.abs(x.item.time - n.time) < FOLD_MS && sameStory(x.item.title, n.title));
    if (!have) { out.push({ item: n, also: [] }); continue; }
    const sources = new Set([have.item.source, ...have.also, n.source]);
    if (n.level > have.item.level) have.item = n;
    sources.delete(have.item.source);
    have.also = [...sources];
  }
  return out;
}
