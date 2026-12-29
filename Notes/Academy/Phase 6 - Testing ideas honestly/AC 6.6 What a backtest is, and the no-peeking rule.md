---
tags: [academy, lesson]
lesson: backtest-basics
path: required
minutes: 8
source: frontend/src/academy/lessons/p6-06-backtest-basics.lesson
---

# 6.6 What a backtest is, and the no-peeking rule

> **In plain words:** A backtest replays history bar by bar and lets a strategy trade it. Its biggest danger is seeing the future. Learn how the app prevents it.

Up: [[Academy Index]] · Previous: [[AC 6.5 Three recipes, step by step|Three recipes, step by step]] · Next: [[AC 6.7 The Backtest window - every setting and what it changes|The Backtest window: every setting and what it changes]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 8 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.6 · about the Backtest window tab |
| Demonstrations | 1 on the chart, 5 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]

> [!abstract]- Words used here
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Replaying history
2. The Backtest window, step by step
3. Look-ahead bias: the most common way backtests lie
4. How the app prevents peeking
5. Check yourself (3 questions)

## Step 1: Replaying history

A **backtest** answers: "if I had followed these rules in the past, what would have happened?" The app replays past bars one at a time. At each bar:

1. the strategy sees all bars **up to and including** the current one;
2. it decides whether to buy, sell, or do nothing;
3. any order is filled on the **next** bar, using the fill rules (lesson [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]);
4. costs are charged, and the account value is recorded.

At the end you get every trade, the equity curve and the statistics (lesson [[AC 6.8 Reading backtest results|Reading backtest results]]).

A backtest cannot tell you what will happen. It can tell you whether an idea **would have worked** under realistic assumptions, and more importantly, it can quickly show that most ideas would not have.

## Step 2: The Backtest window, step by step

The tab is laid out as numbered steps, top to bottom:

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **1. Strategy.** Choose an example strategy or one you saved in the Builder, and set its parameters.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **2. Market and data.** Symbol, bar size, how many days and the data source.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **3. Risk management.** Stop, target, sizing, time exit and daily loss limit (lessons [[AC 4.3 Stops, targets and R|Stops, targets and R]] and [[AC 4.4 Position sizing|Position sizing]]).

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **4. Fees and slippage.** Standard values filled in; change them to match your account (lesson [[AC 4.2 Trading costs|Trading costs]]).

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> **5. Run.** Runs the test. Results appear below, with buttons to optimize, test robustness or add the setup to a portfolio.

## Step 3: Look-ahead bias: the most common way backtests lie

Inside a backtest, the whole history already exists in memory. If a strategy could look even one bar ahead, it would "know" the next move and look brilliant in testing, then fail completely in real trading. This is **look-ahead bias**.

It often sneaks in innocently: using a bar's close to decide and also to fill; using a daily high before the day has ended; using data that was published later than its timestamp suggests.

![[fig-lookahead.svg]]
*Figure: The signal is only known when bar t closes. The earliest honest fill is the open of bar t + 1.*

> [!example] On the chart: Decide at the close, fill at the next open
> **In the app:** this step's *Show on the chart* button opens **BTC** on **15-minute candles** and marks the latest moving-average crossover: the bar where the decision was made at its close, and the next bar, whose open is the fill price. A card beside the chart reads out the actual numbers.
>
> The latest crossover of a 10-bar and a 30-bar average: the decision bar and the fill bar are marked, with how far apart the decision price and the honest fill price are.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 15m.

## Step 4: How the app prevents peeking

1. **Strategies only see the past.** At each bar the strategy gets a view of the data that physically ends at the current bar. Asking for a later bar is an error.
2. **Decisions take effect on the next bar.** Orders made at a bar's close fill at the next bar's open, never at the price the strategy just looked at.
3. **A scrambling double-check.** After every backtest, the app re-runs the strategy with the future **deleted**, and again with the future **flipped upside down** (every rise becomes a fall), at several cut points. Every decision made before a cut point must be identical in all three runs. If changing the future changes an earlier decision, something leaked. The result shows **Look-ahead check passed** when it did not.

> [!info] What was found while building this, and what no check can catch
> Two real leaks were found and fixed during development, and are documented in the project's findings:
>
> - The strategy's view of the past still held a hidden link to the full data array, future included (F-015). Closed before anything used it.
> - Deleting the future alone missed a strategy that peeked exactly one bar ahead; flipping the future catches it (F-016).
>
> Another kind of look-ahead lives in the **data**: Binance publishes its positioning statistics some minutes after the moment in their time stamp (F-050, F-091). The app shifts them to when they became public, so a bar only ever sees values that existed at its close.
>
> No automatic check can catch a strategy written deliberately to read prices from somewhere else (a file, the internet). Only reading its code rules that out. Builder strategies cannot do that: every indicator in the catalogue is tested to use only past bars.

## Check yourself

**1. A strategy decides at the close of a bar. When is its market order filled?**

- A. At that bar's close
- B. At the next bar's open, with slippage
- C. At the next bar's close

> [!success]- Answer
> **B. At the next bar's open, with slippage** The decision can only be made once the bar has closed, so the earliest honest fill is the next bar's open.

**2. What does the app's look-ahead check do?**

- A. Re-runs the strategy with the future deleted and flipped, and checks that earlier decisions stay identical
- B. Checks that the strategy made money
- C. Compares the strategy with a moving average

> [!success]- Answer
> **A. Re-runs the strategy with the future deleted and flipped, and checks that earlier decisions stay identical** If a decision before a cut point changes when only later data changes, the strategy must have seen the future.

**3. Why is look-ahead bias dangerous?**

- A. It makes backtests slower
- B. It makes a strategy look far better in testing than it can ever be in real trading
- C. It makes costs higher

> [!success]- Answer
> **B. It makes a strategy look far better in testing than it can ever be in real trading** A strategy that sees even one bar ahead knows the next move. Real trading never offers that.

---

Up: [[Academy Index]] · Previous: [[AC 6.5 Three recipes, step by step|Three recipes, step by step]] · Next: [[AC 6.7 The Backtest window - every setting and what it changes|The Backtest window: every setting and what it changes]]
