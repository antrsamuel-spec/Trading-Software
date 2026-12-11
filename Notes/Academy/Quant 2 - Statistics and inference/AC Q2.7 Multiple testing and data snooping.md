---
tags: [academy, lesson]
lesson: q-multiple-testing
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q2-07-multiple-testing.lesson
---

# Q2.7 Multiple testing and data snooping

> **In plain words:** Why testing many ideas guarantees false discoveries, Bonferroni and Holm control, the false discovery rate of Benjamini and Hochberg, the expected best Sharpe ratio of useless strategies, and the deflated Sharpe ratio.

Up: [[Academy Index]] · Previous: [[AC Q2.6 When regressions lie|When regressions lie]] · Next: [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]]

| | |
|---|---|
| Path | Quant 2 · Statistics and inference · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q2.7 · about the Optimize and Robustness tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. The more you test, the more you find
2. Controlling the family-wise error rate
3. The false discovery rate
4. The best of many backtests
5. The deflated Sharpe ratio
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: The more you test, the more you find

At a 5 % significance level, one useless idea has a 5 % chance of looking good. Test 100 useless ideas and you expect **5** to pass; the chance that at least one passes is

$$ 1 - 0.95^{100} \approx 99.4\% $$

Every parameter combination in the Optimize tab, every indicator you tried and dropped, every timeframe you glanced at, is a test. Most researchers run hundreds without counting them. This is **data snooping**, and it is the single largest source of false strategies (lesson [[AC 6.10 Optimizing without fooling yourself|Optimizing without fooling yourself]] showed the practical side).

## Step 2: Controlling the family-wise error rate

The **family-wise error rate** (FWER) is the chance of even one false positive among all tests.

- **Bonferroni**: test each of $m$ hypotheses at $\alpha/m$. Simple and always valid, but strict: with 100 tests at 5 %, each needs $p < 0.0005$, about $|t| > 3.5$.
- **Holm**: sort the p-values from smallest to largest, $p_{(1)} \le \dots \le p_{(m)}$. Reject while $p_{(k)} \le \alpha/(m - k + 1)$; stop at the first failure. It controls the same error rate and always rejects at least as many as Bonferroni.

> [!question] Practice: Bonferroni threshold
> In the app this gives a new task with new numbers each time.

## Step 3: The false discovery rate

Controlling the chance of **any** false positive is often too strict for research, where you can afford a few wrong leads if most are right. The **false discovery rate** (FDR) is the expected share of false positives among the ideas you accept.

The **Benjamini–Hochberg** procedure controls it at level $q$: sort the p-values, find the largest $k$ with

$$ p_{(k)} \le \frac{k}{m}\,q $$

and accept the $k$ smallest. It finds far more real effects than Bonferroni when many are present.

> [!example] Exercise: Holm and Benjamini–Hochberg
> Write `holm(p, alpha=0.05)` and `bh(p, q=0.05)`. Each takes an array of p-values and returns a boolean numpy array (same order as the input) marking which hypotheses are rejected. Use `np.argsort` to sort and put the answers back in the original order.
>
> Start from:
> ```python
> import numpy as np
>
> def holm(p, alpha=0.05):
>     raise NotImplementedError("Replace this line with your code")
>
> def bh(p, q=0.05):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def holm(p, alpha=0.05):
>     p = np.asarray(p, dtype=float)
>     m = len(p)
>     order = np.argsort(p)
>     out = np.zeros(m, dtype=bool)
>     for k, i in enumerate(order):
>         if p[i] > alpha / (m - k):
>             break
>         out[i] = True
>     return out
>
> def bh(p, q=0.05):
>     p = np.asarray(p, dtype=float)
>     m = len(p)
>     order = np.argsort(p)
>     passed = np.nonzero(p[order] <= np.arange(1, m + 1) / m * q)[0]
>     out = np.zeros(m, dtype=bool)
>     if len(passed):
>         out[order[: passed[-1] + 1]] = True
>     return out
> ```

## Step 4: The best of many backtests

Suppose you try $N$ strategy variants, all with a true Sharpe ratio of zero, and keep the best. Its backtest Sharpe is not zero. For independent trials whose Sharpe estimates have standard error $\sigma_{SR}$, the expected maximum is approximately

$$ E\big[\max \widehat{SR}\big] \approx \sigma_{SR}\left((1-\gamma)\,\Phi^{-1}\!\left(1 - \tfrac{1}{N}\right) + \gamma\,\Phi^{-1}\!\left(1 - \tfrac{1}{Ne}\right)\right) $$

with $\gamma \approx 0.5772$ (the Euler–Mascheroni constant). With 2 years of data, $\sigma_{SR} \approx 0.71$ (lesson [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]); the best of 100 useless variants then shows an annual Sharpe of about **1.8**. That is a very convincing-looking backtest made purely of noise.

> [!example] Exercise: The best of N useless strategies
> Write `expected_max_sharpe(n_trials, se)` using the formula above. `NormalDist().inv_cdf` gives $\Phi^{-1}$. The check compares it with a simulation.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def expected_max_sharpe(n_trials, se):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> from statistics import NormalDist
>
> def expected_max_sharpe(n_trials, se):
>     g = 0.5772156649
>     inv = NormalDist().inv_cdf
>     return se * ((1 - g) * inv(1 - 1 / n_trials) + g * inv(1 - 1 / (n_trials * math.e)))
> ```

## Step 5: The deflated Sharpe ratio

Bailey and López de Prado's **deflated Sharpe ratio** turns this into a test: it asks how likely the observed best Sharpe is to exceed the expected maximum of $N$ useless trials, also correcting for skewness, fat tails and track length. It needs one number most researchers never record: **how many trials you ran**.

Practical rules that follow:

- Keep a log of every variant you test, including failures. The Optimize tab's grid size is your $N$.
- Demand a higher bar when $N$ is large. Harvey, Liu and Zhu (2016) argue that new factors in finance need $t > 3$, not 2.
- Keep a final **holdout** period that you test **once**. One test has $N = 1$.

## Step 6: Putting it together

**Worked example.** You backtest 100 variations of an idea, none of which has an edge, over three years. The annual Sharpe ratio of each has a standard error of about $1/\sqrt{3} = 0.58$. The **best** of 100 independent standard normal draws is, on average, about 2.5. So the best useless variation shows an annual Sharpe ratio of about $2.5 \times 0.58 = 1.45$.

A good-looking best result from a search is the expected outcome of the search, not evidence. The deflated Sharpe ratio compares the winner with that expected maximum instead of with zero.

> [!example] Exercise: The expected best of N
> Write `sim_expected_max(rng, N, reps)`: the average, over `reps` trials, of the largest of `N` standard normal draws. Then write `approx_expected_max(N)`: the approximation used by the deflated Sharpe ratio, $(1-\gamma)\,\Phi^{-1}(1 - 1/N) + \gamma\,\Phi^{-1}(1 - 1/(Ne))$ with $\gamma = 0.5772$.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def sim_expected_max(rng, N, reps):
>     raise NotImplementedError("Replace this line with your code")
>
> def approx_expected_max(N):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def sim_expected_max(rng, N, reps):
>     return float(rng.standard_normal((reps, N)).max(axis=1).mean())
>
> def approx_expected_max(N):
>     g, inv = 0.5772156649, NormalDist().inv_cdf
>     return (1 - g) * inv(1 - 1 / N) + g * inv(1 - 1 / (N * np.e))
> ```

## Step 7: Work it by hand

1. You test 20 useless ideas at 5 %. Expected false positives? Probability of at least one?
2. What is the Bonferroni threshold for 50 tests at a 5 % family-wise level?
3. Holm's method, $m = 3$, sorted p-values 0.001, 0.012, 0.03. Which are rejected at 5 %?
4. Benjamini–Hochberg, $m = 4$, $q = 5\%$, sorted p-values 0.001, 0.02, 0.04, 0.3. Which are rejected?

> [!info] Solutions
> 1. One; $1 - 0.95^{20} = 64\%$.
> 2. $0.05/50 = 0.001$.
> 3. Compare with $0.05/3 = 0.0167$, $0.05/2 = 0.025$, $0.05$: all three pass in turn, so all three are rejected.
> 4. Thresholds $k q/m$: 0.0125, 0.025, 0.0375, 0.05. The largest $k$ with $p_k \le kq/m$ is 2, so the first two are rejected.

## Check yourself

**1. You test 20 useless ideas at 5 %. How many do you expect to pass?**

- A. 0
- B. 1
- C. 5

> [!success]- Answer
> **B. 1** 20 × 0.05 = 1.

**2. With 50 tests and a family-wise level of 5 %, what threshold does Bonferroni use for each p-value?**

- A. 0.05
- B. 0.001
- C. 0.0025

> [!success]- Answer
> **B. 0.001** 0.05 / 50 = 0.001.

**3. What does the false discovery rate control?**

- A. The chance of any false positive
- B. The expected share of false positives among the accepted results
- C. The power of each test

> [!success]- Answer
> **B. The expected share of false positives among the accepted results** FDR is about the proportion, FWER about the existence of any error.

**4. You try 100 variants with no edge, 2 years each, and keep the best. Roughly what Sharpe ratio does it show?**

- A. Close to 0
- B. Close to 1.8
- C. Exactly 2

> [!success]- Answer
> **B. Close to 1.8** The expected maximum of 100 noisy estimates is about 2.5 standard errors.

**5. What single number does the deflated Sharpe ratio need that most backtests do not report?**

- A. The maximum drawdown
- B. The number of trials run before choosing the strategy
- C. The win rate

> [!success]- Answer
> **B. The number of trials run before choosing the strategy** Without N, the selection bias cannot be measured.

---

Up: [[Academy Index]] · Previous: [[AC Q2.6 When regressions lie|When regressions lie]] · Next: [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]]
