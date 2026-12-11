---
tags: [academy, lesson]
lesson: q-stationarity
path: quant track
minutes: 45
source: frontend/src/academy/lessons/q3-01-stationarity.lesson
---

# Q3.1 Stationarity and random walks

> **In plain words:** What a stationary series is, why prices are not and returns nearly are, white noise and random walks, the autocorrelation function, and the variance ratio test for trends and mean reversion.

Up: [[Academy Index]] · Previous: [[AC Q2.10 Designing an honest test|Designing an honest test]] · Next: [[AC Q3.2 Testing for dependence|Testing for dependence]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.1 · about the Chart and Research tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.6 When regressions lie|When regressions lie]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **t-statistic**: How large a result is compared with what luck produces.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Time order matters
2. Stationarity
3. White noise and the random walk
4. The autocorrelation function
5. Testing for a random walk: the variance ratio
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Time order matters

Quant 2 mostly treated observations as independent draws. Market data are a **time series**: each value comes after the previous one, and today may depend on yesterday. This part is about that dependence: measuring it, modelling it and not being fooled by it.

The first question about any series is whether its statistical behaviour stays the same over time.

## Step 2: Stationarity

A series is (weakly) **stationary** if its mean, its variance and its autocovariances do not depend on time:

$$ E[X_t] = \mu \qquad \operatorname{Var}(X_t) = \sigma^2 \qquad \operatorname{Cov}(X_t, X_{t-k}) = \gamma_k \quad \text{for all } t $$

Stationarity is what makes the past informative about the future. Every estimate in Quant 2 (a mean, a volatility, a regression slope) assumes the thing being estimated exists and stays put.

- **Prices** are not stationary. Bitcoin's average price in 2015 says nothing about its average price today; the variance of the price level grows without limit.
- **Returns** are much closer. Their mean stays near zero and their distribution looks similar across years, although volatility changes (lesson [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]] deals with that).

## Step 3: White noise and the random walk

**White noise** $\varepsilon_t$ has mean zero, constant variance and no autocorrelation. It is the simplest stationary series.

A **random walk** adds white noise up:

$$ P_t = P_{t-1} + \varepsilon_t = P_0 + \sum_{s=1}^{t}\varepsilon_s \qquad \operatorname{Var}(P_t - P_0) = t\,\sigma^2 $$

Its variance grows with $t$, so it is not stationary. Its **differences** are white noise, so they are. A series that becomes stationary after differencing once is called **integrated of order one**, I(1). Log prices are close to I(1); log returns are their differences.

This is why lesson [[AC Q2.6 When regressions lie|When regressions lie]] said: regress returns, not prices.

## Step 4: The autocorrelation function

The **autocorrelation** at lag $k$ measures how much a value is related to the value $k$ steps earlier:

$$ \hat{\rho}_k = \frac{\sum_{t=k+1}^{n}(x_t - \bar{x})(x_{t-k} - \bar{x})}{\sum_{t=1}^{n}(x_t - \bar{x})^2} $$

Plotted against $k$, it is the **autocorrelation function** (ACF). For white noise, each $\hat{\rho}_k$ is approximately $N(0, 1/n)$, so values outside $\pm 1.96/\sqrt{n}$ are unusual.

Daily returns of liquid markets show autocorrelations very close to zero. Their **absolute** or squared returns show large, slowly decaying autocorrelations: volatility clusters, which is the subject of lessons 5 and 6.

> [!example] Exercise: The autocorrelation function
> Write `acf(x, lags)`: a numpy array of $\hat{\rho}_1, \dots, \hat{\rho}_{\text{lags}}$ using the formula above (the same denominator for every lag).
>
> Start from:
> ```python
> import numpy as np
>
> def acf(x, lags):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def acf(x, lags):
>     d = np.asarray(x, dtype=float) - np.mean(x)
>     den = d @ d
>     return np.array([d[k:] @ d[:-k] / den for k in range(1, lags + 1)])
> ```

## Step 5: Testing for a random walk: the variance ratio

If log prices follow a random walk, the variance of $q$-period returns is $q$ times the variance of one-period returns. The **variance ratio** compares them:

$$ \operatorname{VR}(q) = \frac{\operatorname{Var}(r_t + r_{t-1} + \dots + r_{t-q+1})}{q\,\operatorname{Var}(r_t)} $$

- $\operatorname{VR} \approx 1$: consistent with a random walk.
- $\operatorname{VR} > 1$: positive autocorrelation, **trending** (momentum).
- $\operatorname{VR} < 1$: negative autocorrelation, **mean reversion**.

It also shows when the square-root-of-time rule for scaling volatility (lesson [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]]) fails: annualising with $\sqrt{365}$ is right only when $\operatorname{VR} = 1$.

> [!example] Exercise: The variance ratio
> Write `variance_ratio(r, q)`: compute the overlapping $q$-period sums of the returns `r` (`np.convolve(r, np.ones(q), "valid")`), and divide their variance by `q` times the variance of `r`.
>
> Start from:
> ```python
> import numpy as np
>
> def variance_ratio(r, q):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def variance_ratio(r, q):
>     r = np.asarray(r, dtype=float)
>     sums = np.convolve(r, np.ones(q), "valid")
>     return float(sums.var() / (q * r.var()))
> ```

> [!info] Unit-root tests
> The **augmented Dickey–Fuller** test asks whether a series has a unit root (is I(1)) by regressing $\Delta x_t$ on $x_{t-1}$ and lagged differences. Under the null its t-statistic does **not** follow the usual distribution; it has its own critical values (about −2.86 at 5 % with a constant). Lesson [[AC Q3.8 Cointegration and pairs|Cointegration and pairs]] uses the same idea on a spread.

## Step 6: Putting it together

**Worked example.** You compute the first 20 autocorrelations of 500 daily returns. For white noise, each has a standard error of about $1/\sqrt{n} = 0.045$, so the 95 % band is $\pm 1.96/\sqrt{500} = \pm 0.088$. Even for pure noise, about one of the 20 (5 %) should fall outside. One "significant" lag out of 20 is what chance produces. A whole cluster, or a big first lag, is something else.

The same logic applies to the variance ratio: with a lag-1 autocorrelation of $\rho$, $VR(2) = 1 + \rho$. A value of 0.9 means $\rho = -0.1$, a hint of mean reversion that still needs a test.

> [!example] Exercise: How often noise looks significant
> Write `acf_lags(x, K)`: the sample autocorrelations at lags 1 to `K` (demean, then $\sum x_t x_{t-k} / \sum x_t^2$), as a numpy array. Then write `share_outside(x, K)`: the share of those lags with $|r_k| > 1.96/\sqrt{n}$.
>
> Start from:
> ```python
> import numpy as np
>
> def acf_lags(x, K):
>     raise NotImplementedError("Replace this line with your code")
>
> def share_outside(x, K):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def acf_lags(x, K):
>     x = np.asarray(x, dtype=float) - np.mean(x)
>     d = x @ x
>     return np.array([x[k:] @ x[:-k] / d for k in range(1, K + 1)])
>
> def share_outside(x, K):
>     return float((np.abs(acf_lags(x, K)) > 1.96 / np.sqrt(len(x))).mean())
> ```

## Step 7: Work it by hand

1. Daily volatility is 3 % and returns are independent. What is the 10-day volatility?
2. The lag-1 autocorrelation is −0.1. What is $VR(2)$?
3. What is the 95 % white-noise band for autocorrelations from 500 observations?
4. You test 20 lags of white noise. How many do you expect outside that band?

> [!info] Solutions
> 1. $3\% \times \sqrt{10} = 9.5\%$.
> 2. $1 + \rho = 0.9$.
> 3. $\pm 1.96/\sqrt{500} = \pm 0.088$.
> 4. One (5 % of 20).

## Check yourself

**1. Which series is closest to stationary?**

- A. Bitcoin's price
- B. Bitcoin's daily log returns
- C. The cumulative sum of daily returns

> [!success]- Answer
> **B. Bitcoin's daily log returns** Prices and cumulative sums wander; returns fluctuate around a stable level.

**2. How does the variance of a random walk's change over t steps grow?**

- A. It stays constant
- B. In proportion to t
- C. In proportion to t²

> [!success]- Answer
> **B. In proportion to t** Variances of independent steps add up.

**3. With 2,500 daily returns, roughly what size of lag-1 autocorrelation is unusual for white noise?**

- A. Above about 0.04 in absolute value
- B. Above 0.5
- C. Any value above 0

> [!success]- Answer
> **A. Above about 0.04 in absolute value** 1.96 / √2500 ≈ 0.039.

**4. A variance ratio VR(10) of 0.6 suggests what?**

- A. Trending returns
- B. Mean-reverting returns
- C. A pure random walk

> [!success]- Answer
> **B. Mean-reverting returns** Negative autocorrelation makes long-horizon variance smaller than q times the short one.

**5. Daily returns show no autocorrelation, but absolute returns do. What does that mean?**

- A. The returns are independent
- B. The direction is unpredictable, but volatility clusters
- C. The data are wrong

> [!success]- Answer
> **B. The direction is unpredictable, but volatility clusters** Uncorrelated is not the same as independent.

---

Up: [[Academy Index]] · Previous: [[AC Q2.10 Designing an honest test|Designing an honest test]] · Next: [[AC Q3.2 Testing for dependence|Testing for dependence]]
