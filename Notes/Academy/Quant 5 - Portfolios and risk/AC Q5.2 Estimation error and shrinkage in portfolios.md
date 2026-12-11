---
tags: [academy, lesson]
lesson: q-estimation-error
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q5-02-estimation-error.lesson
---

# Q5.2 Estimation error and shrinkage in portfolios

> **In plain words:** Why optimised weights built from estimated inputs swing wildly and disappoint out of sample, why expected returns are the main culprit, shrinking covariance matrices and expected returns, and why equal weights are so hard to beat.

Up: [[Academy Index]] · Previous: [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]] · Next: [[AC Q5.3 Risk contributions and risk parity|Risk contributions and risk parity]]

| | |
|---|---|
| Path | Quant 5 · Portfolios and risk · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q5.2 · about the Portfolio tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]] and [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]]

> [!abstract]- Words used here
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The error maximiser
2. Means are the problem
3. Shrinking the covariance matrix
4. Shrinking expected returns
5. Why 1/N is hard to beat
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: The error maximiser

Lesson [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]] treats $\mu$ and $\Sigma$ as known. In practice you estimate them from history, and the optimiser cannot tell signal from noise. It puts the most weight where estimated returns are highest and estimated risks lowest, which is exactly where estimation errors have been most favourable. Out of sample, those errors do not repeat.

DeMiguel, Garlappi and Uppal (2009) compared 14 optimisation methods with the naive **equal-weight** (1/N) portfolio on real data. None beat 1/N consistently out of sample. They estimated that sample-based mean–variance needs on the order of **thousands of months** of data to reliably beat 1/N with 25 assets.

## Step 2: Means are the problem

How precise are the inputs? From lesson [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]:

- The standard error of a mean return over $T$ years is $\sigma/\sqrt{T}$. For a coin with 80 % volatility and 5 years of data: $0.8/\sqrt{5} = 36\%$ a year. The estimate of its expected return is essentially noise.
- The standard error of a volatility estimate is about $\sigma/\sqrt{2N}$, where $N$ is the number of **observations**, not years. With 5 years of daily data, $N \approx 1{,}800$: about 1.7 % relative error.

Sampling more often makes risk estimates more precise. It does nothing for the mean: the mean depends only on the length of the history (the start and end price). Risks are estimable; expected returns, from price history alone, mostly are not.

Chopra and Ziemba (1993) found that errors in means do roughly ten times as much damage to optimised portfolios as errors in variances, and twenty times as much as errors in covariances.

> [!example] Exercise: How much do optimised weights swing?
> Write `weight_spread(rng, mu, cov, T, trials)`: for each trial, simulate `T` independent normal return vectors with mean `mu` and covariance `cov` (`rng.multivariate_normal(mu, cov, size=T)`), estimate the sample mean and covariance (`np.cov(x, rowvar=False)`), and compute both the minimum-variance weights and the tangency weights with `rf = 0`. Return `(sd_min_var, sd_tangency)`: the average across assets of the standard deviation of each weight across trials.
>
> Start from:
> ```python
> import numpy as np
>
> def weight_spread(rng, mu, cov, T, trials):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def weight_spread(rng, mu, cov, T, trials):
>     mv, tg = [], []
>     for _ in range(trials):
>         x = rng.multivariate_normal(mu, cov, size=T)
>         m, s = x.mean(axis=0), np.cov(x, rowvar=False)
>         a = np.linalg.solve(s, np.ones(len(mu)))
>         b = np.linalg.solve(s, m)
>         mv.append(a / a.sum())
>         tg.append(b / b.sum())
>     return float(np.std(mv, axis=0).mean()), float(np.std(tg, axis=0).mean())
> ```

## Step 3: Shrinking the covariance matrix

Even $\Sigma$ causes trouble when there are many assets relative to observations. A sample covariance matrix of $n$ assets has $n(n+1)/2$ parameters: 1,275 for 50 assets. Its smallest eigenvalues (lesson [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]]) are biased far too low, so the optimiser finds combinations that look almost riskless and are not. With $T < n$, the matrix cannot even be inverted.

**Shrinkage** (lesson [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]]) mixes the sample estimate $S$ with a simple, stable **target** $F$:

$$ \hat{\Sigma} = \delta\,F + (1 - \delta)\,S \qquad 0 \le \delta \le 1 $$

A common target keeps each asset's own variance but replaces every correlation by the **average** correlation (Ledoit and Wolf, 2004). Ledoit and Wolf also derived the optimal $\delta$ from the data. Shrinkage pulls the extreme eigenvalues towards the middle, and the optimiser loses its illusory near-riskless combinations.

> [!example] Exercise: Shrinking towards constant correlation
> Write `constant_corr_target(S)`: the matrix with the same diagonal as `S` and every off-diagonal element equal to $\bar{\rho}\,\sigma_i\sigma_j$, where $\bar{\rho}$ is the average off-diagonal correlation of `S`. Then write `shrink_cov(S, delta)`: $\delta F + (1-\delta)S$.
>
> Start from:
> ```python
> import numpy as np
>
> def constant_corr_target(S):
>     raise NotImplementedError("Replace this line with your code")
>
> def shrink_cov(S, delta):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def constant_corr_target(S):
>     S = np.asarray(S, float)
>     sd = np.sqrt(np.diag(S))
>     corr = S / np.outer(sd, sd)
>     n = len(S)
>     rbar = (corr.sum() - n) / (n * (n - 1))
>     F = rbar * np.outer(sd, sd)
>     np.fill_diagonal(F, np.diag(S))
>     return F
>
> def shrink_cov(S, delta):
>     return delta * constant_corr_target(S) + (1 - delta) * np.asarray(S, float)
> ```

## Step 4: Shrinking expected returns

The same idea applies to means. Pull each asset's estimated return towards a common value, for example the cross-sectional average or zero, with a weight set by how noisy the estimates are:

$$ \hat{\mu}_i^{\text{shrunk}} = \bar{\mu} + w\,(\hat{\mu}_i - \bar{\mu}) \qquad w = \frac{\tau^2}{\tau^2 + s^2} $$

where $s$ is the standard error of each mean and $\tau$ the spread of the true means. This is the precision weighting of lesson [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]], applied across assets: the **James–Stein** estimator. When $s \gg \tau$, as for most return histories, $w$ is small, and the shrunk portfolio moves towards minimum variance or equal weights.

The **Black–Litterman** model (1992) formalises this: it starts from the returns implied by market weights and blends in the investor's own views, each with its own confidence.

> [!example] Exercise: Shrinking means and the out-of-sample test
> Write `shrink_means(m, se, tau)`: shrink the vector `m` towards its own average with $w = \tau^2/(\tau^2 + \text{se}^2)$. Then write `oos_sharpe(w, mu, cov)`: the **true** Sharpe ratio (rf = 0) of weights `w` under the true `mu` and `cov`. The check estimates weights on a short sample and scores them on the truth.
>
> Start from:
> ```python
> import numpy as np
>
> def shrink_means(m, se, tau):
>     raise NotImplementedError("Replace this line with your code")
>
> def oos_sharpe(w, mu, cov):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def shrink_means(m, se, tau):
>     m = np.asarray(m, float)
>     w = tau ** 2 / (tau ** 2 + se ** 2)
>     return m.mean() + w * (m - m.mean())
>
> def oos_sharpe(w, mu, cov):
>     w = np.asarray(w, float)
>     return float(w @ mu / np.sqrt(w @ cov @ w))
> ```

## Step 5: Why 1/N is hard to beat

Equal weights estimate nothing, so they have no estimation error. They are biased (they ignore real differences in risk and return), but their variance is zero. By the bias–variance trade-off of lesson [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]], that often wins. Practical consequences:

- Treat equal weights (or inverse volatility, which only needs risks) as the **benchmark** any optimiser must beat out of sample.
- If you optimise, constrain it: no short positions, maximum weights, shrunk inputs (lesson [[AC Q5.10 Building a portfolio in practice|Building a portfolio in practice]]).
- The Portfolio tab's inverse-volatility weights are estimated on the same period they are applied to, and the app says so: a fair test applies weights estimated on an earlier period to a later one.

## Step 6: Work it by hand

1. A coin has 70 % annual volatility. With 4 years of data, what is the standard error of its estimated expected return? Is a measured 40 % a year significantly above zero?
2. With 10 years of daily data (3,650 days), roughly what is the relative standard error of a volatility estimate?
3. How many free parameters does a sample covariance matrix of 20 assets have?
4. Means of three strategies: 12 %, 4 %, 8 %. Their standard error is 6 %, and the true means are thought to spread by 3 %. Shrink them.

> [!info] Solutions
> 1. $0.7/\sqrt{4} = 35\%$. A measured 40 % gives $t = 40/35 \approx 1.1$: not significant. You cannot tell from 4 years whether the coin has any positive expected return.
> 2. $1/\sqrt{2 \times 3650} \approx 1.2\%$ of the volatility itself. Risk estimates are far more precise than return estimates.
> 3. $20 \times 21/2 = 210$.
> 4. Average 8 %. $w = 9/(9 + 36) = 0.2$. Shrunk: $8 + 0.2 \times 4 = 8.8\%$, $8 - 0.2 \times 4 = 7.2\%$, and 8 %. The spread falls from 8 points to 1.6.

## Check yourself

**1. Why are optimised portfolios called "error maximisers"?**

- A. They overweight assets whose estimated returns are highest, often because of favourable estimation errors
- B. Because the algebra is unstable
- C. Because they ignore covariances

> [!success]- Answer
> **A. They overweight assets whose estimated returns are highest, often because of favourable estimation errors** The optimiser cannot tell luck from skill in its inputs.

**2. Sampling daily instead of monthly over the same years improves which estimate?**

- A. The expected return
- B. The volatility and correlations
- C. Both equally

> [!success]- Answer
> **B. The volatility and correlations** The mean depends only on the start and end of the history.

**3. What does shrinking a covariance matrix towards constant correlation do to its smallest eigenvalues?**

- A. Lowers them further
- B. Raises them, removing illusory near-riskless combinations
- C. Leaves them unchanged

> [!success]- Answer
> **B. Raises them, removing illusory near-riskless combinations** The sample underestimates small eigenvalues; shrinkage pulls them back.

**4. Why can equal weights beat an optimised portfolio out of sample?**

- A. Equal weights are always optimal
- B. They have no estimation error; the optimiser's error can outweigh its theoretical advantage
- C. Optimisers cannot handle many assets

> [!success]- Answer
> **B. They have no estimation error; the optimiser's error can outweigh its theoretical advantage** A bias–variance trade-off.

**5. The Portfolio tab estimates inverse-volatility weights on the same period it tests them. Why does the app warn about it?**

- A. Inverse volatility is wrong
- B. Weights fitted and tested on the same data look better than they will on new data
- C. It uses too few legs

> [!success]- Answer
> **B. Weights fitted and tested on the same data look better than they will on new data** In-sample estimation flatters the result.

---

Up: [[Academy Index]] · Previous: [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]] · Next: [[AC Q5.3 Risk contributions and risk parity|Risk contributions and risk parity]]
