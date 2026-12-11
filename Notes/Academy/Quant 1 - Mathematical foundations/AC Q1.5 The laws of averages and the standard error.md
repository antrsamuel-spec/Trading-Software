---
tags: [academy, lesson]
lesson: q-averages
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q1-05-averages.lesson
---

# Q1.5 The laws of averages and the standard error

> **In plain words:** The law of large numbers, the central limit theorem, standard errors and confidence intervals, and how many years of data it takes to tell skill from luck.

Up: [[Academy Index]] · Previous: [[AC Q1.4 Expectation, variance and correlation|Expectation, variance and correlation]] · Next: [[AC Q1.6 Calculus for finance|Calculus for finance]]

| | |
|---|---|
| Path | Quant 1 · Mathematical foundations · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q1.5 · about the Backtest and Robustness tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.4 Expectation, variance and correlation|Expectation, variance and correlation]]

> [!abstract]- Words used here
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **t-statistic**: How large a result is compared with what luck produces.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The law of large numbers
2. The standard error
3. The central limit theorem
4. How noisy is a Sharpe ratio?
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: The law of large numbers

Average $n$ independent draws of the same random variable with mean $\mu$:

$$ \bar{X}_n = \frac{1}{n}\sum_{i=1}^{n} X_i $$

The **law of large numbers** says that $\bar{X}_n$ gets closer and closer to $\mu$ as $n$ grows. It is the reason a casino with a small edge earns money with near certainty over millions of bets, and the reason a backtest with many trades tells you more than one with a few.

It says nothing about how fast. That is the job of the next result.

## Step 2: The standard error

Because variances of independent variables add, the variance of the average is

$$ \operatorname{Var}(\bar{X}_n) = \frac{1}{n^2} \cdot n\sigma^2 = \frac{\sigma^2}{n} \qquad \operatorname{SE} = \frac{\sigma}{\sqrt{n}} $$

The **standard error** $\sigma/\sqrt{n}$ is the typical size of the error of an average. It shrinks only with the **square root** of the sample: four times as much data halves the error, a hundred times as much divides it by ten.

Example. A strategy's trades average +0.2 % with a standard deviation of 2 %. After 100 trades the standard error of the average is $2\%/10 = 0.2\%$, as large as the average itself. You cannot yet tell it apart from zero.

> [!question] Practice: Standard error and t-statistic of an average
> In the app this gives a new task with new numbers each time.

## Step 3: The central limit theorem

The **central limit theorem** (CLT) says more: whatever the distribution of each $X_i$ (with finite variance), the average is approximately **normal** for large $n$:

$$ \frac{\bar{X}_n - \mu}{\sigma/\sqrt{n}} \;\approx\; N(0, 1) $$

That is why the normal distribution appears everywhere, and why "estimate ± 2 standard errors" is a sensible 95 % **confidence interval**:

$$ \bar{x} \pm 1.96\,\frac{s}{\sqrt{n}} $$

The **t-statistic** of lesson [[AC 6.9 The statistics you need|The statistics you need]] is the same idea: $t = \bar{x} / (s/\sqrt{n})$ counts how many standard errors the average lies from zero.

> [!warning] Careful
> "Large $n$" depends on the distribution. For fat-tailed returns, the average converges slowly: a few extreme days can dominate a whole sample. A backtest whose profit comes mostly from three trades has far less information than its trade count suggests.

> [!example] Exercise: Watching the central limit theorem
> Write `sample_means(rng, n, trials)`: draw `trials` samples of `n` values each from an exponential distribution with mean 1 (`rng.exponential(1.0, size=(trials, n))`), and return the array of the `trials` sample means. The check confirms that their spread matches $1/\sqrt{n}$, even though a single exponential draw is very skewed.
>
> Start from:
> ```python
> import numpy as np
>
> def sample_means(rng, n, trials):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def sample_means(rng, n, trials):
>     return rng.exponential(1.0, size=(trials, n)).mean(axis=1)
> ```

## Step 4: How noisy is a Sharpe ratio?

The **Sharpe ratio** is mean return divided by volatility, usually annualised. With $T$ years of independent, roughly normal returns, its standard error is approximately

$$ \operatorname{SE}(\widehat{SR}) \approx \sqrt{\frac{1 + \tfrac{1}{2}SR^2}{T}} $$

where $SR$ is the annual Sharpe ratio. For realistic values the term in the numerator is close to 1, so the standard error is roughly $1/\sqrt{T}$.

To show that a true Sharpe of 0.5 is above zero with $t \approx 2$, you need $0.5\sqrt{T} \approx 2$, so $T \approx 16$ **years** of data. For a Sharpe of 1, four years. For 2, one year.

$$ T \approx \left(\frac{t}{SR}\right)^2 $$

This is sobering and important: moderate edges cannot be confirmed from a few months of results, live or backtested. High-frequency strategies escape the problem only because they produce many independent bets per day.

> [!info] Where the formula comes from
> For normal returns, the estimated mean has variance $\sigma^2/T$ and the estimated volatility has variance about $\sigma^2/(2T)$. The Sharpe ratio combines both errors; the delta method (a first-order Taylor expansion, lesson [[AC Q1.6 Calculus for finance|Calculus for finance]]) gives the formula above. Fat tails and autocorrelation make the true error larger. Lo (2002) gives the corrections.

> [!example] Exercise: How much data do you need?
> Write `years_needed(sr, t=2.0)`: the years of data needed for a strategy with annual Sharpe ratio `sr` to reach the t-statistic `t`, using $T = (t/SR)^2$. Then write `sharpe_se(sr, years)` with the formula $\sqrt{(1 + SR^2/2)/T}$.
>
> Start from:
> ```python
> import math
>
> def years_needed(sr, t=2.0):
>     raise NotImplementedError("Replace this line with your code")
>
> def sharpe_se(sr, years):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def years_needed(sr, t=2.0):
>     return (t / sr) ** 2
>
> def sharpe_se(sr, years):
>     return math.sqrt((1 + sr ** 2 / 2) / years)
> ```

## Step 5: Putting it together

**Worked example.** 400 trades average +0.3 R with a standard deviation of 2 R.

- Standard error: $2/\sqrt{400} = 0.1$ R.
- t-statistic: $0.3/0.1 = 3$.
- 95 % confidence interval: $0.3 \pm 1.96 \times 0.1 = [0.104,\; 0.496]$ R.

The interval is wide: the true edge could be a third of what you measured or two thirds more. And this assumes independent trades. If they cluster (several trades on the same move), the effective $n$ is smaller and the interval wider still.

> [!example] Exercise: Confidence intervals that work
> Write `mean_ci(x, z=1.96)`: the interval $\bar{x} \pm z\,s/\sqrt{n}$ with `ddof=1`, as a tuple. The check verifies that about 95 % of intervals from repeated samples contain the true mean.
>
> Start from:
> ```python
> import numpy as np
>
> def mean_ci(x, z=1.96):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def mean_ci(x, z=1.96):
>     x = np.asarray(x, dtype=float)
>     se = x.std(ddof=1) / np.sqrt(len(x))
>     return float(x.mean() - z * se), float(x.mean() + z * se)
> ```

## Step 6: Work it by hand

1. 100 trades average +0.5 % with a standard deviation of 4 %. What are the standard error and the t-statistic?
2. How many times as many trades do you need to halve the standard error?
3. A strategy has a true annual Sharpe ratio of 0.8. About how many years of data are needed for $t \approx 2$?
4. Mean 1.2, standard deviation 3, 36 observations. What is the 95 % confidence interval?

> [!info] Solutions
> 1. SE $= 4/10 = 0.4\%$; $t = 0.5/0.4 = 1.25$. Not distinguishable from zero.
> 2. Four times: the error falls with $\sqrt{n}$.
> 3. $(2/0.8)^2 = 6.25$ years.
> 4. SE $= 3/6 = 0.5$. $1.2 \pm 0.98 = [0.22,\; 2.18]$.

## Check yourself

**1. You quadruple the number of independent trades in a backtest. What happens to the standard error of the average trade?**

- A. It falls to a quarter
- B. It halves
- C. It stays the same

> [!success]- Answer
> **B. It halves** The standard error is σ/√n: four times n halves it.

**2. Average trade +0.5 %, standard deviation 5 %, 400 trades. What is the t-statistic of the average?**

- A. 2
- B. 0.1
- C. 40

> [!success]- Answer
> **A. 2** SE = 5 % / √400 = 0.25 %; t = 0.5 / 0.25 = 2.

**3. What does the central limit theorem say?**

- A. Every return series is normal
- B. Averages of many independent draws are approximately normal, whatever the distribution of one draw
- C. The average always equals the true mean

> [!success]- Answer
> **B. Averages of many independent draws are approximately normal, whatever the distribution of one draw** It is about the distribution of the average, not of single draws.

**4. Roughly how many years of independent data are needed to show a true annual Sharpe of 0.5 with t ≈ 2?**

- A. 1
- B. 4
- C. 16

> [!success]- Answer
> **C. 16** T ≈ (2 / 0.5)² = 16.

**5. Why can a backtest of 500 trades carry much less information than its count suggests?**

- A. Because 500 is a small number
- B. Because with fat tails a few extreme trades can dominate the result, and clustered trades are not independent
- C. Because the standard error grows with n

> [!success]- Answer
> **B. Because with fat tails a few extreme trades can dominate the result, and clustered trades are not independent** The √n rule assumes independent draws with finite, well-behaved variance.

---

Up: [[Academy Index]] · Previous: [[AC Q1.4 Expectation, variance and correlation|Expectation, variance and correlation]] · Next: [[AC Q1.6 Calculus for finance|Calculus for finance]]
