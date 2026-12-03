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
  "row-size": {
    title: "What does one row cover?",
    make: (rnd) => {
      const ticks = [10, 50, 100, 500][int(rnd, 0, 3)]!;
      return { prompt: `Bitcoin's tick is $0.10. A ladder row covers ${ticks} ticks. How many dollars is that?`,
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
};

/** "1,5" and "1.5", a true minus sign and a unit are all accepted. */
export function readNumber(text: string): number | null {
  const cleaned = text.replace(/−/g, "-").replace(/[$%\s]|coins?/gi, "").replace(",", ".");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function isRight(task: Task, text: string): boolean {
  const n = readNumber(text);
  return n !== null && Math.abs(n - task.answer) <= task.tolerance + 1e-9;
}
