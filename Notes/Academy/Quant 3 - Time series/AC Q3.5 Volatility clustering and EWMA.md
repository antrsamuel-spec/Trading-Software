---
tags: [academy, lesson]
lesson: q-ewma
path: quant track
minutes: 45
source: frontend/src/academy/lessons/q3-05-ewma.lesson
---

# Q3.5 Volatility clustering and EWMA

> **In plain words:** Why calm and wild periods cluster, measuring volatility with rolling windows and with exponential weights, the RiskMetrics model, and scaling positions to a volatility target.

Up: [[Academy Index]] · Previous: [[AC Q3.4 Forecasting honestly|Forecasting honestly]] · Next: [[AC Q3.6 GARCH volatility models|GARCH volatility models]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.5 · about the Chart window and Backtest window tabs |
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
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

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

## Step 5: Putting it together

**Worked example.** RiskMetrics-style EWMA with $\lambda = 0.94$. Yesterday's volatility estimate was 2 % (variance 0.0004). Today the coin moved 5 % (squared: 0.0025).

$$ \sigma^2_\text{new} = 0.94 \times 0.0004 + 0.06 \times 0.0025 = 0.000526 \quad\Rightarrow\quad \sigma_\text{new} = 2.29\% $$

One shock of 2.5 standard deviations raises the estimate by about 15 %. The weights halve every $\ln 0.5/\ln 0.94 = 11.2$ days. A volatility target of 2 % a day would now cut the position to $2/2.29 = 87\%$.

> [!example] Exercise: Choosing lambda by half-life
> Write `lam_from_halflife(h)`: the $\lambda$ whose weights halve after `h` days, $0.5^{1/h}$. Write `halflife(lam)`: the inverse. Write `ewma_weights(lam, n)`: the weights $(1-\lambda)\lambda^k$ for $k = 0, \dots, n-1$, today first.
>
> Start from:
> ```python
> import numpy as np
>
> def lam_from_halflife(h):
>     raise NotImplementedError("Replace this line with your code")
>
> def halflife(lam):
>     raise NotImplementedError("Replace this line with your code")
>
> def ewma_weights(lam, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def lam_from_halflife(h):
>     return 0.5 ** (1 / h)
>
> def halflife(lam):
>     return np.log(0.5) / np.log(lam)
>
> def ewma_weights(lam, n):
>     return (1 - lam) * lam ** np.arange(n)
> ```

## Step 6: Work it by hand

1. Check the worked example: $\lambda = 0.94$, yesterday's volatility 2 %, today's move 5 %.
2. What is the half-life of $\lambda = 0.97$?
3. A volatility target of 20 % a year; the forecast is 80 %. What position size, relative to normal?
4. Why does volatility targeting not protect against a sudden crash?

> [!info] Solutions
> 1. $0.000376 + 0.00015 = 0.000526$; volatility 2.29 %.
> 2. $\ln 0.5/\ln 0.97 = 22.8$ days.
> 3. $20/80 = 0.25$.
> 4. The estimate reacts only after large moves. A crash from calm conditions meets a full-size position.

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
