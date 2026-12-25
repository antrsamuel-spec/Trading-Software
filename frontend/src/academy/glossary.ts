/** Words the lessons use (D-104). No imports: the note generator uses this list too. */
export interface Term {
  word: string;
  /** Regular expression that finds the word in a lesson. */
  match: string;
  meaning: string;
  /** Lesson that teaches it; not listed in that lesson. */
  lesson: string;
  /** Where the word has this meaning, as a pattern for "track/lesson": some words mean something else elsewhere (D-144). */
  where?: string;
}

const OPTIONS = "^(q4|e-options)/|/(gamma|stress-tests)$", ECONOMY = "^e-macro/|/calendar$";

export const GLOSSARY: Term[] = [
  { word: "Absorption", match: "absor(b|ption)", meaning: "Waiting orders take in heavy aggressive trading, and the price does not move on.", lesson: "absorption" },
  { word: "Aggressive", match: "aggress(ive|or)", meaning: "Trading right now at a price that is already waiting.", lesson: "aggressor" },
  { word: "Ask", match: "\\b(the|best|lowest) \\**asks?\\b(?! (for|about|whether))|\\bbids? (and|or|−) \\**asks?\\b|\\*\\*asks?\\*\\*|\\bask (price|side|volume)|\\(asks\\)", meaning: "A waiting order to sell.", lesson: "aggressor" },
  { word: "ATR", match: "\\bATR\\b", meaning: "The average size of recent candles, gaps included.", lesson: "volatility" },
  { word: "Baseline", match: "baseline", meaning: "What happens anyway, without your idea. You compare with it.", lesson: "heatmap-reading" },
  { word: "Bid", match: "\\bbids?\\b", meaning: "A waiting order to buy.", lesson: "aggressor" },
  { word: "bp (basis point)", match: "\\bbp\\b|basis points?", meaning: "0.01 %.", lesson: "edge-map" },
  { word: "Delta", match: "\\bdelta\\b", meaning: "Coins bought aggressively minus coins sold aggressively.", lesson: "delta", where: "^p[3-7]/(?!gamma$|stress-tests$)|/q-(order-flow|impact)$" },
  { word: "Expectancy", match: "expectancy", meaning: "The average result of one trade after costs.", lesson: "expectancy" },
  { word: "Leverage", match: "leverage", meaning: "Position size divided by the deposit for it.", lesson: "leverage" },
  { word: "MAE / MFE", match: "\\bMAE\\b|\\bMFE\\b", meaning: "The worst and the best point of a trade while it was open.", lesson: "trade-management" },
  { word: "Squeeze", match: "squeeze", meaning: "A very quiet stretch, or traders forced to buy back (the lesson says which).", lesson: "volatility" },
  { word: "Drawdown", match: "drawdown", meaning: "How far the account has fallen from its highest point.", lesson: "drawdown" },
  { word: "DSR", match: "\\bDSR\\b", meaning: "The chance that a result beats the best of many useless tries.", lesson: "robustness" },
  { word: "Edge", match: "\\bedges?\\b(?! of)", meaning: "A reason why your trades should earn money on average, after costs.", lesson: "edge-map", where: "^[pq]" },
  { word: "Footprint", match: "footprints?", meaning: "A candle that shows what was bought and sold at each price.", lesson: "footprint-reading" },
  { word: "Funding", match: "\\bfunding\\b", meaning: "A regular payment between buyers and sellers of a perpetual future.", lesson: "markets" },
  { word: "GEX", match: "\\bGEX\\b", meaning: "Gamma exposure: how many dollars hedgers would have to trade for a 1 % move (an estimate).", lesson: "gamma" },
  { word: "IC", match: "\\bIC\\b", meaning: "How well a number's order matches the order of the later price changes, from −1 to +1.", lesson: "signal-lab" },
  { word: "Imbalance", match: "imbalances?", meaning: "One side is much bigger than the other. In a footprint: at least 3 times.", lesson: "imbalances" },
  { word: "In-sample", match: "in-sample", meaning: "The older data used to choose or build something.", lesson: "overfitting" },
  { word: "Liquidation", match: "liquidat", meaning: "The exchange closes a trader's position because the deposit is used up.", lesson: "participants" },
  { word: "Market maker", match: "market makers?", meaning: "A trader who keeps both buy and sell orders waiting and earns the gap between them.", lesson: "participants" },
  { word: "Open interest", match: "open interest", meaning: "How many contracts are open right now.", lesson: "positioning" },
  { word: "Perpetual", match: "perpetuals?", meaning: "A futures contract that never ends.", lesson: "markets" },
  { word: "High volume node (HVN)", match: "high.volume nodes?|\\bHVNs?\\b", meaning: "A price area where much more was traded than at other prices.", lesson: "hvn" },
  { word: "Point of control (POC)", match: "point of control|\\bPOC\\b", meaning: "The price row where the most was traded.", lesson: "poc" },
  { word: "Profit factor", match: "profit factor", meaning: "All money won, divided by all money lost.", lesson: "backtest-results" },
  { word: "PSR", match: "\\bPSR\\b", meaning: "The chance that the true Sharpe ratio is above zero.", lesson: "robustness" },
  { word: "R", match: "\\b\\d ?R\\b|\\(R\\)", meaning: "The amount you risk on a trade. Winning 2R is winning twice that.", lesson: "stops-targets" },
  { word: "Sharpe", match: "\\bSharpe\\b", meaning: "Average daily return divided by how much it jumps around, scaled to a year.", lesson: "backtest-results" },
  { word: "Slippage", match: "slippage", meaning: "The difference between the price you wanted and the price you got.", lesson: "costs" },
  { word: "Spread", match: "\\bspread\\b", meaning: "The gap between the highest bid and the lowest ask.", lesson: "aggressor", where: "^[pq]" },
  { word: "Stop-loss", match: "\\bstop(s|-loss)?\\b", meaning: "An order that closes a losing trade at a set price.", lesson: "orders" },
  { word: "Tick", match: "\\bticks?\\b", meaning: "The smallest step a price can move.", lesson: "ticks", where: "^[pq]" },
  { word: "t-statistic", match: "\\bt-statistic|\\bt \\(|Required t", meaning: "How large a result is compared with what luck produces.", lesson: "statistics" },
  { word: "Volatility", match: "volatil", meaning: "How much the price moves, in either direction.", lesson: "volatility" },
  { word: "VWAP", match: "\\bVWAP\\b", meaning: "Today's average price, counting big trades more.", lesson: "vwap" },
  { word: "z-score", match: "z-scores?", meaning: "How unusual a value is compared with its own recent past.", lesson: "positioning" },
  { word: "Volume profile", match: "volume profiles?", meaning: "How much was traded at each price, drawn as bars beside the price.", lesson: "hvn" },
  { word: "Value area", match: "value areas?", meaning: "The busiest prices around the point of control, with 70 % of the volume.", lesson: "hvn" },
  { word: "Call, put", match: "\\b(calls|puts)\\b|\\*\\*(call|put)\\*\\*", meaning: "The right to buy (call) or to sell (put) at a fixed price.", lesson: "options-terminal", where: OPTIONS },
  { word: "Strike", match: "\\bstrikes?\\b", meaning: "The fixed price in an option.", lesson: "options-terminal", where: OPTIONS },
  { word: "Expiry", match: "\\bexpir(y|ies)\\b", meaning: "The moment at which an option ends.", lesson: "options-terminal", where: OPTIONS },
  { word: "Delta of an option", match: "\\bdelta\\b", meaning: "How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.", lesson: "options-terminal", where: OPTIONS },
  { word: "Premium", match: "\\bpremiums?\\b", meaning: "The price paid for an option.", lesson: "option-flow", where: OPTIONS },
  { word: "Call wall, put wall", match: "(call|put) walls?", meaning: "The strikes with the most call gamma and the most put gamma.", lesson: "gamma" },
  { word: "Zero gamma", match: "zero gamma", meaning: "The price at which hedging is thought to change from calming to driving.", lesson: "gamma" },
  { word: "Net gamma", match: "net gamma", meaning: "The gamma of all strikes together: what firms trade when the price moves by 1 %.", lesson: "strike-map" },
  { word: "Max pain", match: "max pain", meaning: "The price at which the options of one expiry together pay out least.", lesson: "expiry-map" },
  { word: "Vanna", match: "\\bvanna\\b", meaning: "What firms trade when the expected volatility changes by one point.", lesson: "vanna-charm" },
  { word: "Charm", match: "\\bcharm\\b", meaning: "What firms trade only because a day passes.", lesson: "vanna-charm" },
  { word: "Usual move", match: "usual moves?", meaning: "One standard deviation. In a bell curve, two of three days stay inside it.", lesson: "expected-range", where: "^e-" },
  { word: "Key rate", match: "key rates?", meaning: "The interest rate that a central bank sets.", lesson: "world-economy" },
  { word: "Percentage point", match: "percentage points?|\\d points?\\b", meaning: "The difference between two percentages: from 3 % to 4 % is one point.", lesson: "world-economy", where: ECONOMY },
  { word: "Yield", match: "\\byields?\\b", meaning: "What a loan to a government pays per year, in percent.", lesson: "world-economy", where: ECONOMY },
  { word: "Core inflation", match: "\\bcore\\b", meaning: "Inflation without food and energy.", lesson: "inflation-parts", where: ECONOMY },
  { word: "Real yield", match: "real yields?", meaning: "What a loan pays on top of inflation.", lesson: "real-yields" },
  { word: "Priced in", match: "priced.in\\b", meaning: "Already contained in the price, because many expect it.", lesson: "rate-path", where: "^e-" },
];

/** Words in this text that another lesson teaches, with the meaning they have in this lesson. */
export function wordsIn(text: string, lesson: { id: string; track: string }): Term[] {
  const here = `${lesson.track}/${lesson.id}`;
  return GLOSSARY.filter((t) => t.lesson !== lesson.id && (!t.where || new RegExp(t.where).test(here)) && new RegExp(t.match, t.match.includes("\\b") && /[A-Z]{2}/.test(t.match) ? "" : "i").test(text));
}
