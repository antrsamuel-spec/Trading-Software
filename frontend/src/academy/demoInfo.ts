/**
 * The chart demonstrations lessons can open (D-090). demos.ts computes them from the bars on
 * screen; this file only names and describes them, so the Obsidian notes can say what each
 * one shows. No imports: also used by the note generator under Node.
 */

export interface DemoInfo {
  chart: "candles" | "footprint";
  title: string;
  /** What appears on the chart, in words (written into the notes). */
  shows: string;
}

export const DEMO_INFO: Record<string, DemoInfo> = {
  "last-price": { chart: "candles", title: "The latest price",
    shows: "a line at the latest price, the highest and lowest price on screen, and how far the market moved over the visible data" },
  "tick-ruler": { chart: "candles", title: "Ticks and points",
    shows: "lines one tick and one point above the latest close, with what each step is worth in dollars per contract, and the latest bar's range in ticks" },
  "candle-anatomy": { chart: "candles", title: "One candle, labelled",
    shows: "a recent candle with a clear body, highlighted, with its open, high, low and close marked and explained" },
  wicks: { chart: "candles", title: "Long wicks",
    shows: "the candles with the longest upper wick and the longest lower wick, where the price was pushed back" },
  "hour-in-5m": { chart: "candles", title: "An hour inside 5-minute bars",
    shows: "the last complete hour, shaded, with that hour's open, high, low and close: exactly what one 1-hour candle would show" },
  sessions: { chart: "candles", title: "A crypto trading day",
    shows: "the last full UTC day, shaded, with its range, and the busiest and quietest hours of the day in the data loaded (for CME futures: the regular session against the overnight hours)" },
  "volume-spikes": { chart: "candles", title: "Volume spikes",
    shows: "the three bars with the most volume, with how many times the average volume each one traded" },
  provisional: { chart: "candles", title: "The provisional bar",
    shows: "the bar still forming (faded), if there is one, and when it will be complete" },
  rolls: { chart: "candles", title: "A contract roll",
    shows: "the most recent roll on the chart, centred, with the price jump the roll caused or the adjustment applied" },
  "cost-ruler": { chart: "candles", title: "The cost of one round trip",
    shows: "lines as far from the latest close as one round trip of costs (commission both ways plus one tick of slippage each way), compared with a typical bar's range" },
  "r-multiple": { chart: "candles", title: "Stop, target and R",
    shows: "an example long trade at the latest close with a stop 1.5 ATR below and a 2R target, shaded red and green, with the dollar risk and reward per contract" },
  sizing: { chart: "candles", title: "Sizing from the stop",
    shows: "the same example trade, with how many contracts or coins would risk 1% of a $100,000 account" },
  "price-drawdown": { chart: "candles", title: "The deepest drop",
    shows: "the largest fall from a peak to a later low in the visible data, with its size in points and percent" },
  "next-bar-fill": { chart: "candles", title: "Decide at the close, fill at the next open",
    shows: "the latest moving-average crossover: the bar where the decision was made at its close, and the next bar, whose open is the fill price" },
  "ma-cross": { chart: "candles", title: "Moving-average crossover",
    shows: "a 20-bar and a 50-bar simple moving average, with every crossover marked" },
  "ma-types": { chart: "candles", title: "Simple versus exponential average",
    shows: "a 20-bar simple and a 20-bar exponential moving average on the same candles" },
  "rsi-extremes": { chart: "candles", title: "RSI extremes",
    shows: "the start of every stretch where the 14-bar RSI fell below 30 or rose above 70, and the current RSI" },
  bollinger: { chart: "candles", title: "Bollinger Bands",
    shows: "a 20-bar average with bands two standard deviations above and below, and the closes outside the bands" },
  atr: { chart: "candles", title: "Average true range",
    shows: "lines one ATR above and below the latest close, with the 14-bar ATR in points and dollars" },
  vwap: { chart: "candles", title: "VWAP",
    shows: "the volume-weighted average price, restarting each trading day, and where the price is relative to it" },
  swings: { chart: "candles", title: "Swing highs and lows",
    shows: "confirmed swing highs and lows, labelled higher high (HH), lower high (LH), higher low (HL) and lower low (LL)" },
  "prior-day-levels": { chart: "candles", title: "Prior-day levels",
    shows: "the previous trading day's high, low and close as lines, and today's open" },
  "opening-range": { chart: "candles", title: "Opening range",
    shows: "the high and low of the first 30 minutes of the day (from 00:00 UTC for crypto), and whether the price broke out afterwards" },
  "gamma-levels": { chart: "candles", title: "Gamma levels",
    shows: "the estimated call wall, put wall and zero-gamma lines from Deribit's options, dashed, with the per-strike panel below the chart" },
  "fp-anatomy": { chart: "footprint", title: "One footprint bar",
    shows: "the newest complete footprint bar, with its point of control, delta, volume and the busiest row explained" },
  "fp-delta": { chart: "footprint", title: "Delta extremes",
    shows: "the bars with the strongest buying and selling delta, and whether price and cumulative delta agree" },
  "fp-imbalance": { chart: "footprint", title: "Stacked imbalances",
    shows: "every run of three or more diagonal imbalances (3 to 1 or more), shaded green for buyers and red for sellers" },
  "hvn-levels": { chart: "candles", title: "The busiest prices",
    shows: "the four strongest high volume nodes of the last 300 candles as zones, with their volume and share, and the emptiest price between two of them" },
  "fp-absorption": { chart: "footprint", title: "Heavy absorption",
    shows: "the candles whose low or high took unusually heavy trading without giving way, with how much was absorbed and whether the price held since" },
  "fp-poc": { chart: "footprint", title: "Points of control",
    shows: "each bar's point of control, and the bars that closed far from where most of their volume traded" },
};
