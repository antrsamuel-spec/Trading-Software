---
tags: [academy, lesson]
lesson: q-estimators
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q2-01-estimators.lesson
---

# Q2.1 Estimators, bias and efficiency

> **In plain words:** What an estimator is, bias, variance and mean squared error, why the sample variance divides by n − 1, how to measure volatility, and why the high and low of a bar carry extra information.

Up: [[Academy Index]] · Previous: [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]] · Next: [[AC Q2.2 Maximum likelihood|Maximum likelihood]]

| | |
|---|---|
| Path | Quant 2 · Statistics and inference · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q2.1 · about the Backtest window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]

> [!abstract]- Words used here
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Tick**: The smallest step a price can move.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Estimates are random too
2. Mean squared error
3. Why divide by n − 1?
4. Consistency and efficiency
5. Measuring volatility
6. Range-based volatility
7. Putting it together
8. Work it by hand
9. Check yourself (5 questions)

## Step 1: Estimates are random too

Every number a backtest reports, such as average trade, volatility, Sharpe ratio or win rate, is an **estimate**. It is computed from one sample of a process that could have produced a different sample. Run history again and the number comes out differently.

An **estimator** is the rule that turns data into the estimate, for example "add up the returns and divide by $n$". Because the data are random, the estimator is a random variable with its own distribution, called its **sampling distribution**. Statistics is mostly the study of those distributions.

Two questions describe an estimator $\hat{\theta}$ of a true value $\theta$:

- **Bias**: on average, is it right? $\operatorname{Bias}(\hat{\theta}) = E[\hat{\theta}] - \theta$
- **Variance**: how much does it scatter from sample to sample? $\operatorname{Var}(\hat{\theta})$

## Step 2: Mean squared error

The **mean squared error** combines both:

$$ \operatorname{MSE}(\hat{\theta}) = E\big[(\hat{\theta} - \theta)^2\big] = \operatorname{Bias}(\hat{\theta})^2 + \operatorname{Var}(\hat{\theta}) $$

An unbiased estimator is not automatically the best one. A slightly biased estimator with much lower variance can have a smaller MSE. This trade-off between bias and variance comes back in shrinkage (lesson [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]]), in robust statistics and throughout machine learning.

> [!info] Why the two parts add up
> Write $\hat{\theta} - \theta = (\hat{\theta} - E[\hat{\theta}]) + (E[\hat{\theta}] - \theta)$. Square it and take the expectation. The cross term is $2(E[\hat{\theta}] - \theta)\,E[\hat{\theta} - E[\hat{\theta}]]$, and the second factor is zero. What remains is the variance plus the squared bias.

## Step 3: Why divide by n − 1?

The obvious variance estimator divides the squared deviations from the sample mean by $n$. It is biased low, because the sample mean sits closer to the data than the true mean does: the data "used up" one degree of freedom to find $\bar{x}$.

$$ E\left[\frac{1}{n}\sum_{i=1}^{n}(X_i - \bar{X})^2\right] = \frac{n-1}{n}\,\sigma^2 $$

Dividing by $n - 1$ instead removes the bias. This is **Bessel's correction**, `ddof=1` in numpy. With 1,000 daily returns the difference is 0.1 % and does not matter. With 10 trades it is 10 %, which matters.

Note that the square root of an unbiased variance is still a slightly biased standard deviation. Unbiasedness does not survive non-linear transformations.

> [!example] Exercise: The bias of the sample variance
> Write `variance_estimates(rng, n, trials)`: draw `trials` samples of `n` standard normal values (`rng.standard_normal((trials, n))`). For every sample compute the variance dividing by `n` and the variance dividing by `n - 1`. Return the two averages over all trials as a tuple `(divide_by_n, divide_by_n_minus_1)`. The true variance is 1.
>
> Start from:
> ```python
> import numpy as np
>
> def variance_estimates(rng, n, trials):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def variance_estimates(rng, n, trials):
>     x = rng.standard_normal((trials, n))
>     return float(x.var(axis=1, ddof=0).mean()), float(x.var(axis=1, ddof=1).mean())
> ```

## Step 4: Consistency and efficiency

Two more words describe an estimator:

- **Consistent**: it converges to the true value as the sample grows. The sample mean is consistent by the law of large numbers. Both variance estimators above are consistent, because their difference vanishes for large $n$.
- **Efficient**: among unbiased estimators, it has the smallest variance. More efficient means you need less data for the same precision.

Efficiency is not academic. The standard error falls with $\sqrt{n}$, so an estimator with half the variance is worth **twice as much data**. In finance, where more history often does not exist, that is a big deal.

## Step 5: Measuring volatility

The usual volatility estimate is the standard deviation of log returns from close to close, scaled by the square root of time:

$$ \hat{\sigma}_{\text{annual}} = \hat{\sigma}_{\text{daily}}\sqrt{365} $$

(365 for crypto, which trades every day; about 252 for stock markets.) The square-root scaling assumes independent returns. With autocorrelation it is wrong: trending returns make long-horizon volatility larger than $\sqrt{T}$ suggests, and mean reversion makes it smaller. Lesson [[AC Q2.6 When regressions lie|When regressions lie]] returns to this.

A close-to-close estimate throws information away. Each daily bar also has a high and a low, and a wide range on a day that closed unchanged was still a volatile day.

## Step 6: Range-based volatility

The **Parkinson estimator** uses the high $H$ and low $L$ of each bar:

$$ \hat{\sigma}^2_{\text{P}} = \frac{1}{4 \ln 2}\cdot\frac{1}{n}\sum_{i=1}^{n}\left(\ln\frac{H_i}{L_i}\right)^2 $$

For a price that moves like geometric Brownian motion, it is about **five times as efficient** as close-to-close: one month of daily ranges measures volatility about as well as five months of closes.

Its weaknesses are real. It ignores overnight gaps (not an issue for crypto), it is biased low when prices are sampled coarsely (the true high is missed between ticks), and it assumes no drift. Garman–Klass and Yang–Zhang refine it with the open and close.

> [!example] Exercise: Volatility from the high and low
> Write `parkinson_vol(high, low)`: the Parkinson estimate of the volatility **per bar** (the square root of the formula above), given numpy arrays of highs and lows. The check simulates many days of fine-grained random-walk prices with a true daily volatility of 2 %, and compares your estimator with close-to-close.
>
> Start from:
> ```python
> import numpy as np
>
> def parkinson_vol(high, low):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def parkinson_vol(high, low):
>     r = np.log(np.asarray(high) / np.asarray(low))
>     return float(np.sqrt((r ** 2).mean() / (4 * np.log(2))))
> ```

## Step 7: Putting it together

**Worked example.** You estimate a coin's volatility from the last 20 daily returns and get 60 % a year. How sure is that number?

For normal returns the standard error of a sample standard deviation is about $\sigma/\sqrt{2n}$. With $n = 20$: $60\%/\sqrt{40} = 9.5$ percentage points. A rough 95 % range is $60\% \pm 19\%$, so anything from about 41 % to 79 %. Halving that error needs four times the data (80 days), and by then the volatility itself may have changed. That tension between noise and staleness runs through all of Quant 3.

> [!example] Exercise: How noisy is a volatility estimate?
> Write `vol_rel_se(n)`: the approximate relative standard error $1/\sqrt{2n}$ of a sample standard deviation. Then write `sim_rel_sd(rng, n, reps)`: draw `reps` samples of `n` standard normal values, compute each sample's standard deviation (`ddof=1`) and return the standard deviation of those estimates.
>
> Start from:
> ```python
> import numpy as np
>
> def vol_rel_se(n):
>     raise NotImplementedError("Replace this line with your code")
>
> def sim_rel_sd(rng, n, reps):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def vol_rel_se(n):
>     return 1 / np.sqrt(2 * n)
>
> def sim_rel_sd(rng, n, reps):
>     s = rng.standard_normal((reps, n)).std(axis=1, ddof=1)
>     return float(s.std())
> ```

## Step 8: Work it by hand

1. Estimator A is unbiased with standard deviation 2. Estimator B has bias 1 and standard deviation 1. Which has the lower mean squared error?
2. For the sample 1, 2, 3, 6: what is the variance dividing by $n - 1$, and dividing by $n$?
3. A 20-day volatility estimate is 60 % a year. Roughly what is its standard error?
4. How many days of data halve that standard error?

> [!info] Solutions
> 1. MSE = bias² + variance. A: $0 + 4 = 4$. B: $1 + 1 = 2$. The biased estimator is better here.
> 2. Mean 3; squared deviations 4, 1, 0, 9, sum 14. $14/3 = 4.67$ and $14/4 = 3.5$.
> 3. $60\%/\sqrt{40} \approx 9.5$ percentage points.
> 4. Four times as many: 80 days.

## Check yourself

**1. A volatility estimator gives the right value on average but scatters widely from sample to sample. Which statement is true?**

- A. It is unbiased but has high variance
- B. It is biased
- C. It has a low mean squared error

> [!success]- Answer
> **A. It is unbiased but has high variance** Bias is about the average; variance is about the scatter. MSE adds both.

**2. Why does the sample variance divide by n − 1?**

- A. To make it larger for safety
- B. Because deviations from the sample mean are on average smaller than from the true mean, and n − 1 removes that bias
- C. Because the first observation is not used

> [!success]- Answer
> **B. Because deviations from the sample mean are on average smaller than from the true mean, and n − 1 removes that bias** The sample mean is fitted to the data, which uses up one degree of freedom.

**3. Estimator A is unbiased with variance 4. Estimator B has bias 1 and variance 1. Which has the lower mean squared error?**

- A. A
- B. B
- C. They are equal

> [!success]- Answer
> **B. B** MSE(A) = 0 + 4 = 4; MSE(B) = 1² + 1 = 2.

**4. An estimator has half the variance of another. Roughly how much data does that save?**

- A. None, both are unbiased
- B. It needs about half as much data for the same precision
- C. It needs a quarter of the data

> [!success]- Answer
> **B. It needs about half as much data for the same precision** Variance falls like 1/n, so half the variance is worth twice the sample.

**5. Why can the Parkinson estimator measure volatility with fewer bars than close-to-close?**

- A. Because it assumes lower volatility
- B. Because the high and low show how far the price travelled within each bar, not only where it ended
- C. Because it uses a longer history

> [!success]- Answer
> **B. Because the high and low show how far the price travelled within each bar, not only where it ended** The range carries information that a close-to-close return discards.

---

Up: [[Academy Index]] · Previous: [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]] · Next: [[AC Q2.2 Maximum likelihood|Maximum likelihood]]
