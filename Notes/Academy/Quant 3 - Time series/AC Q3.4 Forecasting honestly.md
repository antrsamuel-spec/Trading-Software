---
tags: [academy, lesson]
lesson: q-forecasting
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q3-04-forecasting.lesson
---

# Q3.4 Forecasting honestly

> **In plain words:** In-sample fit against out-of-sample forecasts, rolling and expanding windows without look-ahead, the out-of-sample R² against a simple benchmark, and comparing two forecasts with the Diebold–Mariano test.

Up: [[Academy Index]] · Previous: [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]] · Next: [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.4 · about the Backtest window and Research window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]] and [[AC Q2.10 Designing an honest test|Designing an honest test]]

> [!abstract]- Words used here
> - **In-sample**: The older data used to choose or build something.

## What you will learn

1. In-sample fit proves little
2. Rolling and expanding windows
3. Scoring against a benchmark
4. Comparing two forecasts
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: In-sample fit proves little

A model fitted to the whole history and evaluated on the same history will always look better than it is: the fit has seen the answers. The only convincing evidence is an **out-of-sample** forecast, where each prediction uses only data available at the time.

In a time series, "available at the time" is strict: no future values in the fit, the normalisation, the parameter choice or the data cleaning. This is the same no-look-ahead rule the app's backtester enforces (signal on the close, trade at the next open).

## Step 2: Rolling and expanding windows

A **walk-forward** evaluation repeats two steps through time:

1. Fit the model on the data up to time $t$.
2. Forecast $t + 1$, record the forecast, move on.

- An **expanding** window uses all data up to $t$: more data, but old regimes never leave.
- A **rolling** window uses the last $w$ observations: adapts to change, but each fit is noisier.

The window choice is itself a parameter. Choosing it by looking at the out-of-sample results turns them back into in-sample results (lesson [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]).

> [!example] Exercise: A walk-forward AR(1) forecast
> Write `walk_forward(x, window)`: for every $t$ from `window` to `len(x) - 1`, fit an AR(1) by least squares (constant and slope) on `x[t - window:t]` only, and forecast `x[t]` as $c + \phi\,x_{t-1}$. Return the array of forecasts (length `len(x) - window`). The check plants a trap: changing any value at or after $t$ must not change the forecast for $t$.
>
> Start from:
> ```python
> import numpy as np
>
> def walk_forward(x, window):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def walk_forward(x, window):
>     x = np.asarray(x, dtype=float)
>     out = []
>     for t in range(window, len(x)):
>         past = x[t - window:t]
>         X = np.column_stack([np.ones(window - 1), past[:-1]])
>         c, phi = np.linalg.lstsq(X, past[1:], rcond=None)[0]
>         out.append(c + phi * x[t - 1])
>     return np.array(out)
> ```

## Step 3: Scoring against a benchmark

A forecast is only useful if it beats a simple alternative. For returns, the usual benchmark is the **historical mean** (or zero). The **out-of-sample R²** of Campbell and Thompson compares mean squared errors:

$$ R^2_{\text{OOS}} = 1 - \frac{\sum_t (y_t - \hat{y}_t)^2}{\sum_t (y_t - \bar{y}_t)^2} $$

where $\bar{y}_t$ is the benchmark forecast made with data up to $t - 1$. A negative value means the model is **worse** than the benchmark, a common outcome for sophisticated return forecasts. For monthly market returns, even 0.5 % can be economically valuable; values above a few percent for daily returns deserve deep suspicion.

## Step 4: Comparing two forecasts

Is forecast A really better than forecast B, or just luckier in this sample? Let $d_t = e_{A,t}^2 - e_{B,t}^2$ be the difference in squared errors. The **Diebold–Mariano** test is a t-test that the mean of $d_t$ is zero:

$$ \operatorname{DM} = \frac{\bar{d}}{\operatorname{SE}(\bar{d})} $$

For forecasts more than one step ahead, $d_t$ is autocorrelated, so the standard error should be Newey–West (lesson [[AC Q2.6 When regressions lie|When regressions lie]]).

> [!example] Exercise: Out-of-sample R² and Diebold–Mariano
> Write `oos_r2(y, pred, bench)` with the formula above. Then write `dm_stat(y, pred_a, pred_b)`: the Diebold–Mariano statistic with the ordinary standard error $\operatorname{sd}(d)/\sqrt{n}$ (`ddof=1`). Positive values mean A has the **larger** errors.
>
> Start from:
> ```python
> import numpy as np
>
> def oos_r2(y, pred, bench):
>     raise NotImplementedError("Replace this line with your code")
>
> def dm_stat(y, pred_a, pred_b):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def oos_r2(y, pred, bench):
>     y, pred, bench = (np.asarray(a, dtype=float) for a in (y, pred, bench))
>     return float(1 - ((y - pred) ** 2).sum() / ((y - bench) ** 2).sum())
>
> def dm_stat(y, pred_a, pred_b):
>     y, a, b = (np.asarray(v, dtype=float) for v in (y, pred_a, pred_b))
>     d = (y - a) ** 2 - (y - b) ** 2
>     return float(d.mean() / (d.std(ddof=1) / np.sqrt(len(d))))
> ```

> [!warning] Careful
> Out-of-sample results are only out-of-sample the **first** time. Each time you go back, change the model and test again on the same period, that period becomes part of your training data. Keep a final holdout untouched (lesson [[AC Q2.10 Designing an honest test|Designing an honest test]]).

## Step 5: Putting it together

**Worked example.** You fit an AR model with 20 lags to 300 days of returns that are pure noise. In-sample, the regression "explains" about $20/280 \approx 7\%$ of the variance, just from fitting noise. Out of sample, the same coefficients do **worse** than predicting the training mean, by about the same amount: the out-of-sample $R^2$ is around −7 %.

Out of sample, a model has to beat a simple benchmark. An out-of-sample $R^2$ of +1 % for daily returns would be remarkable; an in-sample 7 % from many parameters means nothing.

> [!example] Exercise: Overfitting, in and out of sample
> Write `lag_matrix(x, p)`: rows $(1, x_{t-1}, \dots, x_{t-p})$ for $t = p, \dots, n-1$, with targets $x_t$; return `(A, y)`. Write `insample_r2(x, p)`: fit by least squares and return the in-sample $R^2$. Write `oos_r2(train, test, p)`: fit on `train`, forecast every test value from its own preceding `p` values (using the end of `train` for the first ones), and return $1 - \text{MSE}_\text{model}/\text{MSE}_\text{bench}$, where the benchmark always forecasts the training mean.
>
> Start from:
> ```python
> import numpy as np
>
> def lag_matrix(x, p):
>     raise NotImplementedError("Replace this line with your code")
>
> def insample_r2(x, p):
>     raise NotImplementedError("Replace this line with your code")
>
> def oos_r2(train, test, p):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def lag_matrix(x, p):
>     x = np.asarray(x, dtype=float)
>     n = len(x)
>     A = np.column_stack([np.ones(n - p)] + [x[p - k:n - k] for k in range(1, p + 1)])
>     return A, x[p:]
>
> def insample_r2(x, p):
>     A, y = lag_matrix(x, p)
>     coef, *_ = np.linalg.lstsq(A, y, rcond=None)
>     res = y - A @ coef
>     return float(1 - res @ res / ((y - y.mean()) @ (y - y.mean())))
>
> def oos_r2(train, test, p):
>     A, y = lag_matrix(train, p)
>     coef, *_ = np.linalg.lstsq(A, y, rcond=None)
>     full = np.concatenate([train[-p:], test])
>     B, yt = lag_matrix(full, p)
>     err_model = yt - B @ coef
>     err_bench = yt - np.mean(train)
>     return float(1 - err_model @ err_model / (err_bench @ err_bench))
> ```

## Step 6: Work it by hand

1. A model's out-of-sample MSE is 0.98; the historical-mean benchmark's is 1.00. What is the out-of-sample $R^2$?
2. A model shows $R^2 = 30\%$ in sample and −5 % out of sample. What does that tell you?
3. When does a rolling window beat an expanding one?
4. Diebold–Mariano: the loss differences have mean 0.02 and standard deviation 0.5 over 400 forecasts. Is the difference significant?

> [!info] Solutions
> 1. $1 - 0.98/1.00 = 2\%$.
> 2. It is overfitted: out of sample it is worse than the plain average.
> 3. When the relationship changes over time; old data then hurts more than the extra sample size helps.
> 4. $t = 0.02/(0.5/\sqrt{400}) = 0.8$: no. (With overlapping forecasts the standard error must also allow for autocorrelation.)

## Check yourself

**1. Why is an in-sample R² weak evidence?**

- A. The model was fitted to the very data it is scored on
- B. Because R² is always zero
- C. Because it ignores the mean

> [!success]- Answer
> **A. The model was fitted to the very data it is scored on** Out-of-sample forecasts are the honest test.

**2. What is the trade-off between rolling and expanding windows?**

- A. None, they always agree
- B. Rolling adapts to change but is noisier; expanding uses more data but keeps old regimes
- C. Expanding windows cause look-ahead

> [!success]- Answer
> **B. Rolling adapts to change but is noisier; expanding uses more data but keeps old regimes** Both are legitimate; the choice is itself a parameter.

**3. An out-of-sample R² of −2 % means what?**

- A. The model explains 2 % of the variance
- B. The model forecasts worse than the simple benchmark
- C. The model is overfitted in-sample only

> [!success]- Answer
> **B. The model forecasts worse than the simple benchmark** Negative means larger squared errors than the benchmark.

**4. What does the Diebold–Mariano test compare?**

- A. Two models' in-sample fits
- B. The average difference in forecast losses of two forecasts
- C. A forecast with the true values

> [!success]- Answer
> **B. The average difference in forecast losses of two forecasts** It is a t-test on the loss differential.

**5. You tune the window length until the out-of-sample results look best. What has happened?**

- A. The results are now more reliable
- B. The out-of-sample period has become part of the fitting
- C. Nothing, the window is not a parameter

> [!success]- Answer
> **B. The out-of-sample period has become part of the fitting** Choosing by out-of-sample results is selection on that sample.

---

Up: [[Academy Index]] · Previous: [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]] · Next: [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]]
