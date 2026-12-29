---
tags: [academy, lesson]
lesson: q-dependence
path: quant track
minutes: 45
source: frontend/src/academy/lessons/q3-02-dependence.lesson
---

# Q3.2 Testing for dependence

> **In plain words:** Testing many autocorrelations at once with the Ljung–Box test, the partial autocorrelation function, and why significant autocorrelation in returns is rare and usually too small to trade after costs.

Up: [[Academy Index]] · Previous: [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]] · Next: [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.2 · about the Research window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]] and [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]]

> [!abstract]- Words used here
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. One lag at a time is not enough
2. The Ljung–Box test
3. Partial autocorrelation
4. What dependence in returns is worth
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: One lag at a time is not enough

The ACF of lesson [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]] gives one test per lag. Look at 20 lags at 5 % and one is expected to cross the line by chance, the multiple-testing problem of lesson [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]] again. A **portmanteau test** checks all lags together.

## Step 2: The Ljung–Box test

The **Ljung–Box** statistic sums the squared autocorrelations of the first $m$ lags, weighted for small samples:

$$ Q = n(n+2)\sum_{k=1}^{m}\frac{\hat{\rho}_k^2}{n - k} $$

If the series is white noise, $Q$ is approximately chi-squared with $m$ degrees of freedom: mean $m$, and the 5 % critical value for $m = 10$ is 18.3. A large $Q$ rejects "no autocorrelation up to lag $m$".

The chi-squared distribution function is not in Python's standard library, but the **Wilson–Hilferty** approximation turns it into a normal one with good accuracy:

$$ P(\chi^2_m \le Q) \approx \Phi\!\left(\frac{(Q/m)^{1/3} - \left(1 - \frac{2}{9m}\right)}{\sqrt{2/(9m)}}\right) $$

> [!example] Exercise: The Ljung–Box test
> Write `ljung_box(x, m)` returning `(Q, p)`: the statistic above and its p-value $1 - P(\chi^2_m \le Q)$ from the Wilson–Hilferty approximation. Compute the autocorrelations as in lesson Q3.1.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def ljung_box(x, m):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def ljung_box(x, m):
>     d = np.asarray(x, dtype=float) - np.mean(x)
>     n = len(d)
>     den = d @ d
>     rho = np.array([d[k:] @ d[:-k] / den for k in range(1, m + 1)])
>     q = n * (n + 2) * np.sum(rho ** 2 / (n - np.arange(1, m + 1)))
>     z = ((q / m) ** (1 / 3) - (1 - 2 / (9 * m))) / np.sqrt(2 / (9 * m))
>     return float(q), 1 - NormalDist().cdf(z)
> ```

## Step 3: Partial autocorrelation

In an AR(1) process (lesson [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]]), $x_t$ depends directly only on $x_{t-1}$, yet the ACF at lag 2 is not zero: $x_{t-2}$ affects $x_t$ through $x_{t-1}$.

The **partial autocorrelation** at lag $k$ removes those indirect paths. It is the coefficient on $x_{t-k}$ in a regression of $x_t$ on $x_{t-1}, \dots, x_{t-k}$:

$$ x_t = c + \phi_{k1}x_{t-1} + \dots + \phi_{kk}x_{t-k} + e_t \qquad \operatorname{PACF}(k) = \phi_{kk} $$

The two functions together suggest a model: an AR(p) has a PACF that cuts off after lag $p$ and an ACF that decays; an MA(q) is the other way round.

> [!example] Exercise: Partial autocorrelation by regression
> Write `pacf(x, lags)`: for each $k = 1, \dots, \text{lags}$, regress $x_t$ on a constant and $x_{t-1}, \dots, x_{t-k}$ with `np.linalg.lstsq`, and keep the last coefficient. Return the array of the `lags` values.
>
> Start from:
> ```python
> import numpy as np
>
> def pacf(x, lags):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def pacf(x, lags):
>     x = np.asarray(x, dtype=float)
>     n = len(x)
>     out = []
>     for k in range(1, lags + 1):
>         X = np.column_stack([np.ones(n - k)] + [x[k - j:n - j] for j in range(1, k + 1)])
>         beta = np.linalg.lstsq(X, x[k:], rcond=None)[0]
>         out.append(beta[-1])
>     return np.array(out)
> ```

## Step 4: What dependence in returns is worth

Suppose daily returns have a lag-1 autocorrelation of 0.05, statistically significant with ten years of data. A strategy that bets on the sign of yesterday's return captures roughly $\rho \times \sigma$ per day in the best case, about 0.05 × 3 % = 0.15 % for a volatile coin, while trading almost every day. After fees, spread and slippage (lesson [[AC 4.2 Trading costs|Trading costs]]), little or nothing may remain.

Significant autocorrelation is a starting point for research, not a strategy. Most of the usable dependence in markets is in **volatility**, not in direction.

## Step 5: Putting it together

**Worked example.** 500 daily returns have $r_1 = 0.10$, $r_2 = 0.05$. The Ljung–Box statistic for two lags is

$$ Q = n(n+2)\left(\frac{r_1^2}{n-1} + \frac{r_2^2}{n-2}\right) = 500 \times 502 \times \left(\frac{0.01}{499} + \frac{0.0025}{498}\right) = 6.29 $$

The 5 % critical value of a chi-squared with 2 degrees of freedom is 5.99, so the dependence is just significant. But what is it worth? An AR(1) with coefficient 0.1 predicts only $0.1^2 = 1\%$ of the next day's variance. Statistically real, economically small, and usually smaller than trading costs.

> [!example] Exercise: How much does autocorrelation predict?
> Write `ar1_sim(rng, phi, n)`: simulate $x_t = \phi x_{t-1} + \varepsilon_t$ with standard normal shocks, starting at 0. Then write `pred_r2(x)`: the $R^2$ of regressing $x_t$ on $x_{t-1}$, which for one regressor is the squared correlation.
>
> Start from:
> ```python
> import numpy as np
>
> def ar1_sim(rng, phi, n):
>     raise NotImplementedError("Replace this line with your code")
>
> def pred_r2(x):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def ar1_sim(rng, phi, n):
>     e = rng.standard_normal(n)
>     x = np.zeros(n)
>     for t in range(1, n):
>         x[t] = phi * x[t - 1] + e[t]
>     return x
>
> def pred_r2(x):
>     return float(np.corrcoef(x[1:], x[:-1])[0, 1] ** 2)
> ```

## Step 6: Work it by hand

1. Check the worked example: is $Q = 6.29$ significant at 5 % with two lags?
2. Returns have a lag-1 autocorrelation of 0.05. What share of the next day's variance can an AR(1) predict?
3. What does the partial autocorrelation function of an AR(1) look like beyond lag 1?
4. An AR(1) has $\phi = 0.6$. What is its autocorrelation at lag 3?

> [!info] Solutions
> 1. Yes, just: $6.29 > 5.99$.
> 2. $0.05^2 = 0.25\%$.
> 3. Zero (up to noise): once the previous value is known, earlier ones add nothing.
> 4. $0.6^3 = 0.216$.

## Check yourself

**1. Why test 20 autocorrelations jointly instead of one at a time?**

- A. With 20 separate 5 % tests, about one crosses the line by chance
- B. Joint tests are always more powerful
- C. Single lags cannot be tested

> [!success]- Answer
> **A. With 20 separate 5 % tests, about one crosses the line by chance** A portmanteau test controls the overall false-positive rate.

**2. Under white noise, what is the expected value of the Ljung–Box Q with m = 10?**

- A. 0
- B. About 10
- C. 18.3

> [!success]- Answer
> **B. About 10** A chi-squared variable has mean equal to its degrees of freedom; 18.3 is the 5 % critical value.

**3. A series' PACF is large at lags 1 and 2 and near zero afterwards. Which model fits?**

- A. MA(2)
- B. AR(2)
- C. White noise

> [!success]- Answer
> **B. AR(2)** An AR(p) has a PACF that cuts off after lag p.

**4. Why is the ACF of an AR(1) not zero at lag 2?**

- A. Estimation error
- B. x(t−2) affects x(t) indirectly through x(t−1)
- C. Because the PACF is zero

> [!success]- Answer
> **B. x(t−2) affects x(t) indirectly through x(t−1)** The PACF removes these indirect paths; the ACF does not.

**5. A lag-1 autocorrelation of 0.05 is significant over ten years. What is the main obstacle to trading it?**

- A. It is not real
- B. The gain per trade is small compared with trading costs
- C. Autocorrelations cannot be traded

> [!success]- Answer
> **B. The gain per trade is small compared with trading costs** Statistical significance is not economic significance.

---

Up: [[Academy Index]] · Previous: [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]] · Next: [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]]
