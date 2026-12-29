---
tags: [academy, lesson]
lesson: q-regression-traps
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q2-06-regression-traps.lesson
---

# Q2.6 When regressions lie

> **In plain words:** Autocorrelated errors and overlapping returns, Newey–West standard errors, changing volatility, spurious regressions between trending series, and outliers that drive the whole result.

Up: [[Academy Index]] · Previous: [[AC Q2.5 Linear regression|Linear regression]] · Next: [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]

| | |
|---|---|
| Path | Quant 2 · Statistics and inference · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q2.6 · about the Research window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.5 Linear regression|Linear regression]] and [[AC Q2.4 The bootstrap and permutation tests|The bootstrap and permutation tests]]

> [!abstract]- Words used here
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **t-statistic**: How large a result is compared with what luck produces.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The assumptions behind the standard errors
2. Trap 1: autocorrelation and overlapping returns
3. Newey–West standard errors
4. Trap 2: changing volatility
5. Trap 3: spurious regression
6. Trap 4: outliers
7. Putting it together
8. Work it by hand
9. Check yourself (5 questions)

## Step 1: The assumptions behind the standard errors

The ordinary standard errors of lesson [[AC Q2.5 Linear regression|Linear regression]] assume errors that are independent and have the same variance everywhere. Financial data break both assumptions routinely. The coefficients may still be fine; the **standard errors** are what go wrong, and with them every t-statistic and p-value.

The four classic traps: autocorrelated errors, changing variance, trending (non-stationary) series and outliers.

## Step 2: Trap 1: autocorrelation and overlapping returns

Suppose you test whether a signal predicts the **next 20 days'** return, and you do so every day. Consecutive targets share 19 of their 20 days, so they are strongly correlated. You have far fewer independent observations than rows.

With positively autocorrelated errors, the usual standard error is **too small**, often by a factor of 3 or more for overlapping windows, and t-statistics are inflated by the same factor. Many published "predictable returns" vanished when this was corrected.

Two fixes:

- Use **non-overlapping** observations (every 20th day). Honest, but throws data away.
- Use **Newey–West** (HAC) standard errors, which account for correlation up to a chosen lag $L$.

## Step 3: Newey–West standard errors

For the standard error of a mean, Newey–West estimates the **long-run variance** by adding weighted autocovariances $\hat{\gamma}_j$ to the ordinary variance:

$$ \hat{\sigma}^2_{\text{LR}} = \hat{\gamma}_0 + 2\sum_{j=1}^{L}\left(1 - \frac{j}{L+1}\right)\hat{\gamma}_j \qquad \operatorname{SE}(\bar{x}) = \sqrt{\frac{\hat{\sigma}^2_{\text{LR}}}{n}} $$

where $\hat{\gamma}_j = \frac{1}{n}\sum_{t=j+1}^{n}(x_t - \bar{x})(x_{t-j} - \bar{x})$. The declining weights keep the estimate positive. For overlapping $h$-day returns, choose $L \ge h - 1$.

> [!example] Exercise: Newey–West standard error of a mean
> Write `nw_se(x, lags)`: the Newey–West standard error of the mean of `x`, with the formula above (autocovariances divide by `n`). With `lags = 0` it must equal the ordinary standard error dividing the variance by `n`.
>
> Start from:
> ```python
> import numpy as np
>
> def nw_se(x, lags):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def nw_se(x, lags):
>     x = np.asarray(x, dtype=float)
>     n = len(x)
>     d = x - x.mean()
>     lr = d @ d / n
>     for j in range(1, lags + 1):
>         lr += 2 * (1 - j / (lags + 1)) * (d[j:] @ d[:-j]) / n
>     return float(np.sqrt(lr / n))
> ```

## Step 4: Trap 2: changing volatility

Returns are much more volatile in some periods than others (**heteroskedasticity**). If big errors coincide with extreme values of $x$, for example a signal that is only large in crashes, ordinary standard errors are wrong again. **White's** robust standard errors (and Newey–West, which includes them) fix this. A good default for financial regressions: always report robust standard errors.

## Step 5: Trap 3: spurious regression

Regress one random walk on another, independent one: the prices of two unrelated assets, say. The t-statistic of the slope is "significant" most of the time, and $R^2$ is often large. This is the **spurious regression** of Granger and Newbold (1974).

The cause: price levels are not stationary. They wander, and two wandering series often wander in a similar direction for a while. The ordinary standard errors assume nothing of the kind.

The rule: regress **returns** (changes), not price levels. The exception, two prices tied together by a real economic link, is **cointegration**, covered in Quant 3.

> [!example] Exercise: Spurious regression
> Write `spurious_rate(rng, n, trials)`: for each trial, build two **independent** random walks of length `n` (`np.cumsum(rng.standard_normal(n))`), regress one on the other with a constant using ordinary standard errors, and record whether the slope's $|t| > 1.96$. Return the share of trials that were "significant".
>
> Start from:
> ```python
> import numpy as np
>
> def spurious_rate(rng, n, trials):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def spurious_rate(rng, n, trials):
>     hits = 0
>     for _ in range(trials):
>         x = np.cumsum(rng.standard_normal(n))
>         y = np.cumsum(rng.standard_normal(n))
>         X = np.column_stack([np.ones(n), x])
>         beta = np.linalg.solve(X.T @ X, X.T @ y)
>         resid = y - X @ beta
>         s2 = resid @ resid / (n - 2)
>         se = np.sqrt(s2 * np.linalg.inv(X.T @ X)[1, 1])
>         hits += abs(beta[1] / se) > 1.96
>     return hits / trials
> ```

## Step 6: Trap 4: outliers

Least squares squares the errors, so one extreme point pulls hard on the line. In crypto, a single liquidation cascade can produce a "relationship" that disappears when that one day is removed.

Checks that cost little:

- Re-run without the largest 1 % of observations, or with winsorised data (lesson [[AC Q2.9 Robust statistics and tail estimation|Robust statistics and tail estimation]]).
- Plot the data. A scatter plot reveals in seconds what a table of coefficients hides.
- Split the sample in time. A real relationship shows up in both halves.

> [!warning] Careful
> Fixing standard errors does not fix look-ahead. If $x$ contains information not known at the time (a close used for a signal at the open), no statistical correction helps. This app enforces "signal on the close, trade at the next open" for that reason.

## Step 7: Putting it together

**Worked example.** You test whether a signal predicts the **next 20 days'** return, sampled every day for 1,000 days. Consecutive 20-day returns share 19 of their 20 days, so the 1,000 observations hold only about $1000/20 = 50$ independent ones. Ordinary standard errors treat them as 1,000, which makes them too small by roughly $\sqrt{20} \approx 4.5$. A naive $t$ of 4 shrinks to about $4/4.5 \approx 0.9$: nothing.

The exercise shows the damage directly: with pure noise, the naive test "finds" an effect most of the time.

> [!example] Exercise: Overlapping returns fool the t-test
> Write `overlapping(r, h)`: all sums of `h` consecutive values (length `len(r) - h + 1`), using `np.cumsum`. Then write `naive_t(x)`: the ordinary t-statistic of the mean, $\bar{x}/(s/\sqrt{n})$ with `ddof=1`. The check counts how often pure noise looks significant.
>
> Start from:
> ```python
> import numpy as np
>
> def overlapping(r, h):
>     raise NotImplementedError("Replace this line with your code")
>
> def naive_t(x):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def overlapping(r, h):
>     c = np.concatenate([[0.0], np.cumsum(r)])
>     return c[h:] - c[:-h]
>
> def naive_t(x):
>     x = np.asarray(x, dtype=float)
>     return float(x.mean() / (x.std(ddof=1) / np.sqrt(len(x))))
> ```

## Step 8: Work it by hand

1. 1,000 days of overlapping 20-day returns: roughly how many independent observations?
2. A naive t-statistic of 4 on that data: roughly what is a corrected one?
3. You regress one random walk's **level** on another's and get $R^2 = 0.7$. What should you do?
4. Residuals are much larger in volatile periods. Which standard errors should you use?

> [!info] Solutions
> 1. About 50.
> 2. About $4/\sqrt{20} \approx 0.9$.
> 3. Nothing is shown: levels of independent random walks often look related (spurious regression). Regress changes (returns) instead, or test for cointegration (Quant 3).
> 4. Heteroskedasticity-robust (White) standard errors, or Newey–West, which also handles autocorrelation.

## Check yourself

**1. You regress overlapping 20-day returns on a daily signal. What happens to the ordinary t-statistics?**

- A. They are correct
- B. They are inflated, because consecutive targets share most of their days
- C. They are too small

> [!success]- Answer
> **B. They are inflated, because consecutive targets share most of their days** The effective number of independent observations is much lower than the row count.

**2. Which standard errors correct for both autocorrelation and changing variance?**

- A. Ordinary least-squares standard errors
- B. Newey–West (HAC)
- C. Bootstrap with single observations

> [!success]- Answer
> **B. Newey–West (HAC)** HAC = heteroskedasticity and autocorrelation consistent.

**3. Two independent price series are regressed in levels and give t = 6. What is the most likely explanation?**

- A. A spurious regression between non-stationary series
- B. A strong economic link
- C. Too little data

> [!success]- Answer
> **A. A spurious regression between non-stationary series** Use returns, or test for cointegration.

**4. The relationship disappears when you remove the three most extreme days. What should you conclude?**

- A. The three days are errors and can be ignored
- B. The result depends on a few outliers and is fragile
- C. The relationship is stronger than measured

> [!success]- Answer
> **B. The result depends on a few outliers and is fragile** A robust effect survives small changes to the sample.

**5. What does Newey–West with lags = 0 give for the standard error of a mean?**

- A. Zero
- B. The ordinary standard error
- C. A larger value than any lag choice

> [!success]- Answer
> **B. The ordinary standard error** The lag terms are the correction; with none, it is the usual formula.

---

Up: [[Academy Index]] · Previous: [[AC Q2.5 Linear regression|Linear regression]] · Next: [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]
