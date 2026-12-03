---
tags: [academy, lesson]
lesson: robustness
path: required
minutes: 9
source: frontend/src/academy/lessons/p5-4-robustness.lesson
---

# 5.4 Skill, luck or fragile: the robustness lab

> **In plain words:** Four checks on a backtest: luck from trying settings, the same trades re-drawn, drawdowns in other orders, and higher costs.

Up: [[Academy Index]] · Previous: [[AC 5.3 Optimizing without fooling yourself|Optimizing without fooling yourself]] · Next: [[AC 5.5 The statistics you need|The statistics you need]]

| | |
|---|---|
| Path | Phase 5 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 9 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.4 · about the Robustness tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

> [!abstract]- Words used here
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Slippage**: The difference between the price you wanted and the price you got.

## What you will learn

1. Why a good backtest is not enough
2. A. Luck from trying settings: PSR and DSR
3. B. Same trades, different luck: the bootstrap
4. C. How bad could the drawdown have been?
5. D. Higher costs
6. Check yourself (3 questions)

## Step 1: Why a good backtest is not enough

A profitable backtest can come from three very different things:

- **Skill**: an effect that repeats.
- **Luck**: a few fortunate trades, or the best of many settings tried.
- **Fragility**: it works, but only with these exact costs, this exact order of trades, these exact settings.

The Robustness tab runs four kinds of checks on any setup. Send one there with **Test robustness** in the Backtest tab, or from the optimizer.

> [!example] In the app: Robustness tab
> The *Show me* button opens the Robustness tab and outlines the part described here.
>
> Step 1 shows the setup that was handed over. You cannot edit it here, so what is tested is exactly what was backtested.

> [!example] In the app: Robustness tab
> The *Show me* button opens the Robustness tab and outlines the part described here.
>
> Step 2: how many random runs, the seed (same seed, same numbers) and how many settings you tried before choosing this one. Be honest about the last one.

## Step 2: A. Luck from trying settings: PSR and DSR

- **PSR** (probabilistic Sharpe ratio): the chance that the strategy's true Sharpe is above zero, given how many days were tested and how lumpy the returns were.
- **Luck benchmark**: if you tried N settings that all had **no** edge, the best of them would still show a Sharpe of about this much.
- **DSR** (deflated Sharpe ratio): the chance that this result beats that luck benchmark.

The app reads the DSR out loud: **95% or more** is strong; **80% to 95%** is some evidence; **below 80%** means luck from trying settings explains the result as well as skill does.

> [!info] Where the formulas come from
> The PSR and DSR come from Bailey and López de Prado (2012 and 2014). The PSR uses the Sharpe ratio, the number of observations, and the skew and kurtosis of the returns (fat tails make a Sharpe less trustworthy). The DSR replaces zero with the expected maximum Sharpe among N tries with no skill. With 100 trials, that benchmark is about 2.5 standard deviations of the Sharpe estimates above zero, which the app's tests reproduce from the paper.
>
> The key input you control is **trials**: the number of settings and ideas tried before this one. Enter it honestly. When you come from the optimizer it is filled in for you, but the ideas you tried earlier and discarded count too.

## Step 3: B. Same trades, different luck: the bootstrap

The computer draws your trades again **at random, with replacement**, thousands of times: some trades appear twice, others not at all. Each draw is a version of the backtest that could equally have happened.

The result shows the 5th, 50th and 95th percentile of net P&L, a histogram, and the share of draws that **lost money**. If many draws lose, the profit depended on a few lucky trades.

![[fig-bootstrap.svg]]
*Figure: Many re-drawn versions of the same strategy. A wide fan that reaches below zero means the result is fragile.*

## Step 4: C. How bad could the drawdown have been?

The same trades in a different **order** give a different worst losing streak. The app reshuffles the order many times and reports the median and the worst 5% of maximum drawdowns, and how many orders were worse than the actual one. Plan for the worse number (lesson [[AC 4.5 Drawdowns and losing streaks|Drawdowns and losing streaks]]).

## Step 5: D. Higher costs

The same backtest re-runs with fees and slippage **doubled and tripled**. If the profit disappears at double costs, the edge is thinner than the uncertainty in costs (lesson [[AC 4.2 Trading costs|Trading costs]]).

> [!example] In the app: Robustness tab
> The *Show me* button opens the Robustness tab and outlines the part described here.
>
> Step 3: run. Every number repeats exactly with the same seed, so results can be checked and shared.

> [!warning] Careful
> None of these checks proves a strategy works. They catch results that probably do not. A strategy that passes all four can still fail live, because markets change. One that fails them is very unlikely to succeed.

## Check yourself

**1. You tried 80 settings and picked the best. What does a low DSR tell you?**

- A. The best of 80 tries with no edge would look about this good, so luck explains the result
- B. The strategy has look-ahead bias
- C. Costs are too high

> [!success]- Answer
> **A. The best of 80 tries with no edge would look about this good, so luck explains the result** The deflated Sharpe compares your result with the best one luck alone would produce after that many trials.

**2. In the bootstrap, 40% of the re-drawn versions lose money. What does that mean?**

- A. The strategy wins 60% of its trades
- B. The profit depends heavily on a few lucky trades
- C. The backtest was wrong

> [!success]- Answer
> **B. The profit depends heavily on a few lucky trades** If many random re-draws of the same trades end in a loss, the overall profit is not robust to which trades happened to occur.

**3. Why does the app reshuffle the order of trades?**

- A. To see the range of drawdowns the same trades could have produced
- B. To find a better order for live trading
- C. To remove losing trades

> [!success]- Answer
> **A. To see the range of drawdowns the same trades could have produced** The order of wins and losses is largely chance; reshuffling shows how deep a drawdown you should be prepared for.

---

Up: [[Academy Index]] · Previous: [[AC 5.3 Optimizing without fooling yourself|Optimizing without fooling yourself]] · Next: [[AC 5.5 The statistics you need|The statistics you need]]
