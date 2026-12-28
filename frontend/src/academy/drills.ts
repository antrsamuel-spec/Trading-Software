/**
 * Academy practice tasks (D-104): questions with new random numbers each time. No imports:
 * the note generator under Node uses the titles too. Every answer is calculated, never typed in.
 */
export interface Task {
  prompt: string;
  answer: number;
  /** How far off an answer may be and still count (rounding). */
  tolerance: number;
  unit: string;
  /** The calculation, shown after answering. */
  how: string;
}

export type Random = () => number;

export interface DrillInfo {
  title: string;
  make: (rnd: Random) => Task;
}

const int = (rnd: Random, low: number, high: number) => low + Math.floor(rnd() * (high - low + 1));
const round = (x: number, digits = 2) => Number(x.toFixed(digits)) + 0;   // + 0 turns -0 into 0
/** With its sign, and a true minus. */
const plus = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x)}`;

export const DRILLS: Record<string, DrillInfo> = {
  "walk-book": {
    title: "What will a market order really cost?",
    make: (rnd) => {
      const best = int(rnd, 200, 900), a = int(rnd, 2, 6), b = int(rnd, 2, 8), take = int(rnd, 1, 8), qty = a + b + take;
      const avg = (a * best + b * (best + 1) + take * (best + 2)) / qty;
      return { prompt: `Waiting to sell: ${a} coins at $${best}, ${b} coins at $${best + 1} and 20 coins at $${best + 2}. A market order buys ${qty} coins. What is its average price in dollars?`,
        answer: round(avg), tolerance: 0.011, unit: "$",
        how: `(${a} × ${best} + ${b} × ${best + 1} + ${take} × ${best + 2}) ÷ ${qty} = ${round(avg)}` };
    },
  },
  refill: {
    title: "How much was added to the level?",
    make: (rnd) => {
      const start = int(rnd, 5, 40), traded = int(rnd, 20, 90), end = int(rnd, 5, 40);
      const added = Math.max(0, end - start + traded);
      return { prompt: `A bid shows ${start} coins. ${traded} coins are sold into it. Now it shows ${end}. What is the least that must have been added?`,
        answer: added, tolerance: 0.01, unit: "coins", how: `Left at the end − at the start + traded = ${end} − ${start} + ${traded} = ${end - start + traded}${added ? "" : ", so nothing had to be added"}` };
    },
  },
  pulled: {
    title: "How much was cancelled?",
    make: (rnd) => {
      const wait = int(rnd, 20, 90), traded = int(rnd, 2, wait - 8), left = int(rnd, 0, 5);
      return { prompt: `${wait} coins wait at a price. ${traded} trade there and ${left} are left. Nothing was added. How many were cancelled?`,
        answer: wait - traded - left, tolerance: 0.01, unit: "coins", how: `${wait} − ${traded} traded − ${left} left = ${wait - traded - left}` };
    },
  },
  "book-imbalance": {
    title: "Which side of the book is heavier?",
    make: (rnd) => {
      const bids = int(rnd, 5, 60), asks = int(rnd, 5, 60), v = round((bids - asks) / (bids + asks));
      return { prompt: `Near the price, bids add up to ${bids} coins and asks to ${asks}. What is the imbalance, from −1 to +1? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `(${bids} − ${asks}) ÷ (${bids} + ${asks}) = ${v}` };
    },
  },
  queue: {
    title: "Where are you in the line?",
    make: (rnd) => {
      const ahead = int(rnd, 20, 80), gone = int(rnd, 5, 15), own = int(rnd, 1, 5);
      return { prompt: `You place a buy order of ${own} coins. ${ahead} coins are ahead of you. Then ${gone} of those are cancelled. How many coins must be sold at this price until your whole order is filled?`,
        answer: ahead - gone + own, tolerance: 0.01, unit: "coins", how: `${ahead} ahead − ${gone} cancelled + ${own} of yours = ${ahead - gone + own}` };
    },
  },
  delta: {
    title: "Delta",
    make: (rnd) => {
      const bid = int(rnd, 80, 900), ask = int(rnd, 80, 900);
      return { prompt: `A candle: ${bid} coins sold at the bid, ${ask} coins bought at the ask. What is its delta?`,
        answer: ask - bid, tolerance: 0.01, unit: "coins", how: `${ask} − ${bid} = ${ask - bid}` };
    },
  },
  "delta-percent": {
    title: "Delta as a share of volume",
    make: (rnd) => {
      const bid = int(rnd, 80, 900), ask = int(rnd, 80, 900), v = round((100 * (ask - bid)) / (ask + bid), 1);
      return { prompt: `${bid} coins sold at the bid, ${ask} bought at the ask. What is delta in percent of the volume? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `(${ask} − ${bid}) ÷ (${ask} + ${bid}) × 100 = ${v}` };
    },
  },
  "cum-delta": {
    title: "Cumulative delta",
    make: (rnd) => {
      const d = [0, 1, 2, 3].map(() => int(rnd, -90, 90)), s = d.reduce((x, y) => x + y, 0);
      return { prompt: `Four candles since midnight have deltas ${d.join(", ")}. What is cumulative delta now?`,
        answer: s, tolerance: 0.01, unit: "coins", how: `${d.map((x) => `(${x})`).join(" + ")} = ${s}` };
    },
  },
  imbalance: {
    title: "When is it an imbalance?",
    make: (rnd) => {
      const ask = 3 * int(rnd, 5, 40);
      return { prompt: `A footprint row shows ${ask} bought at the ask. What is the most that may be sold one row lower for this to be a buy imbalance (3 times)?`,
        answer: ask / 3, tolerance: 0.01, unit: "coins", how: `${ask} ÷ 3 = ${ask / 3}` };
    },
  },
  poc: {
    title: "Find the point of control",
    make: (rnd) => {
      const base = int(rnd, 100, 400);
      const rows = [0, 1, 2, 3].map((k) => ({ price: base + k * 10, bid: int(rnd, 5, 60), ask: int(rnd, 5, 60) }));
      rows[int(rnd, 0, 3)]!.ask += 130;
      const best = rows.reduce((x, r) => (r.bid + r.ask > x.bid + x.ask ? r : x));
      return { prompt: `Rows (sold × bought): ${rows.map((r) => `$${r.price}: ${r.bid} × ${r.ask}`).join("; ")}. At which price is the point of control?`,
        answer: best.price, tolerance: 0.01, unit: "$", how: `Add both numbers in each row. The biggest total, ${best.bid + best.ask}, is at $${best.price}` };
    },
  },
  "node-share": {
    title: "How important is this node?",
    make: (rnd) => {
      const node = int(rnd, 8, 40), rest = int(rnd, 60, 160), v = round((100 * node) / (node + rest), 1);
      return { prompt: `A high volume node holds ${node}k coins. All other prices together hold ${rest}k. What share of all the volume is in the node, in percent? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `${node} ÷ (${node} + ${rest}) = ${v} %` };
    },
  },
  "absorbed-times": {
    title: "How many times the usual amount?",
    make: (rnd) => {
      const before = [0, 1, 2, 3].map(() => int(rnd, 5, 25)), sold = int(rnd, 40, 120), usual = before.reduce((a, b) => a + b, 0) / 4, v = round(sold / usual, 1);
      return { prompt: `Sold at the low of the last four candles: ${before.join(", ")} coins. The new candle: ${sold} coins, and it closes near its high. How many times the usual amount is that? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "×", how: `Usual: (${before.join(" + ")}) ÷ 4 = ${usual}. ${sold} ÷ ${usual} = ${v}` };
    },
  },
  "row-size": {
    title: "What does one row cover?",
    make: (rnd) => {
      const ticks = [10, 50, 100, 500][int(rnd, 0, 3)]!;
      return { prompt: `Bitcoin's tick is $0.10. An orderbook row covers ${ticks} ticks. How many dollars is that?`,
        answer: ticks / 10, tolerance: 0.001, unit: "$", how: `${ticks} × $0.10 = $${ticks / 10}` };
    },
  },
  "after-cost": {
    title: "Is there anything left after costs?",
    make: (rnd) => {
      const win = int(rnd, 45, 65), move = [0.1, 0.2, 0.5, 1][int(rnd, 0, 3)]!, v = round(((2 * win) / 100 - 1) * move - 0.1, 3);
      return { prompt: `You are right ${win} % of the time. Wins and losses are both ${move} %. Costs are 0.10 % per trade, in and out. What is the average result per trade in percent? (three decimals)`,
        answer: v, tolerance: 0.0021, unit: "%", how: `${win / 100} × ${move} − ${round(1 - win / 100)} × ${move} − 0.10 = ${v}` };
    },
  },
  "round-trip": {
    title: "What does a round trip cost?",
    make: (rnd) => {
      const price = 1000 * int(rnd, 20, 90), qty = int(rnd, 1, 9) / 10, v = round(qty * (price * 0.001 + 0.2));
      return { prompt: `Bitcoin costs $${price}. You buy and later sell ${qty} BTC. Commission is 0.05 % each way and slippage $0.10 per coin each way. What does it cost in all, in dollars? Use $${price} for both sides.`,
        answer: v, tolerance: 0.06, unit: "$", how: `${qty} × (2 × 0.0005 × ${price} + 2 × 0.10) = ${v}` };
    },
  },
  "r-result": {
    title: "A result in R",
    make: (rnd) => {
      const entry = 100 * int(rnd, 20, 80), risk = 10 * int(rnd, 2, 12), k = int(rnd, -10, 30) / 10, exit = round(entry + k * risk);
      return { prompt: `You buy at $${entry} with a stop at $${entry - risk} and leave at $${exit}. What is the result in R, before costs? (one decimal)`,
        answer: k + 0, tolerance: 0.051, unit: "R", how: `(${exit} − ${entry}) ÷ ${risk} = ${k + 0}` };
    },
  },
  "position-size": {
    title: "Size from the stop",
    make: (rnd) => {
      const account = 1000 * int(rnd, 5, 50), pct = [0.5, 1, 2][int(rnd, 0, 2)]!, stop = 100 * int(rnd, 3, 20);
      const v = Math.floor((account * pct * 10) / stop + 1e-9) / 1000;
      return { prompt: `Account $${account}, risk ${pct} %, stop $${stop} away on Bitcoin. How many BTC, rounded down to 0.001? Leave out costs.`,
        answer: v, tolerance: 0.0011, unit: "BTC", how: `${(account * pct) / 100} ÷ ${stop} = ${round((account * pct) / 100 / stop, 4)}, rounded down ${v}` };
    },
  },
  "size-after-cost": {
    title: "Size with the costs included",
    make: (rnd) => {
      const risk = 10 * int(rnd, 3, 30), stop = 100 * int(rnd, 3, 15), cost = 10 * int(rnd, 4, 8);
      const v = Math.floor((risk * 1000) / (stop + cost) + 1e-9) / 1000;
      return { prompt: `You may lose $${risk}. The stop is $${stop} away and the round trip costs $${cost} per coin. How many coins, rounded down to 0.001?`,
        answer: v, tolerance: 0.0011, unit: "coins", how: `${risk} ÷ (${stop} + ${cost}) = ${round(risk / (stop + cost), 4)}, rounded down ${v}` };
    },
  },
  leverage: {
    title: "Find the leverage",
    make: (rnd) => {
      const lev = int(rnd, 2, 25), margin = 100 * int(rnd, 2, 30);
      return { prompt: `You hold a position worth $${lev * margin} with a margin of $${margin}. What is the leverage?`,
        answer: lev, tolerance: 0.05, unit: "times", how: `${lev * margin} ÷ ${margin} = ${lev}` };
    },
  },
  liquidation: {
    title: "How far is liquidation?",
    make: (rnd) => {
      const lev = [4, 5, 10, 20, 25, 40, 50][int(rnd, 0, 6)]!, mm = [0.5, 1][int(rnd, 0, 1)]!, v = round(100 / lev - mm);
      return { prompt: `Leverage ${lev} times, maintenance margin ${mm} %. About how many percent must the price move against you until liquidation? (rough formula, without fees)`,
        answer: v, tolerance: 0.051, unit: "%", how: `100 ÷ ${lev} − ${mm} = ${v}` };
    },
  },
  "funding-cost": {
    title: "What does funding cost?",
    make: (rnd) => {
      const value = 1000 * int(rnd, 2, 40), rate = int(rnd, 1, 8) / 100, n = int(rnd, 2, 12), v = round((value * rate * n) / 100);
      return { prompt: `You are long $${value} for ${n} funding payments of +${rate} %. How many dollars do you pay?`,
        answer: v, tolerance: 0.06, unit: "$", how: `${value} × ${rate} % × ${n} = ${v}` };
    },
  },
  expectancy: {
    title: "Expectancy",
    make: (rnd) => {
      const w = 5 * int(rnd, 6, 14), win = 10 * int(rnd, 4, 30), loss = 10 * int(rnd, 4, 20), v = round((w * win - (100 - w) * loss) / 100);
      return { prompt: `Win rate ${w} %, average win $${win}, average loss $${loss}, after costs. What is the expectancy per trade in dollars?`,
        answer: v, tolerance: 0.06, unit: "$", how: `${w / 100} × ${win} − ${round(1 - w / 100)} × ${loss} = ${v}` };
    },
  },
  breakeven: {
    title: "Break-even win rate after costs",
    make: (rnd) => {
      const stop = 100 * int(rnd, 2, 8), target = stop * int(rnd, 2, 4), cost = 10 * int(rnd, 4, 8), l = stop + cost, g = target - cost, v = round((100 * l) / (l + g), 1);
      return { prompt: `Stop $${stop} away, target $${target} away, cost $${cost} per coin in and out. What win rate breaks even? (percent, one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `Loss ${l}, win ${g}: ${l} ÷ ${l + g} = ${v} %` };
    },
  },
  recovery: {
    title: "Getting back to the start",
    make: (rnd) => {
      const loss = int(rnd, 5, 60), v = round(100 / (1 - loss / 100) - 100, 1);
      return { prompt: `An account lost ${loss} %. What gain in percent brings it back to the start? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `100 ÷ ${100 - loss} = ${round(100 / (100 - loss), 3)}, so a gain of ${v} %` };
    },
  },
  streak: {
    title: "A losing streak",
    make: (rnd) => {
      const l = 5 * int(rnd, 8, 13), n = int(rnd, 3, 6), v = round(100 * Math.pow(l / 100, n), 1);
      return { prompt: `A method loses ${l} % of its trades. How likely is it that the next ${n} all lose? (percent, one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `${l / 100} to the power of ${n} = ${v} %` };
    },
  },
  "true-range": {
    title: "True range",
    make: (rnd) => {
      const close = int(rnd, 90, 120), low = int(rnd, 90, 120), high = low + int(rnd, 1, 8);
      const v = Math.max(high - low, Math.abs(high - close), Math.abs(low - close));
      return { prompt: `The last close was ${close}. This candle's high is ${high} and its low ${low}. What is its true range?`,
        answer: v, tolerance: 0.01, unit: "points", how: `The largest of ${high - low}, ${Math.abs(high - close)} and ${Math.abs(low - close)} is ${v}` };
    },
  },
  zscore: {
    title: "How unusual is it?",
    make: (rnd) => {
      const mean = 10 * int(rnd, 10, 60), sd = int(rnd, 4, 20), k = int(rnd, -30, 30) / 10, x = round(mean + k * sd, 1);
      return { prompt: `The recent average is ${mean}, the typical swing (standard deviation) ${sd}. The value is now ${x}. What is its z-score? (one decimal)`,
        answer: k + 0, tolerance: 0.051, unit: "", how: `(${x} − ${mean}) ÷ ${sd} = ${k + 0}` };
    },
  },
  "t-stat": {
    title: "Larger than luck?",
    make: (rnd) => {
      const avg = int(rnd, 4, 30) / 100, sd = int(rnd, 10, 18) / 10, n = [25, 36, 64, 100, 225, 400][int(rnd, 0, 5)]!, v = round((avg / sd) * Math.sqrt(n));
      return { prompt: `The average trade is +${avg} R, trades scatter by ${sd} R, and there are ${n} trades. What is t? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${avg} ÷ ${sd} × √${n} = ${v}` };
    },
  },
  lucky: {
    title: "How many look good by luck?",
    make: (rnd) => {
      const n = 10 * int(rnd, 2, 40), v = round(n * 0.05, 1);
      return { prompt: `You test ${n} ideas that are all useless, at the 5 % level. How many look good by luck, on average?`,
        answer: v, tolerance: 0.051, unit: "", how: `${n} × 0.05 = ${v}` };
    },
  },
  "profit-factor": {
    title: "Profit factor",
    make: (rnd) => {
      const nw = int(rnd, 4, 12), w = int(rnd, 10, 30) / 10, nl = int(rnd, 5, 15), l = int(rnd, 8, 13) / 10, v = round((nw * w) / (nl * l));
      return { prompt: `${nw} wins of ${w} R each and ${nl} losses of ${l} R each. What is the profit factor? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${round(nw * w, 1)} ÷ ${round(nl * l, 1)} = ${v}` };
    },
  },
  "partial-exit": {
    title: "What does a partial exit earn?",
    make: (rnd) => {
      const full = int(rnd, 20, 45), half = int(rnd, 5, 25), none = 100 - full - half, v = round(full * 1.5 - none, 1);
      return { prompt: `Half is sold at +1 R, the rest at +2 R, stop at −1 R. Of 100 trades, ${full} reach +2 R, ${half} reach +1 R and then fall to the stop, ${none} go straight to the stop. What is the sum in R, before costs?`,
        answer: v, tolerance: 0.051, unit: "R", how: `${full} × 1.5 + ${half} × 0 − ${none} × 1 = ${v}` };
    },
  },
  "two-legs": {
    title: "Two strategies together",
    make: (rnd) => {
      const a = 100 * int(rnd, -20, 40), b = 100 * int(rnd, -20, 40), w = 10 * int(rnd, 2, 8), v = round((a * w + b * (100 - w)) / 100);
      return { prompt: `At full size, leg 1 made $${a} and leg 2 made $${b}. Weights are ${w} % and ${100 - w} %. What did the portfolio make, in dollars?`,
        answer: v, tolerance: 0.6, unit: "$", how: `${w / 100} × ${a} + ${round(1 - w / 100)} × ${b} = ${v}` };
    },
  },

  // ---- Quant 1: mathematical foundations (D-110) ----------------------------------------
  "log-return": {
    title: "Log return from two prices",
    make: (rnd) => {
      const p0 = int(rnd, 50, 400), p1 = Math.round(p0 * (0.6 + rnd() * 0.9)), v = round(Math.log(p1 / p0), 4);
      return { prompt: `A price moves from ${p0} to ${p1}. What is the log return? (four decimals)`,
        answer: v, tolerance: 0.00011, unit: "", how: `ln(${p1} ÷ ${p0}) = ${v}` };
    },
  },
  compound: {
    title: "Compound growth of a sequence of returns",
    make: (rnd) => {
      const rs = [0, 1, 2].map(() => int(rnd, -30, 40));
      const v = round((rs.reduce((g, r) => g * (1 + r / 100), 1) - 1) * 100, 2);
      return { prompt: `Three periods return ${rs.map((r) => `${r > 0 ? "+" : ""}${r} %`).join(", ")}. What is the total return in percent? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "%", how: `${rs.map((r) => `(1 ${r < 0 ? "−" : "+"} ${Math.abs(r) / 100})`).join(" × ")} − 1 = ${v} %` };
    },
  },
  bayes: {
    title: "Is an idea that passed the test real?",
    make: (rnd) => {
      const prior = int(rnd, 2, 20), power = 10 * int(rnd, 5, 9), fp = [1, 2, 5, 10][int(rnd, 0, 3)]!;
      const hit = (power / 100) * (prior / 100), v = round((100 * hit) / (hit + (fp / 100) * (1 - prior / 100)), 1);
      return { prompt: `${prior} % of the ideas you test are real. The test passes ${power} % of real ideas and ${fp} % of useless ones. An idea passes. How likely is it to be real, in percent? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `${power / 100} × ${prior / 100} ÷ (${power / 100} × ${prior / 100} + ${fp / 100} × ${round(1 - prior / 100)}) = ${v} %` };
    },
  },
  "z-move": {
    title: "How many standard deviations was the move?",
    make: (rnd) => {
      const vol = round(1 + rnd() * 4, 1), move = round((rnd() < 0.5 ? -1 : 1) * vol * (0.5 + rnd() * 5), 1), v = round(move / vol, 2);
      return { prompt: `Daily volatility is ${vol} % (mean about 0). Today's return is ${move} %. What is its z-score? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${move} ÷ ${vol} = ${v}` };
    },
  },
  "ev-var": {
    title: "Expected value and standard deviation of a trade",
    make: (rnd) => {
      const p = 5 * int(rnd, 6, 14), win = 10 * int(rnd, 5, 30), loss = 10 * int(rnd, 5, 20);
      const ev = (p / 100) * win - (1 - p / 100) * loss;
      const v = round(Math.sqrt((p / 100) * (win - ev) ** 2 + (1 - p / 100) * (-loss - ev) ** 2), 1);
      return { prompt: `A trade wins $${win} with probability ${p} % and loses $${loss} otherwise. What is the standard deviation of its result, in dollars? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "$", how: `mean = ${round(ev, 2)}; √(${p / 100} × (${win} − ${round(ev, 2)})² + ${round(1 - p / 100)} × (−${loss} − ${round(ev, 2)})²) = ${v}` };
    },
  },
  "portfolio-vol": {
    title: "Volatility of a two-asset portfolio",
    make: (rnd) => {
      const s1 = 10 * int(rnd, 2, 9), s2 = 10 * int(rnd, 2, 9), rho = round(int(rnd, -5, 9) / 10, 1), w = 10 * int(rnd, 2, 8);
      const a = w / 100, b = 1 - a;
      const v = round(100 * Math.sqrt(a * a * (s1 / 100) ** 2 + b * b * (s2 / 100) ** 2 + 2 * a * b * rho * (s1 / 100) * (s2 / 100)), 1);
      return { prompt: `${w} % in an asset with ${s1} % volatility, ${100 - w} % in one with ${s2} %, correlation ${rho}. What is the portfolio's volatility in percent? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `√(${a}² × ${s1 / 100}² + ${round(b, 1)}² × ${s2 / 100}² + 2 × ${a} × ${round(b, 1)} × ${rho} × ${s1 / 100} × ${s2 / 100}) = ${v} %` };
    },
  },
  "std-error": {
    title: "Standard error and t-statistic of an average",
    make: (rnd) => {
      const n = [25, 64, 100, 144, 400, 900][int(rnd, 0, 5)]!, sd = round(0.5 + rnd() * 4.5, 1), mean = round(0.05 + rnd() * 0.6, 2);
      const v = round(mean / (sd / Math.sqrt(n)), 2);
      return { prompt: `${n} independent trades average ${mean} % with a standard deviation of ${sd} %. What is the t-statistic of the average? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `SE = ${sd} ÷ √${n} = ${round(sd / Math.sqrt(n), 4)}; t = ${mean} ÷ ${round(sd / Math.sqrt(n), 4)} = ${v}` };
    },
  },
  kelly: {
    title: "Kelly fraction of a bet",
    make: (rnd) => {
      const p = int(rnd, 45, 65), b = [0.8, 1, 1.5, 2, 3][int(rnd, 0, 4)]!;
      const v = round(Math.max(0, 100 * (p / 100 - (1 - p / 100) / b)), 1);
      return { prompt: `A bet wins ${b} times the stake with probability ${p} % and otherwise loses the stake. What is the Kelly fraction in percent of capital? (one decimal; 0 if there is no edge)`,
        answer: v, tolerance: 0.11, unit: "%", how: `max(0, ${p / 100} − ${round(1 - p / 100)} ÷ ${b}) = ${v} %` };
    },
  },
  // ---- Quant 2: statistics and inference (D-111) ----
  "p-value": {
    title: "Two-sided p-value of a t-statistic",
    make: (rnd) => {
      const t = [1.0, 1.28, 1.645, 1.96, 2.33, 2.58, 3.0][int(rnd, 0, 6)]!;
      const v = round(100 * 2 * (1 - normCdf(t)), 1);
      return { prompt: `A test statistic is t = ${t}, approximately normal. What is the two-sided p-value in percent? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `2 × (1 − Φ(${t})) = 2 × ${round(1 - normCdf(t), 4)} = ${v} %` };
    },
  },
  "conf-int": {
    title: "Upper end of a 95 % confidence interval",
    make: (rnd) => {
      const n = [25, 64, 100, 400][int(rnd, 0, 3)]!, sd = int(rnd, 10, 30) / 10, mean = int(rnd, 5, 40) / 100;
      const se = sd / Math.sqrt(n), v = round(mean + 1.96 * se, 3);
      return { prompt: `${n} trades average ${mean} R with a standard deviation of ${sd} R. What is the upper end of the 95 % confidence interval for the average, in R? (three decimals, use 1.96)`,
        answer: v, tolerance: 0.0011, unit: "R", how: `SE = ${sd} ÷ √${n} = ${round(se, 4)}; ${mean} + 1.96 × ${round(se, 4)} = ${v}` };
    },
  },
  bonferroni: {
    title: "Bonferroni threshold",
    make: (rnd) => {
      const m = [10, 20, 25, 50, 100, 200][int(rnd, 0, 5)]!, v = round(5 / m, 4);
      return { prompt: `You test ${m} ideas and want at most a 5 % chance of any false positive. Below what p-value must each one be, in percent? (Bonferroni)`,
        answer: v, tolerance: 0.00011, unit: "%", how: `5 % ÷ ${m} = ${v} %` };
    },
  },
  beta: {
    title: "Regression beta from correlation and volatility",
    make: (rnd) => {
      const rho = int(rnd, 2, 9) / 10, sy = 10 * int(rnd, 3, 12), sx = 10 * int(rnd, 3, 8), v = round(rho * sy / sx, 2);
      return { prompt: `A coin has ${sy} % volatility, the market ${sx} %, and their correlation is ${rho}. What is the coin's beta to the market? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `β = ρ × σ_coin ÷ σ_market = ${rho} × ${sy} ÷ ${sx} = ${v}` };
    },
  },
  shrink: {
    title: "Shrink a backtest Sharpe ratio",
    make: (rnd) => {
      const sr = int(rnd, 10, 30) / 10, years = [1, 2, 4][int(rnd, 0, 2)]!, tau = [0.3, 0.5][int(rnd, 0, 1)]!;
      const s2 = 1 / years, w = tau * tau / (tau * tau + s2), v = round(w * sr, 2);
      return { prompt: `A ${years}-year backtest shows a Sharpe ratio of ${sr} (standard error about 1/√${years}). Your prior for true Sharpe ratios is centred on 0 with a spread of ${tau}. What is the shrunk estimate? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `w = ${tau}² ÷ (${tau}² + ${round(s2, 3)}) = ${round(w, 3)}; ${round(w, 3)} × ${sr} = ${v}` };
    },
  },
  "sample-size": {
    title: "How many trades does a test need?",
    make: (rnd) => {
      const mu = [0.05, 0.1, 0.15, 0.2, 0.25][int(rnd, 0, 4)]!, sd = int(rnd, 8, 20) / 10, v = Math.round(7.84 * (sd / mu) ** 2);
      return { prompt: `An edge of ${mu} R per trade, trades scatter by ${sd} R. About how many trades does a 5 % test with 80 % power need? (use (2.8 × σ ÷ μ)²)`,
        answer: v, tolerance: 1, unit: "", how: `(2.8 × ${sd} ÷ ${mu})² = ${v}` };
    },
  },
  // ---- Quant 3: time series (D-112) ----
  "half-life": {
    title: "Half-life of mean reversion",
    make: (rnd) => {
      const phi = [0.5, 0.7, 0.8, 0.85, 0.9, 0.95, 0.97, 0.99][int(rnd, 0, 7)]!, v = round(Math.log(0.5) / Math.log(phi), 1);
      return { prompt: `A series follows an AR(1) with φ = ${phi} per day. What is the half-life of a deviation in days? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "", how: `ln 0.5 ÷ ln ${phi} = ${v}` };
    },
  },
  "ar-forecast": {
    title: "Forecast of a mean-reverting series",
    make: (rnd) => {
      const mu = int(rnd, 0, 4), x = mu + int(rnd, 3, 12), phi = [0.5, 0.6, 0.7, 0.8, 0.9][int(rnd, 0, 4)]!, k = int(rnd, 1, 5);
      const v = round(mu + phi ** k * (x - mu), 2);
      return { prompt: `An AR(1) has mean ${mu} and φ = ${phi}. Today's value is ${x}. What is the expected value ${k} step${k > 1 ? "s" : ""} ahead? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${mu} + ${phi}^${k} × (${x} − ${mu}) = ${v}` };
    },
  },
  "ewma-update": {
    title: "Update an EWMA variance",
    make: (rnd) => {
      const lam = [0.9, 0.94, 0.97][int(rnd, 0, 2)]!, vol = int(rnd, 1, 5), r = int(rnd, -8, 8) || 6;
      const v = round(lam * vol * vol + (1 - lam) * r * r, 2);
      return { prompt: `EWMA with λ = ${lam}. Yesterday's volatility estimate was ${vol} % (variance ${vol * vol} %²), and yesterday's return was ${r} %. What is today's variance estimate in %²? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${lam} × ${vol * vol} + ${round(1 - lam)} × ${r * r} = ${v}` };
    },
  },
  "garch-long-run": {
    title: "Long-run volatility of a GARCH model",
    make: (rnd) => {
      const a = [0.05, 0.08, 0.1][int(rnd, 0, 2)]!, b = [0.8, 0.85, 0.88][int(rnd, 0, 2)]!, lr = int(rnd, 1, 9);   // long-run variance in %²
      const omega = round(lr * (1 - a - b), 4), v = round(Math.sqrt(omega / (1 - a - b)), 2);
      return { prompt: `A GARCH(1,1) on daily returns in percent has ω = ${omega}, α = ${a}, β = ${b}. What is its long-run daily volatility in percent? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "%", how: `√(${omega} ÷ (1 − ${a} − ${b})) = √${round(omega / (1 - a - b), 3)} = ${v} %` };
    },
  },
  "garch-forecast": {
    title: "GARCH variance forecast several days ahead",
    make: (rnd) => {
      const lr = int(rnd, 2, 6), now = lr + int(rnd, 4, 20), p = [0.9, 0.95, 0.98][int(rnd, 0, 2)]!, k = [2, 5, 10, 20][int(rnd, 0, 3)]!;
      const v = round(lr + p ** (k - 1) * (now - lr), 2);
      return { prompt: `A GARCH model has long-run variance ${lr} %², persistence α + β = ${p}, and tomorrow's variance forecast is ${now} %². What is the variance forecast for day ${k} from now, in %²? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${lr} + ${p}^${k - 1} × (${now} − ${lr}) = ${v}` };
    },
  },
  "vol-scale": {
    title: "Scale volatility with the square root of time",
    make: (rnd) => {
      const d = round(1 + rnd() * 4, 1), days = [7, 30, 90, 365][int(rnd, 0, 3)]!, v = round(d * Math.sqrt(days), 1);
      return { prompt: `Daily volatility is ${d} % and returns are independent. What is the volatility over ${days} days, in percent? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `${d} × √${days} = ${v} %` };
    },
  },
  // ---- Quant 4: stochastic calculus and derivatives (D-113) ----
  "gbm-median": {
    title: "Median growth under geometric Brownian motion",
    make: (rnd) => {
      const mu = int(rnd, 0, 30), sigma = 10 * int(rnd, 2, 10), v = round(mu - (sigma * sigma) / 200, 1);
      return { prompt: `A price follows GBM with expected return μ = ${mu} % and volatility σ = ${sigma} % a year. At what yearly rate does the median price grow, in percent? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `μ − σ²/2 = ${mu} − ${sigma / 100}² ÷ 2 × 100 = ${v} %` };
    },
  },
  "put-call-parity": {
    title: "Put–call parity",
    make: (rnd) => {
      const s = 10 * int(rnd, 8, 12), k = 10 * int(rnd, 8, 12), c = int(rnd, 5, 30), v = round(c - s + k, 2);
      return { prompt: `Interest rates are zero. A call with strike ${k} costs ${c}, and the spot price is ${s}. What must the put with the same strike and expiry cost?`,
        answer: v, tolerance: 0.011, unit: "", how: `P = C − S + K = ${c} − ${s} + ${k} = ${v}` };
    },
  },
  "risk-neutral": {
    title: "Risk-neutral probability in a one-step tree",
    make: (rnd) => {
      const u = round(1 + int(rnd, 5, 30) / 100), d = round(1 - int(rnd, 5, 30) / 100), v = round((1 - d) / (u - d), 3);
      return { prompt: `In one step the price either rises by the factor ${u} or falls by the factor ${d}. The interest rate is zero. What is the risk-neutral probability of the up move? (three decimals)`,
        answer: v, tolerance: 0.0011, unit: "", how: `q = (1 − ${d}) ÷ (${u} − ${d}) = ${v}` };
    },
  },
  "atm-option": {
    title: "Quick value of an at-the-money option",
    make: (rnd) => {
      const s = 1000 * int(rnd, 20, 100), sigma = 10 * int(rnd, 3, 10), days = [7, 14, 30, 90][int(rnd, 0, 3)]!;
      const v = Math.round(0.4 * s * (sigma / 100) * Math.sqrt(days / 365));
      return { prompt: `Spot ${s}, implied volatility ${sigma} %, ${days} days to expiry, rates zero. Using the rule 0.4 × S × σ × √T, roughly what is the at-the-money call worth? (whole number)`,
        answer: v, tolerance: Math.min(4, Math.max(1, Math.round(v * 0.002))), unit: "", how: `0.4 × ${s} × ${sigma / 100} × √(${days}/365) ≈ ${v}` };
    },
  },
  "delta-hedge": {
    title: "Coins needed to delta-hedge",
    make: (rnd) => {
      const n = int(rnd, 2, 40), delta = int(rnd, 10, 90) / 100, v = round(n * delta, 2);
      return { prompt: `You sold ${n} calls, each on 1 coin, with delta ${delta}. How many coins must you buy to be delta-neutral? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${n} × ${delta} = ${v}` };
    },
  },
  "funding-annual": {
    title: "Annualise a funding rate",
    make: (rnd) => {
      const f = [0.005, 0.01, 0.02, 0.03, 0.05, 0.1][int(rnd, 0, 5)]!, v = round(f * 3 * 365, 2);
      return { prompt: `A perpetual pays ${f} % funding every 8 hours. What is that per year, in percent, without compounding? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "%", how: `${f} % × 3 × 365 = ${v} %` };
    },
  },
  // ---- Quant 5: portfolios and risk (D-114) ----
  diversification: {
    title: "Volatility of an equally weighted basket",
    make: (rnd) => {
      const n = [2, 5, 10, 20, 50][int(rnd, 0, 4)]!, sigma = 10 * int(rnd, 2, 9), rho = int(rnd, 0, 9) / 10;
      const v = round(sigma * Math.sqrt(1 / n + (1 - 1 / n) * rho), 1);
      return { prompt: `${n} assets, each with ${sigma} % volatility and pairwise correlation ${rho}, equally weighted. What is the basket's volatility in percent? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `${sigma} × √(1/${n} + (1 − 1/${n}) × ${rho}) = ${v} %` };
    },
  },
  "inverse-vol": {
    title: "Inverse-volatility weight",
    make: (rnd) => {
      const a = 10 * int(rnd, 1, 8), b = 10 * int(rnd, 1, 8), v = round(100 * (1 / a) / (1 / a + 1 / b), 1);
      return { prompt: `Two strategies have ${a} % and ${b} % volatility. With inverse-volatility weights, what weight does the first get, in percent? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `(1/${a}) ÷ (1/${a} + 1/${b}) = ${v} %` };
    },
  },
  "var-normal": {
    title: "Normal 99 % value at risk",
    make: (rnd) => {
      const sigma = round(1 + rnd() * 5, 1), value = 10000 * int(rnd, 1, 50), v = Math.round(2.326 * sigma / 100 * value);
      return { prompt: `A position of ${value} has daily volatility ${sigma} % and mean zero. Using z = 2.326, what is the normal one-day 99 % VaR in money? (whole number)`,
        answer: v, tolerance: Math.min(4, Math.max(1, Math.round(v * 0.001))), unit: "", how: `2.326 × ${sigma} % × ${value} = ${v}` };
    },
  },
  "kelly-growth": {
    title: "Continuous Kelly leverage",
    make: (rnd) => {
      const mu = 5 * int(rnd, 1, 10), sigma = 10 * int(rnd, 2, 8), v = round((mu / 100) / (sigma / 100) ** 2, 2);
      return { prompt: `A strategy has ${mu} % expected excess return and ${sigma} % volatility a year. What is the continuous Kelly leverage μ/σ²? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${mu / 100} ÷ ${sigma / 100}² = ${v}` };
    },
  },
  "hedge-size": {
    title: "Size of a beta hedge",
    make: (rnd) => {
      const value = 10000 * int(rnd, 1, 20), beta = int(rnd, 5, 20) / 10, v = Math.round(value * beta);
      return { prompt: `A basket worth ${value} has beta ${beta} to bitcoin. How much bitcoin (in money) do you short to make it market-neutral?`,
        answer: v, tolerance: 1, unit: "", how: `${value} × ${beta} = ${v}` };
    },
  },
  "sharpe-annual": {
    title: "Annualise a daily Sharpe ratio",
    make: (rnd) => {
      const m = int(rnd, 1, 20) / 100, s = round(0.5 + rnd() * 3.5, 1), v = round((m / s) * Math.sqrt(365), 2);
      return { prompt: `Daily returns average ${m} % with ${s} % volatility, independent from day to day. What is the annualised Sharpe ratio (365 days)? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${m} ÷ ${s} × √365 = ${v}` };
    },
  },
  // ---- Quant 6: machine learning (D-119) ----
  "ridge-1d": {
    title: "A one-feature ridge coefficient",
    make: (rnd) => {
      const sxy = int(rnd, 10, 80), sxx = int(rnd, 50, 200), lam = 10 * int(rnd, 1, 20), v = round(sxy / (sxx + lam), 3);
      return { prompt: `One standardised feature: Σxy = ${sxy}, Σx² = ${sxx}. What is the ridge coefficient with λ = ${lam}? (three decimals)`,
        answer: v, tolerance: 0.0011, unit: "", how: `${sxy} ÷ (${sxx} + ${lam}) = ${v} (least squares would give ${round(sxy / sxx, 3)})` };
    },
  },
  "log-loss": {
    title: "Log loss of one forecast",
    make: (rnd) => {
      const p = int(rnd, 55, 95) / 100, hit = rnd() < 0.5, v = round(-Math.log(hit ? p : 1 - p), 3);
      return { prompt: `A model gives a ${Math.round(p * 100)} % probability that the price rises. It ${hit ? "rises" : "falls"}. What is the log loss of this forecast? (three decimals)`,
        answer: v, tolerance: 0.0011, unit: "", how: `−ln(${hit ? p : round(1 - p, 2)}) = ${v}` };
    },
  },
  precision: {
    title: "Precision of a trade filter",
    make: (rnd) => {
      const tp = int(rnd, 10, 60), fp = int(rnd, 5, 40), v = round((100 * tp) / (tp + fp), 1);
      return { prompt: `A filter flagged ${tp + fp} trades: ${tp} worked, ${fp} did not. What is its precision, in %? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `${tp} ÷ ${tp + fp} = ${v} %` };
    },
  },
  "ic-tstat": {
    title: "t-statistic of an information coefficient",
    make: (rnd) => {
      const ic = int(rnd, 1, 8) / 100, n = 100 * int(rnd, 2, 20), v = round(ic * Math.sqrt((n - 2) / (1 - ic * ic)), 2);
      return { prompt: `A feature has a rank IC of ${ic} over ${n} observations. What is its t-statistic, t = IC·√((n − 2)/(1 − IC²))? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${ic} × √(${n - 2} ÷ ${round(1 - ic * ic, 4)}) = ${v}` };
    },
  },
  "fundamental-law": {
    title: "The fundamental law",
    make: (rnd) => {
      const ic = int(rnd, 1, 10) / 100, N = int(rnd, 2, 20) ** 2, v = round(ic * Math.sqrt(N), 2);
      return { prompt: `A forecast has IC ${ic} and is applied to ${N} independent bets per period. Roughly what is the information ratio per period? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `IR ≈ IC × √breadth = ${ic} × √${N} = ${v}` };
    },
  },
  "corr-distance": {
    title: "Correlation distance",
    make: (rnd) => {
      const rho = int(rnd, -9, 9) / 10, v = round(Math.sqrt(2 * (1 - rho)), 3);
      return { prompt: `Two coins have a correlation of ${rho}. What is their correlation distance √(2(1 − ρ))? (three decimals)`,
        answer: v, tolerance: 0.0011, unit: "", how: `√(2 × ${round(1 - rho, 1)}) = ${v}` };
    },
  },
  // ---- Quant 7: research craft and microstructure (D-120) ----
  "roll-spread": {
    title: "Roll's spread estimator",
    make: (rnd) => {
      const s = int(rnd, 2, 20) / 10, c = round(-(s * s) / 4, 4);
      return { prompt: `Consecutive trade price changes have an autocovariance of ${c}. What spread does Roll's estimator give? (two decimals)`,
        answer: round(s, 2), tolerance: 0.011, unit: "", how: `2 × √${-c} = ${round(s, 2)}` };
    },
  },
  "sqrt-impact": {
    title: "Square-root impact",
    make: (rnd) => {
      const sig = int(rnd, 2, 6), pct = [0.25, 1, 4, 9, 16][int(rnd, 0, 4)]!, v = round(sig * Math.sqrt(pct / 100), 2);
      return { prompt: `Daily volatility ${sig} %, an order of ${pct} % of daily volume, Y = 1. What is the expected impact, in %? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "%", how: `${sig} % × √(${pct / 100}) = ${v} %` };
    },
  },
  "kyle-impact": {
    title: "Kyle's lambda",
    make: (rnd) => {
      const lam = int(rnd, 1, 9) / 100, flow = 50 * int(rnd, 1, 20), v = round(lam * flow, 2);
      return { prompt: `Kyle's lambda is ${lam} per unit of net order flow. Net buying of ${flow} units moves the price by how much? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `${lam} × ${flow} = ${v}` };
    },
  },
  "gm-spread": {
    title: "Glosten–Milgrom spread",
    make: (rnd) => {
      const lo = int(rnd, 95, 99), gap = int(rnd, 1, 6) * 2, pi = int(rnd, 1, 6) / 10, v = round(pi * gap, 2);
      return { prompt: `An asset is worth ${lo} or ${lo + gap} with equal chance, and ${Math.round(pi * 100)} % of traders know which. What is the Glosten–Milgrom spread? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `π × (V_H − V_L) = ${pi} × ${gap} = ${v}` };
    },
  },
  "reservation-price": {
    title: "Avellaneda–Stoikov reservation price",
    make: (rnd) => {
      const s = 100, q = int(rnd, -5, 5), g = int(rnd, 1, 5) / 10, v2 = int(rnd, 1, 4), v = round(s - q * g * v2, 2);
      return { prompt: `Mid 100, inventory ${q}, risk aversion ${g}, variance ${v2} per unit time, one unit of time left. What is the reservation price? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `100 − ${q} × ${g} × ${v2} × 1 = ${v}` };
    },
  },
  "min-sharpe": {
    title: "Years needed for a Sharpe ratio",
    make: (rnd) => {
      const sr = [0.4, 0.5, 0.8, 1, 1.5, 2][int(rnd, 0, 5)]!, v = round((2 / sr) ** 2, 2);
      return { prompt: `A strategy has a true annual Sharpe ratio of ${sr}. How many years of data give an expected t-statistic of 2? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "years", how: `(2 ÷ ${sr})² = ${v}` };
    },
  },
  // ---- Exchange risk and taxes (phase 7), Quant 8: documented edges (D-133) ----
  "custody-loss": {
    title: "What an exchange can cost you",
    make: (rnd) => {
      const share = 10 * int(rnd, 2, 10), chance = int(rnd, 1, 5), lost = 10 * int(rnd, 3, 10), v = round(share * chance * lost / 10000, 2);
      return { prompt: `${share} % of your money is on one exchange. You guess a ${chance} % chance a year that it fails, and that ${lost} % would then be lost. What does that cost on average per year, in % of all your money? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "%", how: `${share / 100} × ${chance} % × ${lost / 100} = ${v} %` };
    },
  },
  "tax-reserve": {
    title: "How much to put aside for tax",
    make: (rnd) => {
      const gain = 500 * int(rnd, 3, 40), v = round((gain - 1000) * 0.26375, 2);
      return { prompt: `Futures gains of €${gain} in a year, an allowance of €1000 not used elsewhere, and a rate of 26.375 %. How much tax do you put aside, in euros? (two decimals)`,
        answer: v, tolerance: 0.6, unit: "€", how: `(${gain} − 1000) × 26.375 % = ${v}` };
    },
  },
  "vol-weight": {
    title: "Size a position by its volatility",
    make: (rnd) => {
      const target = 10 * int(rnd, 1, 4), vol = 10 * int(rnd, 5, 15), v = round(target / vol * 100, 1);
      return { prompt: `A coin moves ${vol} % a year and the position should move ${target} %. What share of the capital goes into it, in %? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "%", how: `${target} ÷ ${vol} = ${v} %` };
    },
  },
  "carry-days": {
    title: "Days until a carry trade has paid its costs",
    make: (rnd) => {
      const fee = int(rnd, 2, 8) / 100, rate = int(rnd, 1, 6) / 200, v = round(4 * fee / (3 * rate), 1);
      return { prompt: `Opening and closing two legs costs ${fee} % per trade. Funding is ${rate} % every 8 hours. After how many days has the funding paid the costs? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "days", how: `4 × ${fee} ÷ (3 × ${rate}) = ${v}` };
    },
  },
  "turnover-cost": {
    title: "What rebalancing costs in a year",
    make: (rnd) => {
      const traded = 10 * int(rnd, 2, 15), fee = int(rnd, 2, 10) / 100, v = round(traded / 100 * fee * 52, 2);
      return { prompt: `A strategy trades ${traded} % of its capital every week and pays ${fee} % on everything it trades. What does that cost in 52 weeks, in % of the capital? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "%", how: `${traded / 100} × ${fee} % × 52 = ${v} %` };
    },
  },
  "short-liquidation": {
    title: "Liquidation price of a short",
    make: (rnd) => {
      const lev = int(rnd, 2, 10), mm = [0.5, 1, 2][int(rnd, 0, 2)]!, v = round(100 * (1 + 1 / lev) / (1 + mm / 100), 2);
      return { prompt: `You short at 100 with ${lev} times leverage. The maintenance margin is ${mm} % of the position's current value. At which price are you liquidated? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: `100 × (1 + 1 ÷ ${lev}) ÷ (1 + ${mm / 100}) = ${v}` };
    },
  },
  // ---- options, rates and the world (D-144)
  "gamma-hedge": {
    title: "How much do firms trade on the way?",
    make: (rnd) => {
      const gamma = int(rnd, 2, 24) * (rnd() < 0.5 ? -10 : 10), move = int(rnd, 2, 12) * (rnd() < 0.5 ? -0.5 : 0.5), v = round(-gamma * move, 0);
      return { prompt: `Net gamma is ${plus(gamma)} million $ per 1 % move. The price ${move > 0 ? "rises" : "falls"} by ${Math.abs(move)} %. For how many million dollars do hedging firms buy (plus) or sell (minus) on the way?`,
        answer: v, tolerance: 0.6, unit: "million $",
        how: `Size: ${Math.abs(gamma)} × ${Math.abs(move)} = ${Math.abs(v)}. ${gamma > 0 ? "With gamma above zero they trade against the move" : "With gamma below zero they trade along with the move"}, so they ${v > 0 ? "buy" : "sell"}: ${plus(v)}` };
    },
  },
  "option-payout": {
    title: "What do the options pay out?",
    make: (rnd) => {
      const low = int(rnd, 36, 48), gap = int(rnd, 2, 5), price = low + int(rnd, 1, gap - 1), high = low + gap, calls = int(rnd, 1, 9) * 100, puts = int(rnd, 1, 9) * 100, v = calls * (price - low) + puts * (high - price);
      return { prompt: `At expiry the price is ${price},000. Open are ${calls} calls with strike ${low},000 and ${puts} puts with strike ${high},000, one coin each. What do they pay out together, in thousand dollars?`,
        answer: v, tolerance: 0.6, unit: "thousand $", how: `Calls: ${calls} × ${price - low} = ${calls * (price - low)}. Puts: ${puts} × ${high - price} = ${puts * (high - price)}. Together ${v}` };
    },
  },
  "vanna-hedge": {
    title: "Volatility moves: what do firms do?",
    make: (rnd) => {
      const vanna = int(rnd, 1, 12) * (rnd() < 0.7 ? -1 : 1), move = int(rnd, 1, 8) * (rnd() < 0.5 ? -1 : 1), v = round(vanna * move, 0);
      return { prompt: `Vanna is ${plus(vanna)} million $ per point of volatility. Volatility ${move > 0 ? "rises" : "falls"} by ${Math.abs(move)} point${Math.abs(move) === 1 ? "" : "s"}. For how many million dollars do firms buy (plus) or sell (minus)?`,
        answer: v, tolerance: 0.1, unit: "million $", how: `(${plus(vanna)}) × (${plus(move)}) = ${plus(v)}: they ${v > 0 ? "buy" : "sell"}` };
    },
  },
  "charm-wait": {
    title: "A day passes: what is bought back?",
    make: (rnd) => {
      const n = int(rnd, 2, 12) * 500, from = int(rnd, 20, 40), to = from - int(rnd, 3, 12), v = round(n * (from - to) / 100, 0), two = (x: number) => (x / 100).toFixed(2);
      return { prompt: `A firm owns ${n} calls above the price and has sold coins short against them. In one quiet day their delta falls from ${two(from)} to ${two(to)}. How many coins does it buy back?`,
        answer: v, tolerance: 0.6, unit: "coins", how: `${n} × (${two(from)} − ${two(to)}) = ${v}` };
    },
  },
  "premium-score": {
    title: "Which way does the money lean?",
    make: (rnd) => {
      const cb = int(rnd, 2, 40) * 10, ps = int(rnd, 2, 40) * 10, pb = int(rnd, 2, 40) * 10, cs = int(rnd, 2, 40) * 10, all = cb + ps + pb + cs, v = round((100 * (cb + ps)) / all, 0);
      return { prompt: `In 30 minutes, in thousand dollars: calls bought ${cb}, puts sold ${ps}, puts bought ${pb}, calls sold ${cs}. Where does the dial from 0 to 100 stand? (whole number)`,
        answer: v, tolerance: 0.6, unit: "", how: `Gains when the price rises: ${cb} + ${ps} = ${cb + ps}. All: ${all}. 100 × ${cb + ps} ÷ ${all} = ${v}` };
    },
  },
  "day-move": {
    title: "From a year to one day",
    make: (rnd) => {
      const vol = int(rnd, 30, 95), v = round(vol / Math.sqrt(365), 1);
      return { prompt: `Options expect a volatility of ${vol} % a year. How large is one usual move for a day, in percent? (one decimal; the square root of 365 is 19.1)`,
        answer: v, tolerance: 0.06, unit: "%", how: `${vol} ÷ 19.1 = ${v}` };
    },
  },
  "adds-up": {
    title: "What does one part add to inflation?",
    make: (rnd) => {
      const weight = int(rnd, 3, 60), change = int(rnd, -60, 150) / 10, v = round((weight * change) / 100);
      return { prompt: `A part is ${weight} % of all spending, and its prices changed by ${plus(change)} % over a year. How many percentage points does it add to inflation? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "points", how: `${weight} % of ${plus(change)} = ${plus(v)}` };
    },
  },
  "yearly-pace": {
    title: "From a month to a year",
    make: (rnd) => {
      const m = int(rnd, 1, 9) / 10, v = round((Math.pow(1 + m / 100, 12) - 1) * 100, 1);
      return { prompt: `Prices rose by ${m} % this month. If every month were like this one, how much would they rise in a year, in percent? (one decimal)`,
        answer: v, tolerance: 0.51, unit: "%", how: `${(1 + m / 100).toFixed(3)} multiplied by itself 12 times, minus 1 = ${v} %. The quick way, 12 × ${m} = ${round(12 * m, 1)}, is close enough` };
    },
  },
  "curve-gap": {
    title: "What did the curve do?",
    make: (rnd) => {
      const two = int(rnd, 30, 50) / 10, ten = round(two + int(rnd, -5, 9) / 10, 1), a = int(rnd, -12, 12) / 10, b = int(rnd, -12, 12) / 10, v = round(b - a, 1);
      return { prompt: `Over a year the 2-year yield went from ${two.toFixed(1)} to ${(two + a).toFixed(1)} %, the 10-year yield from ${ten.toFixed(1)} to ${(ten + b).toFixed(1)} %. By how many points did the gap "10 years minus 2 years" change?`,
        answer: v, tolerance: 0.06, unit: "points", how: `Before ${plus(round(ten - two, 1))}, now ${plus(round(ten + b - two - a, 1))}: a change of ${plus(v)}. The curve got ${v > 0 ? "steeper" : v < 0 ? "flatter" : "neither steeper nor flatter"}` };
    },
  },
  "priced-in": {
    title: "What inflation is priced in?",
    make: (rnd) => {
      const real = int(rnd, -5, 30) / 10, extra = int(rnd, 15, 30) / 10, plain = round(real + extra, 1);
      return { prompt: `A ten-year government loan pays ${plain.toFixed(1)} %. The same loan with protection against inflation pays ${plus(real)} % on top of inflation. What yearly inflation is priced in, in percent?`,
        answer: extra, tolerance: 0.06, unit: "%", how: `${plain.toFixed(1)} − (${plus(real)}) = ${extra.toFixed(1)}` };
    },
  },
  "later-rate": {
    title: "What do the later months pay?",
    make: (rnd) => {
      const first = int(rnd, 300, 500) / 100, second = round(first + int(rnd, -30, 30) / 100), v = round(2 * second - first);
      return { prompt: `A bill of three months pays ${first.toFixed(2)} % a year, a bill of six months ${second.toFixed(2)} %. What do the second three months pay on their own, in percent a year? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "%", how: `The six months are the average of both halves: 2 × ${second.toFixed(2)} − ${first.toFixed(2)} = ${v.toFixed(2)}` };
    },
  },
  "meeting-odds": {
    title: "How likely is a step?",
    make: (rnd) => {
      const priced = int(rnd, 1, 24) / 100, v = round(priced * 400, 0);
      return { prompt: `For the next decision ${plus(priced)} is priced in, and only "no change" and "+0.25" seem possible. How likely is the step, in percent?`,
        answer: v, tolerance: 0.6, unit: "%", how: `${priced.toFixed(2)} ÷ 0.25 = ${v} %` };
    },
  },
  "against-usual": {
    title: "Much or little for the season?",
    make: (rnd) => {
      const usual = int(rnd, 380, 480), now = usual + int(rnd, -45, 45), v = round((now / usual - 1) * 100, 1);
      return { prompt: `${now} million barrels are in storage. In the same week of the past five years it was ${usual} on average. How far from usual is that, in percent? (one decimal)`,
        answer: v, tolerance: 0.06, unit: "%", how: `${now} ÷ ${usual} − 1 = ${plus(v)} %` };
    },
  },
  "other-currency": {
    title: "The same coin in another currency",
    make: (rnd) => {
      const coin = int(rnd, -12, 12) / 2, euro = int(rnd, 1, 8) * (rnd() < 0.5 ? -0.5 : 0.5), v = round(((1 + coin / 100) / (1 + euro / 100) - 1) * 100, 1);
      return { prompt: `A coin changed by ${plus(coin)} % in dollars. In the same time the euro changed by ${plus(euro)} % against the dollar. By how much did the coin change in euros, in percent? (one decimal)`,
        answer: v, tolerance: 0.21, unit: "%", how: `${(1 + coin / 100).toFixed(3)} ÷ ${(1 + euro / 100).toFixed(3)} − 1 = ${plus(v)} %. The quick way, ${plus(coin)} − (${plus(euro)}) = ${plus(round(coin - euro, 1))}, is close` };
    },
  },
  detour: {
    title: "How much longer is the way around?",
    make: (rnd) => {
      const miles = int(rnd, 24, 50) * 100, speed = int(rnd, 11, 16), v = round(miles / speed / 24, 1);
      return { prompt: `The way around a closed strait is ${miles} sea miles longer. The tanker sails ${speed} knots, which are sea miles an hour. How many days longer is it on the way? (one decimal)`,
        answer: v, tolerance: 0.11, unit: "days", how: `${miles} ÷ ${speed} = ${round(miles / speed, 0)} hours, ÷ 24 = ${v} days` };
    },
  },
  "dividend-rate": {
    title: "What does a dividend do to a short position?",
    make: (rnd) => {
      const price = int(rnd, 40, 400), pays = int(rnd, 10, 150) / 100, size = int(rnd, 2, 20) * 1000, v = round(size * pays / price);
      return { prompt: `A share costs $${price} and pays a dividend of $${pays.toFixed(2)}. You are short for ${size} dollars when the dividend is booked. How many dollars do you pay?`,
        answer: v, tolerance: 0.03, unit: "$", how: `${pays.toFixed(2)} ÷ ${price} = ${round(pays / price * 100, 3)} % of ${size} dollars = $${v}` };
    },
  },
  "split-convert": {
    title: "Which price belongs on the chart after a split?",
    make: (rnd) => {
      const ratio = [2, 3, 4, 5, 8, 10, 20][int(rnd, 0, 6)]!, reverse = rnd() < 0.35, price = reverse ? int(rnd, 10, 90) / 10 : int(rnd, 200, 900), v = round(reverse ? price * ratio : price / ratio, 2);
      return { prompt: `The day before the split the contract closed at ${price}. ${reverse ? `${ratio} old shares became 1 new one` : `1 old share became ${ratio} new ones`}. Which price is comparable with today's? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "", how: reverse ? `One new share is ${ratio} old ones: ${price} × ${ratio} = ${v}` : `One new share is a ${ratio}th of an old one: ${price} ÷ ${ratio} = ${v}` };
    },
  },
  "night-split": {
    title: "The night and the session",
    make: (rnd) => {
      const close = int(rnd, 80, 300), open = round(close * (1 + int(rnd, -40, 40) / 1000)), end = round(open * (1 + int(rnd, -30, 30) / 1000)), night = rnd() < 0.5, v = round(((night ? open / close : end / open) - 1) * 100, 2);
      return { prompt: `A contract stood at ${close.toFixed(2)} when its exchange closed, at ${open.toFixed(2)} at the next opening and at ${end.toFixed(2)} at the close after that. How large was the move of the ${night ? "night" : "session"}, in percent? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "%", how: night ? `${open.toFixed(2)} ÷ ${close.toFixed(2)} − 1 = ${plus(v)} %` : `${end.toFixed(2)} ÷ ${open.toFixed(2)} − 1 = ${plus(v)} %` };
    },
  },
  "usual-moves": {
    title: "How unusual is a move over many days?",
    make: (rnd) => {
      const day = int(rnd, 8, 60) / 10, days = [4, 9, 16, 25][int(rnd, 0, 3)]!, times = int(rnd, 5, 30) / 10, move = round(day * Math.sqrt(days) * times, 1), v = round(move / (day * Math.sqrt(days)), 1);
      return { prompt: `A market usually moves ${day.toFixed(1)} % a day. In ${days} days it rose by ${move.toFixed(1)} %. How many usual moves is that? (one decimal)`,
        answer: v, tolerance: 0.06, unit: "times", how: `Usual for ${days} days: ${day.toFixed(1)} × √${days} = ${round(day * Math.sqrt(days), 1)} %. ${move.toFixed(1)} ÷ ${round(day * Math.sqrt(days), 1)} = ${v}` };
    },
  },
  "daily-multiple": {
    title: "Up and down again with a multiple",
    make: (rnd) => {
      const r = int(rnd, 2, 12), l = [2, 3, -1, -2][int(rnd, 0, 3)]!, first = rnd() < 0.5 ? 1 : -1, v = round(((1 + first * l * r / 100) * (1 - first * l * r / 100) - 1) * 100, 2);
      return { prompt: `A stock ${first > 0 ? "rises" : "falls"} by ${r} % on one day and ${first > 0 ? "falls" : "rises"} by ${r} % on the next. A fund makes ${plus(l)} times its move every day. What did the fund do over both days, in percent? (two decimals)`,
        answer: v, tolerance: 0.011, unit: "%", how: `(1 ${first * l > 0 ? "+" : "−"} ${Math.abs(l * r) / 100}) × (1 ${first * l > 0 ? "−" : "+"} ${Math.abs(l * r) / 100}) − 1 = ${plus(v)} %. The stock itself: ${plus(round(-r * r / 100, 2))} %` };
    },
  },
  "payments-held": {
    title: "What did holding cost?",
    make: (rnd) => {
      const days = int(rnd, 3, 40), rate = int(rnd, 2, 30) / 1000 * (rnd() < 0.3 ? -1 : 1), size = int(rnd, 1, 20) * 1000, long = rnd() < 0.6, v = round((long ? -1 : 1) * size * rate / 100 * days * 3);
      return { prompt: `You hold a ${long ? "long" : "short"} position of ${size} dollars for ${days} days. Three times a day ${plus(rate)} % is paid. How many dollars did you receive? (minus if you paid)`,
        answer: v, tolerance: Math.max(0.02, Math.abs(v) * 0.002), unit: "$", how: `${days * 3} payments of ${plus(rate)} % of ${size} dollars: ${round(size * Math.abs(rate) / 100 * days * 3)} dollars, and with ${rate > 0 ? "a positive rate longs pay" : "a negative rate shorts pay"}` };
    },
  },
  "edge-cases": {
    title: "How many of them count?",
    make: (rnd) => {
      const h = int(rnd, 2, 6), at = [...new Set(Array.from({ length: 8 }, () => int(rnd, 1, 30)))].sort((a, b) => a - b), used: number[] = [];
      for (const t of at) if (!used.length || t >= used[used.length - 1]! + h + 1) used.push(t);
      return { prompt: `The condition is true at the close of candles ${at.join(", ")}. You hold for ${h} candles and never two positions at once. How many cases count?`,
        answer: used.length, tolerance: 0, unit: "cases", how: `After a case at candle t the next one can be decided at candle t + ${h} + 1 at the earliest. These count: ${used.join(", ")}` };
    },
  },
  "edge-net": {
    title: "What is left of it?",
    make: (rnd) => {
      const move = int(rnd, 5, 80) / 100, any = int(rnd, -10, 20) / 100, fee = int(rnd, 2, 5) / 100, slip = int(rnd, 1, 3) / 100, up = rnd() < 0.6, v = round(move - 2 * (fee + slip));
      return { prompt: `After your ${up ? "signal to buy" : "signal to sell short"} the price ${up ? "rose" : "fell"} by ${move} % on average, after any moment it changed by ${plus(any)} %. Every order costs a fee of ${fee} % and slippage of ${slip} %. How many percent are left per trade?`,
        answer: v, tolerance: 0.0051, unit: "%", how: `${move} − 2 × (${fee} + ${slip}) = ${plus(v)} %. The move after any moment tells you what the signal is worth, not what you earn` };
    },
  },
  "lucky-ideas": {
    title: "How likely is a lucky hit?",
    make: (rnd) => {
      const n = int(rnd, 3, 60), v = round((1 - 0.95 ** n) * 100, 1);
      return { prompt: `You test ${n} ideas that are all worthless and have nothing to do with each other. Each passes the test by luck 5 times in 100. How likely is it, in percent, that at least one passes?`,
        answer: v, tolerance: 0.6, unit: "%", how: `1 − 0.95^${n} = ${v} %` };
    },
  },
  "power-cases": {
    title: "How many cases do you need?",
    make: (rnd) => {
      const s = int(rnd, 10, 60) / 10, e = int(rnd, 2, 12) / 10, v = Math.round((2.8 * s / e) ** 2);
      return { prompt: `The result of a trade spreads by ${s} %. How many independent cases do you need until an edge of ${e} % per trade shows four times out of five? (use 1.96 + 0.84 = 2.8)`,
        answer: v, tolerance: 4, unit: "cases", how: `(2.8 × ${s} ÷ ${e})² = ${v.toLocaleString("en-US")}` };
    },
  },
  "edge-year": {
    title: "A year of a small advantage",
    make: (rnd) => {
      const left = int(rnd, 4, 30) / 100, spread = int(rnd, 20, 60) / 10, root = int(rnd, 10, 35), v = round(left / spread * root, 2);
      return { prompt: `A rule leaves ${left} % per trade, the results spread by ${spread} %, and there are ${root * root} independent trades a year. What is the year's result divided by its usual swing?`,
        answer: v, tolerance: 0.02, unit: "", how: `${left} ÷ ${spread} × √${root * root} = ${v}` };
    },
  },
  "other-strength": {
    title: "Which one was stronger?",
    make: (rnd) => {
      const own = int(rnd, -90, 120) / 10, other = int(rnd, -60, 80) / 10, v = round(own - other, 1);
      return { prompt: `Over the last 24 candles your coin changed by ${plus(own)} % and Bitcoin by ${plus(other)} %. What does "Ahead of another market" show?`,
        answer: v, tolerance: 0.051, unit: "%", how: `${plus(own)} − (${plus(other)}) = ${plus(v)} %. Above zero your coin was the stronger one, even if both fell` };
    },
  },
  "cot-net": {
    title: "How long are they?",
    make: (rnd) => {
      const open = int(rnd, 20, 60) * 1000, long = int(rnd, 2, 12) * 1000, short = int(rnd, 2, 12) * 1000, v = round((long - short) / open * 100, 1);
      return { prompt: `The funds are ${long.toLocaleString("en-US")} contracts long and ${short.toLocaleString("en-US")} short. ${open.toLocaleString("en-US")} contracts are open. What is their net in percent of the open contracts?`,
        answer: v, tolerance: 0.051, unit: "%", how: `(${long.toLocaleString("en-US")} − ${short.toLocaleString("en-US")}) ÷ ${open.toLocaleString("en-US")} × 100 = ${plus(v)} %` };
    },
  },
  "spot-gap": {
    title: "Dear or cheap?",
    make: (rnd) => {
      const spot = int(rnd, 200, 900) / 10, gap = (rnd() < 0.5 ? -1 : 1) * int(rnd, 2, 40) / 100, contract = round(spot * (1 + gap / 100), 4), v = round((contract / spot - 1) * 100, 3);
      return { prompt: `The coin costs ${spot} on the spot market and ${contract} as a perpetual contract. How large is the gap in percent? (below zero if the contract is cheaper)`,
        answer: v, tolerance: 0.006, unit: "%", how: `(${contract} ÷ ${spot} − 1) × 100 = ${plus(v)} %` };
    },
  },
  "liq-net": {
    title: "What is left in the system?",
    make: (rnd) => {
      const soma = int(rnd, 55, 80) * 100, tga = int(rnd, 3, 10) * 100, rrp = int(rnd, 0, 22) * 100, v = soma - tga - rrp;
      return { prompt: `The Fed holds securities for ${soma.toLocaleString("en-US")} billion dollars, the Treasury has ${tga.toLocaleString("en-US")} billion in its account and ${rrp.toLocaleString("en-US")} billion is in reverse repo. What is net liquidity in billions?`,
        answer: v, tolerance: 0, unit: "bn", how: `${soma.toLocaleString("en-US")} − ${tga.toLocaleString("en-US")} − ${rrp.toLocaleString("en-US")} = ${v.toLocaleString("en-US")}` };
    },
  },
  "views-above": {
    title: "More readers than usual?",
    make: (rnd) => {
      const usual = int(rnd, 4, 40) * 500, week = Math.round(usual * (int(rnd, 6, 25) / 10)), v = round((week / usual - 1) * 100, 1);
      return { prompt: `An article was opened ${week.toLocaleString("en-US")} times a day in the last week and ${usual.toLocaleString("en-US")} times a day on average over 90 days. What does the measure of attention show, in percent?`,
        answer: v, tolerance: 0.11, unit: "%", how: `(${week.toLocaleString("en-US")} ÷ ${usual.toLocaleString("en-US")} − 1) × 100 = ${plus(v)} %` };
    },
  },
  "cases-needed": {
    title: "How long to wait?",
    make: (rnd) => {
      const scatter = int(rnd, 2, 8), edge = int(rnd, 2, 10) / 10, v = Math.round((2 * scatter / edge) ** 2);
      return { prompt: `The cases of a locked rule scatter by ${scatter} % and its advantage was ${edge} % per case. About how many cases are needed before such an average stands twice its uncertainty above zero?`,
        answer: v, tolerance: 1, unit: "cases", how: `(2 × ${scatter} ÷ ${edge})² = ${round(2 * scatter / edge, 2)}² ≈ ${v.toLocaleString("en-US")} cases` };
    },
  },
  "fdr-share": {
    title: "How much of the list is luck?",
    make: (rnd) => {
      const k = int(rnd, 2, 12) * 10, place = int(rnd, 1, 6), p = int(rnd, 1, 12) * place / 10_000, v = round(Math.min(1, p * k / place) * 100, 1);
      return { prompt: `You tested ${k} ideas. The one in place ${place} has a chance of ${round(p * 100, 3)} % of being luck on its own. If you take all ideas down to this one, how many percent of them would you expect to be luck?`,
        answer: v, tolerance: 0.11, unit: "%", how: `${round(p * 100, 3)} % × ${k} ÷ ${place} = ${v} %` };
    },
  },
  "season-best": {
    title: "A month that never fails",
    make: (rnd) => {
      const n = int(rnd, 3, 9), v = round((1 - (1 - 2 / 2 ** n) ** 12) * 100, 1);
      return { prompt: `A market has existed for ${n} full years, and every month rises or falls like a thrown coin. How likely is it, in percent, that at least one of the twelve months went the same way in all ${n} years?`,
        answer: v, tolerance: 0.6, unit: "%", how: `One month: 2 ÷ 2^${n} = ${round(200 / 2 ** n, 2)} %. Twelve months: 1 − (1 − 2 ÷ 2^${n})^12 = ${v} %` };
    },
  },
  "link-error": {
    title: "How many errors is that?",
    make: (rnd) => {
      const n = int(rnd, 4, 100) * 100, link = int(rnd, 10, 90) / 1000, v = round(link * Math.sqrt(n), 1);
      return { prompt: `The change of A is linked with the next change of B by ${link}, measured over ${n.toLocaleString("en-US")} candles. How many standard errors is that?`,
        answer: v, tolerance: 0.11, unit: "errors", how: `The error is 1 ÷ √${n} = ${round(1 / Math.sqrt(n), 4)}. ${link} ÷ ${round(1 / Math.sqrt(n), 4)} = ${v}${v >= 3 ? ": more than three, worth a closer look" : ": less than three, not clear"}` };
    },
  },
  "like-luck": {
    title: "How often can luck be right?",
    make: (rnd) => {
      const n = int(rnd, 3, 60) ** 2, v = round(50 + 164.5 * 0.5 / Math.sqrt(n), 1);
      return { prompt: `A method names the direction ${n.toLocaleString("en-US")} times and knows nothing. In 95 of 100 rounds it is right in at most how many percent? (50 + 1.645 × 50 ÷ √n)`,
        answer: v, tolerance: 0.11, unit: "%", how: `50 + 82.25 ÷ √${n} = ${v} %` };
    },
  },
  "pair-half-way": {
    title: "When is half of it gone?",
    make: (rnd) => {
      const r = int(rnd, 5, 120) / 10, day = rnd() < 0.5, v = round(Math.log(0.5) / Math.log(1 - r / 100), 1);
      return { prompt: `A distance shrinks by ${r} % per ${day ? "day" : "hour"}. After how many ${day ? "days" : "hours"} is half of it gone?`,
        answer: v, tolerance: Math.max(0.11, v * 0.01), unit: day ? "days" : "hours", how: `ln 0.5 ÷ ln(1 − ${round(r / 100, 3)}) = ${v}` };
    },
  },
  "pair-legs": {
    title: "What did the pair earn?",
    make: (rnd) => {
      const w = int(rnd, 4, 18) / 10, a = int(rnd, -40, 40) / 10, b = int(rnd, -40, 40) / 10, dear = rnd() < 0.5, s = dear ? -1 : 1, v = round(s * (1000 * a / 100 - 1000 * w * b / 100));
      return { prompt: `The weight is ${w} and A is ${dear ? "dear" : "cheap"}, so you ${dear ? "sell" : "buy"} A for 1,000 dollars and ${dear ? "buy" : "sell"} B for ${(1000 * w).toLocaleString("en-US")} dollars. Then A changes by ${plus(a)} % and B by ${plus(b)} %. What is the result in dollars, before costs?`,
        answer: v, tolerance: 0.06, unit: "$", how: `A: ${plus(round(s * 10 * a))} dollars, B: ${plus(round(-s * 10 * w * b))} dollars, together ${plus(v)}` };
    },
  },
};

/** Standard normal distribution function (Abramowitz and Stegun 26.2.17, error below 1e-7). */
export function normCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp(-x * x / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - p : p;
}

/** "1,5" and "1.5", a true minus sign and a unit are all accepted. */
export function readNumber(text: string): number | null {
  const bare = text.replace(/−/g, "-").replace(/[$%\s]|coins?|BTC|times|cases?|errors?|points?|million|thousand|days?|hours?|R$/gi, "");
  // "1,400" is a thousand and more; "1,5" is one and a half.
  const cleaned = /^[+-]?[1-9]\d{0,2}(,\d{3})+$/.test(bare) ? bare.replaceAll(",", "") : bare.replace(",", ".");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function isRight(task: Task, text: string): boolean {
  const n = readNumber(text);
  return n !== null && Math.abs(n - task.answer) <= task.tolerance + 1e-9;
}
