---
tags: [academy, lesson]
lesson: backtest-results
path: required
minutes: 8
source: frontend/src/academy/lessons/p6-08-backtest-results.lesson
---

# 6.8 Reading backtest results

> **In plain words:** Every number in the results, what it means, what a good or bad value looks like, and which ones to read first.

Up: [[Academy Index]] · Previous: [[AC 6.7 The Backtest window - every setting and what it changes|The Backtest window: every setting and what it changes]] · Next: [[AC 6.9 The statistics you need|The statistics you need]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 8 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.8 · about the Backtest window tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 6.7 The Backtest window - every setting and what it changes|The Backtest window: every setting and what it changes]] and [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]]

> [!abstract]- Words used here
> - **Expectancy**: The average result of one trade after costs.
> - **MAE / MFE**: The worst and the best point of a trade while it was open.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Read the warnings first
2. The numbers, one by one
3. The order to read them in
4. The charts and the trade list
5. Proving a result can be repeated
6. Where to go next
7. Check yourself (3 questions)

## Step 1: Read the warnings first

Before any number, look at what the result says about itself:

- **Warnings** (highlighted banner): missing data, a roll inside the window, skipped trades, a placeholder commission. Each one can change the meaning of the result.
- **Look-ahead check passed**: the strategy never used future data (lesson [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]).
- **Freshness**: how recent the data was.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> Run a test here. Results, warnings and the look-ahead check appear below this step.

## Step 2: The numbers, one by one

All figures include commission and slippage.

| Number | Meaning | How to read it |
|---|---|---|
| **Net P&L** | Total profit or loss in dollars | Means little alone; compare with drawdown and number of trades |
| **Trades** | Completed round trips | Fewer than ~30 says almost nothing (lesson [[AC 6.9 The statistics you need\|The statistics you need]]) |
| **Win rate** | Share of trades with a profit | Only meaningful together with average win and loss |
| **Average win / loss** | Typical size of winners and losers | Their ratio sets the win rate you need (lesson [[AC 4.3 Stops, targets and R\|Stops, targets and R]]) |
| **Profit factor** | Total won ÷ total lost | Above 1 = more won than lost; 1.1 is thin, 1.5+ is strong for a backtest |
| **Max drawdown** | Deepest fall from an equity peak | The pain you must expect, at least (lesson [[AC 4.7 Drawdowns and losing streaks\|Drawdowns and losing streaks]]) |
| **Sharpe ratio** | Return relative to the bumpiness of daily returns, annualised | Above 1 is good; unreliable over a few weeks |
| **Expectancy** | Average net result of one trade | Below zero, more trades only lose more |
| **Average R** | Result divided by the money risked to the stop | Needs a stop; compares trades of different size |
| **Sortino, Calmar** | Return against losing days only; yearly return against the deepest fall | Both swing widely over short tests |
| **Longest losing streak, time under water** | Losses in a row; longest wait for a new equity high | What you would have had to sit through |
| **Worst and best point (MAE, MFE)** | How far trades stood against you and for you while open | A best point far above the average win means much is given back |
| **Buy and hold** | The same money simply holding the market | A strategy that does worse has to justify itself by risk |
| **Time in market** | Share of bars with a position open | Low time in market means less exposure to risk |
| **Commission paid, slippage cost** | What costs took | Compare with net P&L: costs larger than profit is a warning |

> [!info] The Sharpe ratio in plain words
> Take the strategy's daily returns. Sharpe = their average ÷ their standard deviation, scaled to a year (× √365 for crypto, which trades every day; risk-free rate 0).
>
> It rewards steady returns over lumpy ones. A Sharpe of 1 means the yearly return roughly equals one yearly standard deviation of returns. Backtested Sharpe ratios are almost always higher than what is achieved live, because of the choices made while building the strategy (lesson [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]).
>
> With little data the Sharpe is very uncertain: over 20 trading days, a Sharpe of 2 is consistent with a true Sharpe anywhere from clearly negative to very high. The robustness lab gives its 90% range.

## Step 3: The order to read them in

1. Warnings.
2. Number of trades. Below 30 says almost nothing.
3. Costs paid compared with profit.
4. Equity curve: steady, or one jump?
5. The result without the best trade. Still positive?
6. Maximum drawdown: could you have kept going?
7. Net profit, last.

## Step 4: The charts and the trade list

- **Equity curve**: the account's value over time. Look at its shape, not just where it ends: one huge winner with a flat or falling line around it is fragile.
- **Drawdown chart**: how far below its best level the account was at each moment.
- **Trade list**: every trade with entry and exit time, price, and profit. **Download trade list (CSV)** opens it in Excel.

Ask of every result: would I still believe it without the single best trade? What happened in the worst month?

Click a row in the trade table to see that trade on the price chart: an arrow where it was entered, a dot where it was left, and lines for the entry, the stop and the target if it had them. Looking at a handful of winners and losers this way often shows what the numbers hide.

**Start a forward test of this run** freezes the rule, its settings and its costs. Later, **Check now** counts only the trades entered after that moment and sets them beside the backtest. Fewer than 20 new trades say nothing yet. A backtest you chose because it looked good is the weakest evidence; candles that did not exist when you chose are the better one.

## Step 5: Proving a result can be repeated

Each result has a **fingerprint**: a code built from all the inputs (data, strategy, parameters, risk settings, costs and engine version). **Re-run on the same data** runs the test again on exactly the same prices and shows **Identical** when everything matches.

This matters for honest research: you can always show that a number came from exactly these inputs, and you can tell when a code change altered results.

## Step 6: Where to go next

From the results, three buttons hand the setup on, already filled in:

1. **Optimize this setup**: try settings around yours, with an out-of-sample check (lesson [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]).
2. **Test robustness**: luck, reshuffles and cost stress (lesson [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]).
3. **Add to portfolio**: combine with other strategies (lesson [[AC 6.13 Combining strategies|Combining strategies]]).

## Check yourself

**1. A strategy shows a 70% win rate. What else do you need to judge it?**

- A. The average win and average loss
- B. Nothing, 70% is clearly good
- C. The time zone

> [!success]- Answer
> **A. The average win and average loss** A 70% win rate loses money if the average loss is more than about 2.3 times the average win. The win rate means nothing without payoff sizes.

**2. A backtest has 9 trades and a profit factor of 3. What should you conclude?**

- A. The strategy is excellent
- B. Very little: 9 trades are too few to separate skill from luck
- C. The strategy is broken

> [!success]- Answer
> **B. Very little: 9 trades are too few to separate skill from luck** With so few trades, a few lucky outcomes can produce any profit factor. More data or more trades are needed.

**3. What does "Identical" after "Re-run on the same data" prove?**

- A. That the strategy is profitable
- B. That the same inputs produce exactly the same result
- C. That there is no look-ahead

> [!success]- Answer
> **B. That the same inputs produce exactly the same result** The fingerprint and the re-run show reproducibility. Profitability and look-ahead are separate questions.

---

Up: [[Academy Index]] · Previous: [[AC 6.7 The Backtest window - every setting and what it changes|The Backtest window: every setting and what it changes]] · Next: [[AC 6.9 The statistics you need|The statistics you need]]
