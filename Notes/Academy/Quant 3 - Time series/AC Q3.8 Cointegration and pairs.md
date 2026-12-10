---
tags: [academy, lesson]
lesson: q-cointegration
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q3-08-cointegration.lesson
---

# Q3.8 Cointegration and pairs

> **In plain words:** Correlation against cointegration, the Engle–Granger two-step test, the hedge ratio and the spread, trading a spread's z-score without look-ahead, and why pairs break.

Up: [[Academy Index]] · Previous: [[AC Q3.7 Structural breaks and regimes|Structural breaks and regimes]] · Next: [[AC Q3.9 State-space models and the Kalman filter|State-space models and the Kalman filter]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.8 · about the Research and Portfolio tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]] and [[AC Q2.6 When regressions lie|When regressions lie]]

> [!abstract]- Words used here
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Perpetual**: A futures contract that never ends.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **t-statistic**: How large a result is compared with what luck produces.
> - **z-score**: How unusual a value is compared with its own recent past.

## What you will learn

1. Correlated is not the same as tied together
2. The Engle–Granger two-step test
3. Trading the spread
4. Why pairs break
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Correlated is not the same as tied together

Two coins can have highly correlated daily returns and still drift apart for years: correlation is about **returns**, short-term co-movement. **Cointegration** is about **levels**: two non-stationary prices that are tied together, so that some combination of them is stationary.

$$ y_t - \beta x_t = s_t \quad\text{is stationary, although } x_t \text{ and } y_t \text{ are not} $$

The combination $s_t$ is the **spread**, and $\beta$ the **hedge ratio**. Examples: a perpetual future and its spot price (tied by funding arbitrage), the same coin on two exchanges, a liquid staking token and the coin it represents. Two unrelated tokens that "usually move together" are rarely cointegrated.

## Step 2: The Engle–Granger two-step test

1. Regress $y_t$ on $x_t$ (log prices, in levels) to estimate the hedge ratio $\hat{\beta}$.
2. Test the residual spread $\hat{s}_t = y_t - \hat{\alpha} - \hat{\beta}x_t$ for a unit root: regress $\Delta\hat{s}_t$ on $\hat{s}_{t-1}$ and look at the t-statistic.

The regression in step 1 is exactly the spurious regression of lesson [[AC Q2.6 When regressions lie|When regressions lie]] when there is **no** cointegration, so step 2 needs special critical values: about **−3.34** at 5 % for two series, stricter than the Dickey–Fuller −2.86 because $\hat{\beta}$ was fitted to make the spread look stationary.

> [!example] Exercise: The Engle–Granger test
> Write `engle_granger(y, x)` returning `(beta, t)`: the hedge ratio from regressing `y` on a constant and `x`, and the t-statistic of $\gamma$ in the regression $\Delta s_t = \gamma\,s_{t-1} + e_t$ (no constant; ordinary standard error with `n - 1` degrees of freedom).
>
> Start from:
> ```python
> import numpy as np
>
> def engle_granger(y, x):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def engle_granger(y, x):
>     y, x = np.asarray(y, dtype=float), np.asarray(x, dtype=float)
>     X = np.column_stack([np.ones(len(x)), x])
>     a, b = np.linalg.lstsq(X, y, rcond=None)[0]
>     s = y - a - b * x
>     ds, lag = np.diff(s), s[:-1]
>     g = (lag @ ds) / (lag @ lag)
>     resid = ds - g * lag
>     se = np.sqrt(resid @ resid / (len(ds) - 1) / (lag @ lag))
>     return float(b), float(g / se)
> ```

## Step 3: Trading the spread

If the spread is stationary, it mean-reverts with some half-life (lesson [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]]). A classic rule trades its **z-score**:

$$ z_t = \frac{s_t - \operatorname{mean}(s)}{\operatorname{sd}(s)} $$

Sell the spread (short $y$, long $\beta x$) when $z_t > 2$, buy it when $z_t < -2$, close near 0.

Two look-ahead traps are common here:

- Computing the mean and standard deviation of the spread over the **whole** sample, including the future. Use rolling or expanding statistics that end at $t - 1$.
- Estimating $\beta$ on the whole sample. In a walk-forward test, $\beta$ must also come only from the past.

> [!example] Exercise: A causal z-score
> Write `rolling_z(s, window)`: for each $t \ge$ `window`, the z-score of `s[t]` using the mean and standard deviation (`ddof=1`) of the **previous** `window` values `s[t - window:t]`. Return an array of the same length as `s`, with `np.nan` for the first `window` elements.
>
> Start from:
> ```python
> import numpy as np
>
> def rolling_z(s, window):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def rolling_z(s, window):
>     s = np.asarray(s, dtype=float)
>     z = np.full(len(s), np.nan)
>     for t in range(window, len(s)):
>         past = s[t - window:t]
>         z[t] = (s[t] - past.mean()) / past.std(ddof=1)
>     return z
> ```

## Step 4: Why pairs break

Cointegration is a statistical relationship between two prices, and it lasts only as long as the economic link behind it. A pair of "similar" tokens decouples the day one of them gets a major upgrade, loses its main exchange listing or suffers a hack. When it breaks, the spread trade is short the winner and long the loser, and adds to the position as the gap widens. Size pairs trades for that possibility, set a maximum holding time a few half-lives long, and monitor the relationship (lesson [[AC Q3.7 Structural breaks and regimes|Structural breaks and regimes]]).

## Step 5: Putting it together

**Worked example.** The spread $s = y - \beta x$ of a pair follows an AR(1) with $\phi = 0.95$ a day and shock standard deviation 1.

- Stationary standard deviation $1/\sqrt{1 - 0.9025} = 3.20$. An entry at 2 standard deviations is a spread of 6.4.
- Half-life $\ln 0.5/\ln 0.95 = 13.5$ days: half the gap closes in about two weeks, on average.
- To estimate $\phi$ from data, regress $\Delta s_t$ on $s_{t-1}$: the slope is $b = \phi - 1$.

If the slope is near zero, the half-life is enormous and the pair is not mean-reverting on any useful horizon, whatever the correlation of the returns.

> [!example] Exercise: The half-life of a spread
> Write `fit_halflife(s)`: regress $\Delta s_t$ on $(1, s_{t-1})$ by least squares, set $\phi = 1 + b$, and return $\ln 0.5/\ln\phi$. Return `float("inf")` when $\phi \ge 1$.
>
> Start from:
> ```python
> import numpy as np
>
> def fit_halflife(s):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def fit_halflife(s):
>     s = np.asarray(s, dtype=float)
>     A = np.column_stack([np.ones(len(s) - 1), s[:-1]])
>     (a, b), *_ = np.linalg.lstsq(A, np.diff(s), rcond=None)
>     phi = 1 + b
>     return float("inf") if phi >= 1 else float(np.log(0.5) / np.log(phi))
> ```

## Step 6: Work it by hand

1. What is the half-life of a spread with $\phi = 0.95$?
2. What is its stationary standard deviation with shock standard deviation 1?
3. Regressing $\Delta s_t$ on $s_{t-1}$ gives a slope of −0.1. What are $\phi$ and the half-life?
4. Two coins' daily returns have correlation 0.9, but the spread is not cointegrated. What can happen to a pairs trade?

> [!info] Solutions
> 1. 13.5 days.
> 2. $1/\sqrt{1 - 0.95^2} = 3.20$.
> 3. $\phi = 0.9$; half-life 6.6 days.
> 4. The spread can drift without limit: the trade's losses have no anchor, however tightly the daily moves agree.

## Check yourself

**1. Two coins have daily return correlation 0.9. Are they cointegrated?**

- A. Yes, high correlation implies cointegration
- B. Not necessarily; correlation is about returns, cointegration about levels
- C. No, correlated coins are never cointegrated

> [!success]- Answer
> **B. Not necessarily; correlation is about returns, cointegration about levels** They can drift apart for years while moving together day to day.

**2. Why does the Engle–Granger test need stricter critical values than an ordinary Dickey–Fuller test?**

- A. The hedge ratio was fitted to make the spread look as stationary as possible
- B. Because there are two series
- C. Because the spread is in logs

> [!success]- Answer
> **A. The hedge ratio was fitted to make the spread look as stationary as possible** Fitting β biases the test towards finding stationarity.

**3. A spread z-score uses the mean and standard deviation of the whole sample. What is wrong?**

- A. Nothing
- B. It uses future data: look-ahead
- C. It makes the z-score too small

> [!success]- Answer
> **B. It uses future data: look-ahead** Use statistics from the past only.

**4. What is the hedge ratio?**

- A. The correlation between the two prices
- B. The amount of x held against one unit of y so that the spread is stationary
- C. The half-life of the spread

> [!success]- Answer
> **B. The amount of x held against one unit of y so that the spread is stationary** s = y − βx.

**5. Which pair is most likely to be genuinely cointegrated?**

- A. Two unrelated tokens in the same sector
- B. A perpetual future and the spot price of the same coin
- C. Bitcoin and a stock index

> [!success]- Answer
> **B. A perpetual future and the spot price of the same coin** An arbitrage link ties their levels together.

---

Up: [[Academy Index]] · Previous: [[AC Q3.7 Structural breaks and regimes|Structural breaks and regimes]] · Next: [[AC Q3.9 State-space models and the Kalman filter|State-space models and the Kalman filter]]
