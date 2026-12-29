---
tags: [academy, lesson]
lesson: q-bootstrap
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q2-04-bootstrap.lesson
---

# Q2.4 The bootstrap and permutation tests

> **In plain words:** Confidence intervals without formulas by resampling the data, why ordinary resampling fails for dependent returns and how block bootstrap fixes it, and permutation tests for comparing strategies.

Up: [[Academy Index]] · Previous: [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]] · Next: [[AC Q2.5 Linear regression|Linear regression]]

| | |
|---|---|
| Path | Quant 2 · Statistics and inference · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q2.4 · about the Robustness window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]] and [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]]

> [!abstract]- Words used here
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Profit factor**: All money won, divided by all money lost.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. When no formula exists
2. The percentile bootstrap
3. When resampling breaks: dependence
4. Permutation tests
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: When no formula exists

The standard error of an average has a formula. The standard error of a maximum drawdown, a profit factor or a median trade does not, or the formula needs assumptions that returns break.

The **bootstrap** (Efron, 1979) replaces the formula with computing power. The idea: the sample is the best picture you have of the population, so draw many new samples **from the sample itself**, with replacement, and see how much the statistic varies.

## Step 2: The percentile bootstrap

1. Draw $n$ observations from the data with replacement.
2. Compute the statistic on this resample.
3. Repeat $B$ times (a few thousand).
4. The 2.5 % and 97.5 % quantiles of the $B$ values form an approximate 95 % confidence interval.

$$ \text{CI}_{95\%} \approx \left[\, \hat{\theta}^*_{(0.025)},\; \hat{\theta}^*_{(0.975)} \,\right] $$

You met a simple form in lesson [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]]. The Robustness window's resampling tests use the same idea on trades.

> [!example] Exercise: A bootstrap confidence interval
> Write `bootstrap_ci(rng, x, stat, b=2000, level=0.95)`: draw `b` resamples of `x` (all at once with `rng.choice(x, size=(b, len(x)), replace=True)` or in a loop), apply the function `stat` to each resample, and return the `(low, high)` percentile interval. `stat` takes a one-dimensional array and returns a number.
>
> Start from:
> ```python
> import numpy as np
>
> def bootstrap_ci(rng, x, stat, b=2000, level=0.95):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def bootstrap_ci(rng, x, stat, b=2000, level=0.95):
>     x = np.asarray(x, dtype=float)
>     draws = rng.choice(x, size=(b, len(x)), replace=True)
>     values = np.array([stat(row) for row in draws])
>     tail = (1 - level) / 2
>     return float(np.quantile(values, tail)), float(np.quantile(values, 1 - tail))
> ```

## Step 3: When resampling breaks: dependence

The ordinary bootstrap shuffles observations as if they were independent. Returns are not quite: volatility clusters, and trend strategies produce runs of wins and losses. Shuffling destroys those runs, so the bootstrap makes long losing streaks look rarer and drawdowns shallower than they really are.

The **moving block bootstrap** resamples **blocks** of consecutive observations instead of single points. Pick a block length $\ell$, draw random starting points, and glue blocks together until the series has the original length. Inside each block, the dependence survives.

The block length is a trade-off: too short and the dependence is lost, too long and there are few distinct blocks. A common starting point is around $n^{1/3}$.

> [!example] Exercise: The moving block bootstrap
> Write `block_resample(rng, x, block)`: return one resampled series of the same length as `x`, built from blocks of `block` consecutive values. Draw starting points with `rng.integers(0, len(x) - block + 1, size=count)`, where `count` is enough blocks to cover the length, then cut the result to `len(x)`.
>
> Start from:
> ```python
> import numpy as np
>
> def block_resample(rng, x, block):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def block_resample(rng, x, block):
>     x = np.asarray(x)
>     n = len(x)
>     count = -(-n // block)
>     starts = rng.integers(0, n - block + 1, size=count)
>     return np.concatenate([x[s:s + block] for s in starts])[:n]
> ```

## Step 4: Permutation tests

To test whether a signal has any value, a **permutation test** builds the null distribution by breaking the link between signal and outcome:

1. Compute the statistic on the real data, for example the average return on days the signal is on.
2. Shuffle the signal relative to the returns many times, recomputing the statistic each time.
3. The p-value is the share of shuffles that score at least as well as the real data.

It assumes nothing about the distribution of returns, only that under the null the labels are exchangeable. Shuffle in blocks if the signal is persistent, for the same reason as above.

> [!warning] Careful
> The bootstrap cannot invent information the sample lacks. If your history contains no crash, no resample will contain one. It measures sampling noise, not the risk of a regime the data never saw.

## Step 5: Putting it together

**Worked example.** 500 daily returns have a daily Sharpe ratio of 0.1. For independent normal returns its standard error is about $\sqrt{(1 + SR^2/2)/n} = \sqrt{1.005/500} = 0.045$. Annualised ($\times\sqrt{365}$): $1.91 \pm 0.86$, so a 95 % interval runs from about 0.2 to 3.6.

Real returns are fat-tailed, so the formula is only a guide. The bootstrap gives the standard error without it: resample the 500 returns many times and look at the spread of the Sharpe ratios. On normal data both methods should agree, which is the check below.

> [!example] Exercise: The bootstrap standard error of a Sharpe ratio
> Write `sharpe(x)`: mean divided by standard deviation (`ddof=1`). Then write `boot_se(x, stat, rng, B)`: draw `B` resamples of `x` with replacement (same length), apply `stat` to each, and return the standard deviation of the results.
>
> Start from:
> ```python
> import numpy as np
>
> def sharpe(x):
>     raise NotImplementedError("Replace this line with your code")
>
> def boot_se(x, stat, rng, B):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def sharpe(x):
>     x = np.asarray(x, dtype=float)
>     return float(x.mean() / x.std(ddof=1))
>
> def boot_se(x, stat, rng, B):
>     x = np.asarray(x, dtype=float)
>     idx = rng.integers(0, len(x), (B, len(x)))
>     return float(np.std([stat(x[i]) for i in idx]))
> ```

## Step 6: Work it by hand

1. How many ordered resamples of size 3 can be drawn from the data 1, 2, 3?
2. You have 1,000 bootstrap Sharpe ratios, sorted. Which ones bound a 95 % percentile interval?
3. Why does a plain bootstrap understate the uncertainty of returns with volatility clustering?
4. A permutation test shuffles labels 1,000 times; 12 shuffles give a difference at least as large as the real one. What is the p-value?

> [!info] Solutions
> 1. $3^3 = 27$.
> 2. The 25th and the 975th.
> 3. It resamples single days independently, which breaks up calm and turbulent stretches. Block bootstraps resample runs of days and keep that structure.
> 4. About $12/1000 = 0.012$ (one-sided; a common refinement is $13/1001$).

## Check yourself

**1. What does the bootstrap resample?**

- A. New data from the exchange
- B. The observed sample itself, with replacement
- C. A normal distribution fitted to the data

> [!success]- Answer
> **B. The observed sample itself, with replacement** The sample stands in for the population.

**2. Why can the ordinary bootstrap understate drawdowns of a trend strategy?**

- A. Shuffling single returns breaks up runs of losses
- B. It uses too few resamples
- C. It assumes the returns are positive

> [!success]- Answer
> **A. Shuffling single returns breaks up runs of losses** Dependence between consecutive returns is destroyed by independent resampling.

**3. What does a moving block bootstrap keep that the ordinary bootstrap destroys?**

- A. The average return
- B. Dependence within each block of consecutive values
- C. The exact order of the whole series

> [!success]- Answer
> **B. Dependence within each block of consecutive values** Blocks keep short-range structure; their order is random.

**4. In a permutation test, 12 of 1,000 shuffles beat the real result. What is the approximate p-value?**

- A. 0.12
- B. 0.012
- C. 0.988

> [!success]- Answer
> **B. 0.012** p ≈ share of shuffles at least as good as the real data.

**5. Your 3-year sample contains no crash. What can a bootstrap tell you about crash risk?**

- A. That it is zero
- B. Nothing beyond what the sample contains
- C. That it equals the historical average

> [!success]- Answer
> **B. Nothing beyond what the sample contains** Resampling only rearranges what was observed.

---

Up: [[Academy Index]] · Previous: [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]] · Next: [[AC Q2.5 Linear regression|Linear regression]]
