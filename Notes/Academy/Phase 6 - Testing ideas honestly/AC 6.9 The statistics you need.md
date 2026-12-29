---
tags: [academy, lesson]
lesson: statistics
path: required
minutes: 8
source: frontend/src/academy/lessons/p6-09-statistics.lesson
---

# 6.9 The statistics you need

> **In plain words:** Sample size, noise, t-statistics and multiple testing: the few ideas that decide whether a result means anything.

Up: [[Academy Index]] · Previous: [[AC 6.8 Reading backtest results|Reading backtest results]] · Next: [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | General trading knowledge |
| Time | about 8 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.9 · about the Backtest window, Research window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]]

> [!abstract]- Words used here
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **In-sample**: The older data used to choose or build something.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Results are noisy
2. How noise shrinks with sample size
3. Multiple testing
4. Out-of-sample is the strongest check
5. Check yourself (3 questions)

## Step 1: Results are noisy

Imagine a strategy with **no edge at all**: each trade is a coin flip that wins or loses the same amount. Run it for 20 trades and it will often look clearly profitable or clearly broken, purely by chance. Run it for 1,000 trades and it will almost certainly end near zero.

That is the central fact of strategy research: **short results are mostly noise**. The question is always whether a result is larger than the noise you would expect from luck.

## Step 2: How noise shrinks with sample size

The uncertainty of an average shrinks with the **square root** of the number of observations. Four times as many trades halve the uncertainty.

A practical rule of thumb for the average trade:

**t = (average trade ÷ standard deviation of trades) × √(number of trades)**

| t-statistic | Rough meaning |
|---|---|
| below 1 | Indistinguishable from luck |
| around 2 | The classic 5% significance for one test |
| 3 or more | Strong, if it was the only thing tested |

With a typical trade standard deviation of three times the average trade, you need about 36 trades for t = 2 (since √36 = 6, and 6 ÷ 3 = 2), and that is for a single idea tested once.

> [!info] Why trades are not always independent
> The formula assumes each observation is independent. Two things break that:
>
> - **Overlapping returns.** If you measure "the return over the next 12 bars" at every bar, neighbouring measurements share 11 of their 12 bars. They are not 12 times as much information. The signal lab therefore counts only non-overlapping observations (every 12th bar for a 12-bar horizon) when it computes significance, which is roughly the right correction.
> - **Clustered trades.** Trades taken in the same volatile week are related. Daily returns, as used by the Sharpe ratio, partly handle this.
>
> When observations are not independent, the true uncertainty is larger than the naive formula says.

> [!question] Practice: Larger than luck?
> In the app this gives a new task with new numbers each time.

## Step 3: Multiple testing

Test one random idea and there is a 5% chance it passes a 5% significance test by luck. Test **20** random ideas and you should expect about one to pass by luck. Test 100 and about five will.

So the significance bar must rise with the number of things tried. The simplest correction (Bonferroni) divides the 5% by the number of tests:

| Ideas tested | t needed (two-sided, 5% overall) |
|---|---|
| 1 | 1.96 |
| 10 | 2.81 |
| 100 | 3.48 |

The signal lab counts the signals you have tried and raises the bar automatically; the robustness lab's deflated Sharpe does the same for settings (lesson [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]).

> [!question] Practice: How many look good by luck?
> In the app this gives a new task with new numbers each time.

## Step 4: Out-of-sample is the strongest check

All formulas rest on assumptions. The most convincing evidence is still simple: **a rule chosen on one period that also works on a later period it never saw**, after costs. That is why the optimizer and the signal lab always show in-sample beside out-of-sample (lesson [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]).

> [!tip] Tip
> A useful habit: write down what you expect before you look at a result. If you change the rule after seeing the data, count it as a new trial.

## Check yourself

**1. You quadruple the number of trades in a test. What happens to the uncertainty of the average trade?**

- A. It shrinks to a quarter
- B. It halves
- C. It stays the same

> [!success]- Answer
> **B. It halves** Uncertainty shrinks with the square root of the sample size: √4 = 2, so it halves.

**2. You test 20 ideas with no real edge at a 5% significance level. How many would you expect to look significant?**

- A. None
- B. About one
- C. About ten

> [!success]- Answer
> **B. About one** 5% of 20 is one. With many tests, some pass by luck, which is why the bar must be raised.

**3. Why does the signal lab use only every h-th bar when computing significance for an h-bar horizon?**

- A. Overlapping h-bar returns share bars and carry much less independent information
- B. To make the test faster
- C. Because the other bars have no data

> [!success]- Answer
> **A. Overlapping h-bar returns share bars and carry much less independent information** Neighbouring overlapping returns are nearly the same measurement. Thinning them avoids overstating the evidence.

---

Up: [[Academy Index]] · Previous: [[AC 6.8 Reading backtest results|Reading backtest results]] · Next: [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]]
