---
tags: [academy, lesson]
lesson: q-ewma
path: quant track
minutes: 20
source: frontend/src/academy/lessons/q3-05-ewma.lesson
---

# Q3.5 Volatility clustering and EWMA

> **In plain words:** Why calm and wild periods cluster, measuring volatility with rolling windows and with exponential weights, the RiskMetrics model, and scaling positions to a volatility target.

Up: [[Academy Index]] · Previous: [[AC Q3.4 Forecasting honestly|Forecasting honestly]] · Next: [[AC Q3.6 GARCH volatility models|GARCH volatility models]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 20 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.5 · about the Chart and Backtest tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Calm and storm come in runs
2. Rolling-window volatility
3. Exponential weighting
4. Volatility targeting
5. Check yourself (5 questions)

## Step 1: Calm and storm come in runs

Look at any chart of daily returns: big moves cluster together, and quiet weeks follow quiet weeks. Returns themselves are nearly uncorrelated, but their **size** is strongly autocorrelated (lesson [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]). This is **volatility clustering**, one of the most reliable facts in finance.

It has two practical consequences:

- Risk is forecastable even when direction is not. Tomorrow is likely to be about as volatile as the recent past.
- A single volatility number for the whole history is misleading. A position sized for an average day is too large in a storm and too small in a calm.

## Step 2: Rolling-window volatility

The simplest estimate uses the last $w$ returns with equal weights:

$$ \hat{\sigma}_t^2 = \frac{1}{w}\sum_{i=1}^{w} r_{t-i}^2 $$

(For daily returns the mean is so small that it is usually left out.) Equal weights cause **ghosting**: a crash day keeps the estimate high for exactly $w$ days, then drops out all at once, and the estimate falls sharply on a day when nothing happened.

## Step 3: Exponential weighting

The **exponentially weighted moving average** (EWMA) gives each older return a weight that shrinks by a factor $\lambda$ per day:

$$ \hat{\sigma}_t^2 = \lambda\,\hat{\sigma}_{t-1}^2 + (1 - \lambda)\,r_{t-1}^2 $$

One line, updated recursively, no window to drop data from. $\lambda$ controls the memory: the weights have a centre of mass about $1/(1-\lambda)$ days back. J.P. Morgan's **RiskMetrics** (1994) used $\lambda = 0.94$ for daily data, a memory of roughly 17 days.

Note the timing: the estimate for day $t$ uses returns up to $t - 1$. Using $r_t$ to size a position taken at the start of day $t$ is look-ahead.

> [!question] Practice: Update an EWMA variance
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: EWMA volatility
> Write `ewma_vol(r, lam, start_var)`: return an array whose element $t$ is the EWMA volatility (square root of the variance) **known before** return $t$: element 0 is `sqrt(start_var)`, and each later element updates with the previous return.
>
> Start from:
> ```python
> import numpy as np
>
> def ewma_vol(r, lam, start_var):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def ewma_vol(r, lam, start_var):
>     r = np.asarray(r, dtype=float)
>     v = np.empty(len(r))
>     v[0] = start_var
>     for t in range(1, len(r)):
>         v[t] = lam * v[t - 1] + (1 - lam) * r[t - 1] ** 2
>     return np.sqrt(v)
> ```

## Step 4: Volatility targeting

If volatility is forecastable, positions can be scaled to keep risk steady. A **volatility target** sizes each position as

$$ w_t = \frac{\sigma_{\text{target}}}{\hat{\sigma}_t} $$

When the forecast doubles, the position halves. For many assets this smooths returns and, because large losses often come in high-volatility periods, improves risk-adjusted returns (Moreira and Muir, 2017). It is not free: it trades more, it can buy back in just before a second shock, and with leverage limits it cannot fully scale up in calm periods.

> [!example] Exercise: Volatility targeting
> Write `vol_target_returns(r, lam, target, start_var, max_lev=3.0)`: compute the EWMA volatility known before each return (as above), the weight `min(target / vol, max_lev)`, and return the strategy returns `w * r`. The check compares the stability of risk with and without targeting.
>
> Start from:
> ```python
> import numpy as np
>
> def vol_target_returns(r, lam, target, start_var, max_lev=3.0):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def vol_target_returns(r, lam, target, start_var, max_lev=3.0):
>     r = np.asarray(r, dtype=float)
>     v = np.empty(len(r))
>     v[0] = start_var
>     for t in range(1, len(r)):
>         v[t] = lam * v[t - 1] + (1 - lam) * r[t - 1] ** 2
>     w = np.minimum(target / np.sqrt(v), max_lev)
>     return w * r
> ```

## Check yourself

**1. Daily returns are uncorrelated, but volatility clusters. What can you forecast?**

- A. The direction of tomorrow's move
- B. The likely size of tomorrow's move
- C. Neither

> [!success]- Answer
> **B. The likely size of tomorrow's move** Size is persistent even when sign is not.

**2. What is "ghosting" in a 30-day rolling volatility?**

- A. A big day lifts the estimate for exactly 30 days, then it drops on a day when nothing happened
- B. The estimate reacts too slowly to new shocks
- C. The estimate can become negative

> [!success]- Answer
> **A. A big day lifts the estimate for exactly 30 days, then it drops on a day when nothing happened** Equal weights make old shocks fall out abruptly.

**3. With λ = 0.94, a variance of 4 and today's squared return 16 (in %²), what is the new EWMA variance?**

- A. 16
- B. 4.72
- C. 4

> [!success]- Answer
> **B. 4.72** 0.94 × 4 + 0.06 × 16 = 4.72.

**4. Why must the volatility used to size a position on day t exclude day t's return?**

- A. It is more accurate
- B. Using it would be look-ahead: the return is not known when the position is opened
- C. It makes the estimate smaller

> [!success]- Answer
> **B. Using it would be look-ahead: the return is not known when the position is opened** Same rule as signals: only information available at the decision.

**5. The volatility forecast doubles. What does a volatility target do to the position?**

- A. Doubles it
- B. Halves it
- C. Leaves it unchanged

> [!success]- Answer
> **B. Halves it** w = target / forecast.

---

Up: [[Academy Index]] · Previous: [[AC Q3.4 Forecasting honestly|Forecasting honestly]] · Next: [[AC Q3.6 GARCH volatility models|GARCH volatility models]]
