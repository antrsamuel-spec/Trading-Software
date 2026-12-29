---
tags: [academy, lesson]
lesson: robustness
path: required
minutes: 14
source: frontend/src/academy/lessons/p6-11-robustness.lesson
---

# 6.11 Robustness: skill, luck or fragile?

> **In plain words:** Four checks on a backtest: luck from trying settings, the same trades re-drawn, drawdowns in other orders, and higher costs.

Up: [[Academy Index]] · Previous: [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]] · Next: [[AC 6.12 Order-flow strategies and their limits|Order-flow strategies and their limits]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 14 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.11 · about the Robustness window tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]] and [[AC 4.7 Drawdowns and losing streaks|Drawdowns and losing streaks]]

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
6. Check yourself (6 questions)

## Step 1: Why a good backtest is not enough

A profitable backtest can come from three very different things:

- **Skill**: an effect that repeats.
- **Luck**: a few fortunate trades, or the best of many settings tried.
- **Fragility**: it works, but only with these exact costs, this exact order of trades, these exact settings.

The Robustness window runs four kinds of checks on any setup. Send one there with **Test robustness** in the Backtest window, or from the optimizer.

> [!example] In the app: Robustness window tab
> The *Show me* button opens the Robustness window tab and outlines the part described here.
>
> Step 1 shows the setup that was handed over. You cannot edit it here, so what is tested is exactly what was backtested.

> [!example] In the app: Robustness window tab
> The *Show me* button opens the Robustness window tab and outlines the part described here.
>
> Step 2: how many random runs, the seed (same seed, same numbers) and how many rules you tried before choosing this one. The last number comes from the research log at the bottom of this tab.

| Setting | What it does | Advice |
|---|---|---|
| Monte Carlo runs | How many random versions are made | 2,000 is fine. More makes the numbers steadier, not better |
| Random seed | The starting point of the dice | Change it once. Conclusions must not change |
| Settings tried | How much luck to subtract | Filled in from the research log. Raise it if you tried more elsewhere |

## Step 2: A. Luck from trying settings: PSR and DSR

- **PSR** (probabilistic Sharpe ratio): the chance that the strategy's true Sharpe is above zero, given how many days were tested and how lumpy the returns were.
- **Luck benchmark**: if you tried N settings that all had **no** edge, the best of them would still show a Sharpe of about this much.
- **DSR** (deflated Sharpe ratio): the chance that this result beats that luck benchmark.

The app reads the DSR out loud: **95% or more** is strong; **80% to 95%** is some evidence; **below 80%** means luck from trying settings explains the result as well as skill does.

> [!info] Where the formulas come from
> The PSR and DSR come from Bailey and López de Prado (2012 and 2014). The PSR uses the Sharpe ratio, the number of observations, and the skew and kurtosis of the returns (fat tails make a Sharpe less trustworthy). The DSR replaces zero with the expected maximum Sharpe among N tries with no skill. With 100 trials, that benchmark is about 2.5 standard deviations of the Sharpe estimates above zero, which the app's tests reproduce from the paper.
>
> The key input you control is **trials**: the number of settings and ideas tried before this one. The research log fills it in with every different rule of your question. Ideas you tried outside this app are for you to add.

Try it: run once with 1 try and once with your real number. The gap shows how much of your result came from searching.

## Step 3: B. Same trades, different luck: the bootstrap

The computer draws your trades again **at random, with replacement**, thousands of times: some trades appear twice, others not at all. Each draw is a version of the backtest that could equally have happened.

The result shows the 5th, 50th and 95th percentile of net P&L, a histogram, and the share of draws that **lost money**. If many draws lose, the profit depended on a few lucky trades.

![[fig-bootstrap.svg]]
*Figure: Many re-drawn versions of the same strategy. A wide fan that reaches below zero means the result is fragile.*

This test cannot invent trades you never had. If your past had no crash, neither does it.

## Step 4: C. How bad could the drawdown have been?

The same trades in a different **order** give a different worst losing streak. The app reshuffles the order many times and reports the median and the worst 5% of maximum drawdowns, and how many orders were worse than the actual one. Plan for the worse number (lesson [[AC 4.7 Drawdowns and losing streaks|Drawdowns and losing streaks]]). These reshuffled figures are counted only from one closed trade to the next, so they are smaller than the drawdown the Backtest shows, which is checked at every candle and includes losses of trades still open.

> [!info] Why trades in a row matter
> Tests B and C treat trades as independent. If your losses come in clusters, for example in certain market phases, the real drop can be **worse** than shown. Look for clusters in the equity curve.

## Step 5: D. Higher costs

The same backtest re-runs with fees and slippage **doubled and tripled**. If the profit disappears at double costs, the edge is thinner than the uncertainty in costs (lesson [[AC 4.2 Trading costs|Trading costs]]).

> [!example] In the app: Robustness window tab
> The *Show me* button opens the Robustness window tab and outlines the part described here.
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

**4. You raise the Monte Carlo runs from 2,000 to 20,000. What improves?**

- A. The strategy
- B. Only how steady the test's numbers are
- C. The number of trades

> [!success]- Answer
> **B. Only how steady the test's numbers are** The same trades are used. More runs reduce the test's own randomness.

**5. You change the random seed and the conclusion flips. What does that mean?**

- A. The seed is wrong
- B. The conclusion was too close to call
- C. The app has an error

> [!success]- Answer
> **B. The conclusion was too close to call** A firm conclusion does not depend on the dice.

**6. Why can the real drawdown be worse than test C shows?**

- A. Losses can come in clusters, and shuffling breaks clusters apart
- B. Fees are ignored
- C. The test uses too many runs

> [!success]- Answer
> **A. Losses can come in clusters, and shuffling breaks clusters apart** Shuffling assumes trades are independent of each other.

---

Up: [[Academy Index]] · Previous: [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]] · Next: [[AC 6.12 Order-flow strategies and their limits|Order-flow strategies and their limits]]
