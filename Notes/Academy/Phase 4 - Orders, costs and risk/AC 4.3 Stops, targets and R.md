---
tags: [academy, lesson]
lesson: stops-targets
path: required
minutes: 7
source: frontend/src/academy/lessons/p4-03-stops-targets.lesson
---

# 4.3 Stops, targets and R

> **In plain words:** A stop limits the loss on a trade, a target takes the profit. Measuring both in R, the risk per trade, makes any trade comparable.

Up: [[Academy Index]] · Previous: [[AC 4.2 Trading costs|Trading costs]] · Next: [[AC 4.4 Position sizing|Position sizing]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.3 · about the Backtest window and Builder window tabs |
| Demonstrations | 1 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.2 Trading costs|Trading costs]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The stop: deciding the loss in advance
2. R: the unit of risk
3. Targets and the win rate you need
4. Ways to place a stop
5. Check yourself (3 questions)

## Step 1: The stop: deciding the loss in advance

A **stop-loss** (or just stop) closes a trade automatically when the price moves against it by a chosen amount. It answers the question every trade should answer before it starts: **how much am I willing to lose if I am wrong?**

Without a stop, one bad trade can wipe out many good ones. With a stop, the worst case per trade is known (apart from gaps and slippage).

## Step 2: R: the unit of risk

**R** is the distance from the entry to the stop. If you buy 0.5 BTC at 60,000 with a stop at 59,400, then 1R = 600 points = $300 for your position.

Results measured in R compare trades of any size and market:

- A trade that hits its stop loses **−1R**.
- A trade that gains twice the stop distance makes **+2R**.

![[fig-rr.svg]]
*Figure: The red zone is the risk (1R). The green zone, twice as tall, is a 2R target.*

## Step 3: Targets and the win rate you need

A **target** (take-profit) closes the trade when the price reaches a chosen gain. In the app's risk step, a target can be set as an **R-multiple** (reward = R × stop distance) or in points.

The target and the win rate are linked. Before costs, a strategy breaks even when:

**win rate = 1 ÷ (1 + reward-to-risk)**

| Target | Break-even win rate |
|---|---|
| 1R | 50% |
| 2R | 33% |
| 3R | 25% |

A bigger target needs fewer winners, but is reached less often. Neither choice is better by itself; what matters is whether the actual win rate beats the break-even rate after costs.

> [!example] On the chart: Stop, target and R
> **In the app:** this step's *Show on the chart* button opens **BTC** on **15-minute candles** and marks an example long trade at the latest close with a stop 1.5 ATR below and a 2R target, shaded red and green, with the dollar risk and reward per contract. A card beside the chart reads out the actual numbers.
>
> An example long at the latest close (not a recommendation): stop 1.5 ATR below, target at 2R, with the dollar risk and reward per coin.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 15m.

> [!question] Practice: A result in R
> In the app this gives a new task with new numbers each time.

## Step 4: Ways to place a stop

The Backtest window's risk step and the builder offer:

| Stop type | Distance | Good for |
|---|---|---|
| **Points** | A fixed number of points | Simple tests on one market |
| **ATR multiple** | N × the average true range | Adapting to calm and wild markets (lesson [[AC 5.3 ATR and Bollinger Bands\|ATR and Bollinger Bands]]) |
| **Percent** | N% of the entry price | Comparing markets with very different prices |
| **Strategy** | Whatever the strategy itself uses | The breakout example's own ATR stop |

The builder adds a **trailing stop**, which follows the price at a set distance and only ever moves in your favour, and a **time exit** after N bars.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> The risk step: stop, target, position sizing, time exit and daily loss limit, applied to every entry of the chosen strategy.

> [!info] Common mistakes with stops and targets
> - **Stops too tight for the timeframe.** A $20 stop on 1-hour Bitcoin bars is inside normal noise and gets hit constantly. Measuring stops in ATR avoids this.
> - **Optimising the stop to the past.** The best stop distance in a backtest is often just the one that happened to dodge a few spikes. Look for a broad range of stop values that all work (the stability map, lesson [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]).
> - **Moving stops away when the price approaches.** In real trading this turns small losses into big ones. A backtest cannot do this, which is one reason live results fall short of backtests.
> - **Forgetting that stops can slip.** The app fills triggered stops with slippage and fills gaps at the open.

## Check yourself

**1. You buy at 100 with a stop at 98 and a target at 106. What is the target in R?**

- A. 2R
- B. 3R
- C. 6R

> [!success]- Answer
> **B. 3R** 1R is the stop distance, 2 points. The target is 6 points away: 6 ÷ 2 = 3R.

**2. With a 2R target, what win rate do you need to break even before costs?**

- A. 50%
- B. About 33%
- C. 66%

> [!success]- Answer
> **B. About 33%** Break-even win rate = 1 ÷ (1 + 2) = 1/3. Each win pays for two losses.

**3. Why measure stops in ATR rather than fixed points?**

- A. The stop distance adapts to how much the market is moving
- B. ATR stops never get hit
- C. Points are not allowed in the app

> [!success]- Answer
> **A. The stop distance adapts to how much the market is moving** ATR measures recent movement. An ATR stop is wider in a wild market and tighter in a calm one, so it is less likely to sit inside normal noise.

---

Up: [[Academy Index]] · Previous: [[AC 4.2 Trading costs|Trading costs]] · Next: [[AC 4.4 Position sizing|Position sizing]]
