---
tags: [academy, lesson]
lesson: q-arma
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q3-03-arma.lesson
---

# Q3.3 AR, MA and ARMA models

> **In plain words:** Autoregressive and moving-average models, the stationarity condition, mean reversion and its half-life, fitting an AR(1) by regression, and forecasts that decay towards the mean.

Up: [[Academy Index]] · Previous: [[AC Q3.2 Testing for dependence|Testing for dependence]] · Next: [[AC Q3.4 Forecasting honestly|Forecasting honestly]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.3 · about the Research window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q3.2 Testing for dependence|Testing for dependence]] and [[AC Q2.5 Linear regression|Linear regression]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Tick**: The smallest step a price can move.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The autoregressive model
2. Mean reversion and the half-life
3. Fitting an AR(1)
4. Moving-average models
5. Forecasting with an AR(1)
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: The autoregressive model

An **autoregressive** model of order 1, AR(1), says today's value is a fraction of yesterday's plus noise:

$$ x_t = c + \phi\,x_{t-1} + \varepsilon_t $$

- $|\phi| < 1$: stationary. Shocks fade, and the series reverts to its mean $\mu = c/(1 - \phi)$.
- $\phi = 1$: a random walk (with drift $c$). Shocks never fade.
- $|\phi| > 1$: explosive.

Its variance and autocorrelations follow from the model:

$$ \operatorname{Var}(x_t) = \frac{\sigma_\varepsilon^2}{1 - \phi^2} \qquad \rho_k = \phi^k $$

An AR(p) adds more lags: $x_t = c + \phi_1 x_{t-1} + \dots + \phi_p x_{t-p} + \varepsilon_t$.

## Step 2: Mean reversion and the half-life

Many quantities in markets mean-revert: funding rates, the basis between futures and spot, the spread between two related coins (lesson [[AC Q3.8 Cointegration and pairs|Cointegration and pairs]]), volatility itself. The AR(1) coefficient tells you how fast.

After $k$ steps, the expected distance from the mean has shrunk to $\phi^k$ of its starting value. The **half-life** is the time for half of a deviation to disappear:

$$ \phi^{h} = \tfrac{1}{2} \quad\Longrightarrow\quad h = \frac{\ln 0.5}{\ln \phi} $$

With $\phi = 0.9$ per day, the half-life is about 6.6 days. A mean-reversion trade on such a series should expect to hold for days, not minutes, and a stop placed tighter than the typical excursion will be hit by noise.

> [!question] Practice: Half-life of mean reversion
> In the app this gives a new task with new numbers each time.

## Step 3: Fitting an AR(1)

An AR(1) is a regression of $x_t$ on $x_{t-1}$, so ordinary least squares (lesson [[AC Q2.5 Linear regression|Linear regression]]) estimates it. One caution: when $\phi$ is close to 1, the estimate is **biased downwards** in small samples (by roughly $(1 + 3\phi)/n$), which makes series look more mean-reverting than they are. Half-lives estimated from short histories are optimistic.

> [!example] Exercise: Simulating and fitting an AR(1)
> Write `simulate_ar1(rng, phi, n, mu=0.0, sigma=1.0)`: start at `mu` and generate `n` values of $x_t = \mu + \phi(x_{t-1} - \mu) + \sigma\varepsilon_t$. Then write `fit_ar1(x)`: regress $x_t$ on a constant and $x_{t-1}$, and return `(phi, mu, half_life)`, with $\mu = c/(1-\phi)$.
>
> Start from:
> ```python
> import numpy as np
>
> def simulate_ar1(rng, phi, n, mu=0.0, sigma=1.0):
>     raise NotImplementedError("Replace this line with your code")
>
> def fit_ar1(x):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def simulate_ar1(rng, phi, n, mu=0.0, sigma=1.0):
>     e = rng.standard_normal(n) * sigma
>     x = np.empty(n)
>     prev = mu
>     for t in range(n):
>         prev = mu + phi * (prev - mu) + e[t]
>         x[t] = prev
>     return x
>
> def fit_ar1(x):
>     x = np.asarray(x, dtype=float)
>     X = np.column_stack([np.ones(len(x) - 1), x[:-1]])
>     c, phi = np.linalg.lstsq(X, x[1:], rcond=None)[0]
>     return float(phi), float(c / (1 - phi)), float(np.log(0.5) / np.log(phi))
> ```

## Step 4: Moving-average models

A **moving-average** model of order 1, MA(1), says today's value depends on today's and yesterday's shocks:

$$ x_t = \mu + \varepsilon_t + \theta\,\varepsilon_{t-1} $$

Its memory is exactly one step: $\rho_1 = \theta/(1+\theta^2)$, and $\rho_k = 0$ for $k \ge 2$. In markets, MA terms appear through **bid-ask bounce**: trades alternate between the bid and the ask, so tick-to-tick price changes show negative lag-1 autocorrelation even when the true price is a random walk (Roll, 1984). The negative autocovariance even measures the spread: $s = 2\sqrt{-\gamma_1}$.

**ARMA(p, q)** combines both. In practice, models beyond ARMA(1,1) rarely help with financial returns; the forecastable part is small.

## Step 5: Forecasting with an AR(1)

The best forecast $k$ steps ahead decays geometrically to the mean:

$$ E[x_{t+k} \mid x_t] = \mu + \phi^{k}(x_t - \mu) $$

and its uncertainty grows towards the unconditional variance. Far enough ahead, the best forecast of any stationary series is its long-run mean: the model only helps for horizons comparable to its half-life.

> [!example] Exercise: Forecasting a mean-reverting series
> Write `ar1_forecast(x_now, mu, phi, k)`: the expected value $k$ steps ahead. Then write `ar1_forecast_sd(sigma, phi, k)`: the standard deviation of the $k$-step forecast error, $\sigma\sqrt{(1 - \phi^{2k})/(1 - \phi^2)}$.
>
> Start from:
> ```python
> import math
>
> def ar1_forecast(x_now, mu, phi, k):
>     raise NotImplementedError("Replace this line with your code")
>
> def ar1_forecast_sd(sigma, phi, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def ar1_forecast(x_now, mu, phi, k):
>     return mu + phi ** k * (x_now - mu)
>
> def ar1_forecast_sd(sigma, phi, k):
>     return sigma * math.sqrt((1 - phi ** (2 * k)) / (1 - phi ** 2))
> ```

## Step 6: Putting it together

**Worked example.** A spread follows an AR(1) around zero with $\phi = 0.9$ a day and shock standard deviation $\sigma = 1$.

- Half-life: $\ln 0.5/\ln 0.9 = 6.6$ days.
- Stationary standard deviation: $\sigma/\sqrt{1 - \phi^2} = 1/\sqrt{0.19} = 2.29$.
- The spread is at 2. Forecast in 5 days: $2 \times 0.9^5 = 1.18$. The forecast error over those 5 days has standard deviation $\sqrt{(1 - 0.9^{10})/(1 - 0.81)} = 1.85$, far larger than the expected move of 0.82.

Mean reversion is a tendency, not a promise: over a week, noise dominates the drift back.

> [!example] Exercise: The size and speed of an AR(1)
> Write `stationary_sd(phi, sigma)`: $\sigma/\sqrt{1-\phi^2}$. Write `half_life(phi)`: $\ln 0.5/\ln\phi$. The check compares the first with a long simulation.
>
> Start from:
> ```python
> import numpy as np
>
> def stationary_sd(phi, sigma):
>     raise NotImplementedError("Replace this line with your code")
>
> def half_life(phi):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def stationary_sd(phi, sigma):
>     return sigma / np.sqrt(1 - phi ** 2)
>
> def half_life(phi):
>     return np.log(0.5) / np.log(phi)
> ```

## Step 7: Work it by hand

1. What is the half-life for $\phi = 0.9$?
2. With $\phi = 0.9$, the spread is 2 above its mean. What is the forecast 5 days ahead?
3. $\phi = 0.8$, $\sigma = 1$: what is the stationary standard deviation?
4. An MA(1) $x_t = \varepsilon_t + 0.5\,\varepsilon_{t-1}$: what are its autocorrelations at lags 1 and 2?

> [!info] Solutions
> 1. $\ln 0.5/\ln 0.9 = 6.6$ days.
> 2. $2 \times 0.9^5 = 1.18$.
> 3. $1/\sqrt{0.36} = 1.67$.
> 4. Lag 1: $0.5/(1 + 0.25) = 0.4$. Lag 2: 0; an MA(1) forgets after one step.

## Check yourself

**1. An AR(1) has φ = 0.8 per day. What is the half-life of a deviation?**

- A. 0.8 days
- B. About 3.1 days
- C. 8 days

> [!success]- Answer
> **B. About 3.1 days** ln 0.5 / ln 0.8 ≈ 3.1.

**2. What happens to an AR(1) when φ = 1?**

- A. It becomes a random walk; shocks never fade
- B. It becomes white noise
- C. It is mean-reverting with half-life 1

> [!success]- Answer
> **A. It becomes a random walk; shocks never fade** φ = 1 is the unit root.

**3. You estimate φ from 60 daily points of a slowly mean-reverting series. Which way is the estimate likely to be wrong?**

- A. Too high
- B. Too low, making the series look more mean-reverting than it is
- C. It is unbiased

> [!success]- Answer
> **B. Too low, making the series look more mean-reverting than it is** The small-sample bias of φ is downwards near a unit root.

**4. Tick-by-tick price changes show negative lag-1 autocorrelation. What is the usual cause?**

- A. Strong mean reversion of the true price
- B. Bid-ask bounce
- C. Momentum

> [!success]- Answer
> **B. Bid-ask bounce** Trades alternate between bid and ask.

**5. What is the best forecast of a stationary AR(1) far into the future?**

- A. The last observed value
- B. Its long-run mean
- C. Zero

> [!success]- Answer
> **B. Its long-run mean** φ^k(x − μ) vanishes as k grows.

---

Up: [[Academy Index]] · Previous: [[AC Q3.2 Testing for dependence|Testing for dependence]] · Next: [[AC Q3.4 Forecasting honestly|Forecasting honestly]]
