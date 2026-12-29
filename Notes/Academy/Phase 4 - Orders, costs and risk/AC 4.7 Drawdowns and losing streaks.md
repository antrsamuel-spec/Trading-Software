---
tags: [academy, lesson]
lesson: drawdown
path: required
minutes: 6
source: frontend/src/academy/lessons/p4-07-drawdown.lesson
---

# 4.7 Drawdowns and losing streaks

> **In plain words:** Every strategy goes through stretches of losses. The drawdown measures how deep they get, and how much you must expect.

Up: [[Academy Index]] · Previous: [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]] · Next: [[AC 4.8 Survival - streaks, ruin and your own limits|Survival: streaks, ruin and your own limits]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.7 · about the Backtest window and Robustness window tabs |
| Demonstrations | 1 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.4 Position sizing|Position sizing]]

> [!abstract]- Words used here
> - **Spread**: The gap between the highest bid and the lowest ask.

## What you will learn

1. What a drawdown is
2. Losses are harder to recover than they look
3. Losing streaks are normal
4. Check yourself (3 questions)

## Step 1: What a drawdown is

A **drawdown** is a fall from a high point to a later low. On an account it is measured on the **equity curve**, the account's value over time:

**drawdown = (highest value so far − current value)**, often given in percent of that high.

The **maximum drawdown** is the deepest such fall over the whole test. It tells you how painful the worst stretch was.

![[fig-drawdown.svg]]
*Figure: The red area is the drawdown: how far below its best level the account was at each moment.*

> [!example] On the chart: The deepest drop
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks the largest fall from a peak to a later low in the visible data, with its size in points and percent. A card beside the chart reads out the actual numbers.
>
> The same measurement on the price itself: the largest fall from a peak to a later low in the data on screen, in points and percent.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

## Step 2: Losses are harder to recover than they look

| Loss | Gain needed to recover |
|---|---|
| 10% | 11% |
| 20% | 25% |
| 33% | 50% |
| 50% | 100% |
| 75% | 300% |

This asymmetry is why risk per trade (lesson [[AC 4.4 Position sizing|Position sizing]]) is kept small, and why the maximum drawdown is one of the first numbers to look at in a result.

> [!question] Practice: Getting back to the start
> In the app this gives a new task with new numbers each time.

## Step 3: Losing streaks are normal

Even a strategy that wins 55% of the time has long runs of losses. How to calculate them is taught in [[AC 4.8 Survival - streaks, ruin and your own limits|Survival: streaks, ruin and your own limits]]. With a 50% win rate, a run of 7 losses in a row is quite likely somewhere in 300 trades. If you would abandon a strategy after 5 losses, you would abandon almost every strategy.

The robustness lab (lesson [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]) shuffles the order of a backtest's trades thousands of times to show how deep the drawdown **could** have been with the same trades in a different order. The worst case of that spread is a better planning number than the one drawdown that happened.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> After a run, the Backtest window shows the equity curve and the drawdown chart side by side, with the maximum drawdown in the metrics.

> [!info] Drawdown details in this app
> - The app measures drawdown on the equity marked at every bar, including open trades, not only at trade exits. A trade that went deep into loss before recovering still shows that dip.
> - It is reported in dollars and in percent of the high-water mark, with the same sign convention (a negative number) in every tab.
> - For portfolios, the drawdown is measured on the combined equity (lesson [[AC 6.13 Combining strategies|Combining strategies]]); it is usually smaller than the legs' drawdowns added up, because they rarely lose at the same time.
> - The **daily loss limit** in the risk step closes everything for the day after a set loss, which caps the worst single days. It cannot prevent a slow drawdown over weeks.

## Check yourself

**1. An account goes from $100,000 up to $120,000, then down to $90,000. What is the maximum drawdown in percent?**

- A. 10%
- B. 25%
- C. 30%

> [!success]- Answer
> **B. 25%** From the high of $120,000 to $90,000 is a $30,000 fall, which is 25% of the high.

**2. You lose 50% of your account. What gain do you need to get back to the start?**

- A. 50%
- B. 100%
- C. 150%

> [!success]- Answer
> **B. 100%** Half of the account has to double to return to the original amount.

**3. Why does the robustness lab reshuffle trades to estimate drawdown?**

- A. The same trades in a different order give a different worst streak, and the past order was partly luck
- B. To make the equity curve smoother
- C. Because the original order is wrong

> [!success]- Answer
> **A. The same trades in a different order give a different worst streak, and the past order was partly luck** The order of wins and losses is largely chance. Many reshuffles show the range of drawdowns the same trades could have produced.

---

Up: [[Academy Index]] · Previous: [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]] · Next: [[AC 4.8 Survival - streaks, ruin and your own limits|Survival: streaks, ruin and your own limits]]
