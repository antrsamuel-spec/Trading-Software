---
tags: [academy, lesson]
lesson: q-regimes
path: quant track
minutes: 45
source: frontend/src/academy/lessons/q3-07-regimes.lesson
---

# Q3.7 Structural breaks and regimes

> **In plain words:** When the rules of a market change, finding a single break in the mean, CUSUM monitoring of a live strategy, the danger of finding breaks after the fact, and regime-switching models.

Up: [[Academy Index]] · Previous: [[AC Q3.6 GARCH volatility models|GARCH volatility models]] · Next: [[AC Q3.8 Cointegration and pairs|Cointegration and pairs]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.7 · about the Chart window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q3.4 Forecasting honestly|Forecasting honestly]] and [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **t-statistic**: How large a result is compared with what luck produces.

## What you will learn

1. Stationarity can end
2. Finding one break in the mean
3. Monitoring a live strategy: CUSUM
4. Regime-switching models
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Stationarity can end

Stationarity (lesson [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]) is an assumption about a period, not a law. Markets change: an exchange changes its fee schedule, a futures market launches, leverage limits are introduced, a large participant enters or leaves. After such a **structural break**, parameters estimated before it describe a market that no longer exists.

For a strategy this matters in two directions: a backtest can be dominated by a regime that is over, and a live strategy can stop working without any single dramatic loss.

## Step 2: Finding one break in the mean

Suppose the mean changes once, at an unknown time $\tau$. For each candidate $\tau$, split the series into two parts, fit each with its own mean, and add up the squared errors. The best estimate of $\tau$ minimises that total:

$$ \hat{\tau} = \arg\min_{\tau}\left[\sum_{t \le \tau}(x_t - \bar{x}_{1:\tau})^2 + \sum_{t > \tau}(x_t - \bar{x}_{\tau+1:n})^2\right] $$

Restrict $\tau$ away from the edges (say the middle 70 % of the sample): a "break" after three observations is just noise.

> [!warning] Careful
> Searching over all possible break dates is a multiple-testing problem (lesson [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]). The largest t-statistic over all $\tau$ does **not** follow the usual distribution, and even pure noise produces an impressive-looking best break. Andrews (1993) gives proper critical values: for one break in the mean, roughly 8.9 for the squared t-statistic at 5 %, not 3.84.

> [!example] Exercise: Locating a break
> Write `best_break(x, trim=0.15)`: search $\tau$ from `int(trim * n)` to `n - int(trim * n)` (each $\tau$ is the length of the first part), compute the total squared error of the two-mean fit, and return the $\tau$ with the smallest total. Use cumulative sums for speed if you like.
>
> Start from:
> ```python
> import numpy as np
>
> def best_break(x, trim=0.15):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def best_break(x, trim=0.15):
>     x = np.asarray(x, dtype=float)
>     n = len(x)
>     lo, hi = int(trim * n), n - int(trim * n)
>     best, best_sse = None, np.inf
>     for tau in range(lo, hi + 1):
>         a, b = x[:tau], x[tau:]
>         sse = ((a - a.mean()) ** 2).sum() + ((b - b.mean()) ** 2).sum()
>         if sse < best_sse:
>             best, best_sse = tau, sse
>     return best
> ```

## Step 3: Monitoring a live strategy: CUSUM

For a strategy already trading, the question is not "where was the break?" but "has it broken **yet**?". The **CUSUM** chart accumulates deviations from the expected performance:

$$ S_t = \max\big(0,\; S_{t-1} + (\mu_0 - x_t) - k\big) $$

where $\mu_0$ is the expected return per trade from the backtest, and $k$ is a slack (often half the shortfall you want to detect). $S_t$ stays near zero while performance is as expected and climbs steadily when the true mean has dropped. Raise an alarm when $S_t$ exceeds a threshold $h$, chosen by simulation so that false alarms are rare.

This is a disciplined replacement for "it has been a bad month, maybe it stopped working". It accounts for noise and makes the stopping rule a decision taken **before** the losses arrive, as lesson [[AC 7.1 Your trading plan|Your trading plan]] recommends.

> [!example] Exercise: A CUSUM alarm
> Write `cusum_alarm(x, mu0, k, h)`: run the one-sided CUSUM above on the trade results `x`, and return the index of the first trade where $S_t > h$, or `None` if it never happens.
>
> Start from:
> ```python
> def cusum_alarm(x, mu0, k, h):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def cusum_alarm(x, mu0, k, h):
>     s = 0.0
>     for t, v in enumerate(x):
>         s = max(0.0, s + (mu0 - v) - k)
>         if s > h:
>             return t
>     return None
> ```

## Step 4: Regime-switching models

Instead of one break, a **Markov regime-switching** model (Hamilton, 1989) lets the market alternate between a few hidden states, for example "calm, slight upward drift" and "turbulent, negative drift", with fixed probabilities of moving between them. The model gives, for every day, the probability of being in each state.

They are attractive and easy to overfit: the regimes are found with hindsight, and the probability of the current regime is only known clearly after it has already lasted a while. Test any regime-based rule walk-forward (lesson [[AC Q3.4 Forecasting honestly|Forecasting honestly]]), using only the filtered probabilities available at the time, never the smoothed ones computed with later data.

## Step 5: Putting it together

**Worked example.** A strategy earned 0.1 R a trade with a standard deviation of 1 R. Suppose its edge has disappeared. How long until the data say so?

The standard error of a mean over $n$ trades is $1/\sqrt{n}$. To tell 0.1 from 0 with 5 % significance and 80 % power needs $(2.8/0.1)^2 = 784$ trades. A rolling window of 100 trades has a standard error of 0.1, as large as the edge itself: it cannot tell a working strategy from a broken one.

This is why monitoring uses tools like CUSUM, which accumulate evidence, and why the decision to stop should be set out in advance.

> [!example] Exercise: A rolling t-statistic
> Write `rolling_t(x, w)`: for every window of `w` consecutive values, the t-statistic $\bar{x}/(s/\sqrt{w})$ with `ddof=1`. Return an array of length `n - w + 1`.
>
> Start from:
> ```python
> import numpy as np
>
> def rolling_t(x, w):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def rolling_t(x, w):
>     x = np.asarray(x, dtype=float)
>     out = []
>     for i in range(len(x) - w + 1):
>         s = x[i:i + w]
>         out.append(s.mean() / (s.std(ddof=1) / np.sqrt(w)))
>     return np.array(out)
> ```

## Step 6: Work it by hand

1. Edge 0.1 R, standard deviation 1 R: how many trades for an expected $t$ of 2? How many for 80 % power?
2. What is the standard error of the mean over a rolling window of 100 such trades?
3. A two-state regime model stays in its state with probability 0.98 a day. What is the average length of a regime?
4. A break test on the full history finds a break in March. Why can't a backtest trade on that break?

> [!info] Solutions
> 1. $(2/0.1)^2 = 400$; $(2.8/0.1)^2 = 784$.
> 2. $1/\sqrt{100} = 0.1$ R.
> 3. $1/(1 - 0.98) = 50$ days.
> 4. The break date was found using data after March: look-ahead.

## Check yourself

**1. Why do structural breaks matter for a backtest?**

- A. Parameters estimated across a break may describe a market that no longer exists
- B. They make prices stationary
- C. They only matter for stocks

> [!success]- Answer
> **A. Parameters estimated across a break may describe a market that no longer exists** A long history can be dominated by a regime that is over.

**2. You search 800 dates for the biggest break and find a t-statistic of 2.5. Is that significant at 5 %?**

- A. Yes, it is above 1.96
- B. Not necessarily: the maximum over many dates needs much higher critical values
- C. Yes, if the sample is large

> [!success]- Answer
> **B. Not necessarily: the maximum over many dates needs much higher critical values** Searching is multiple testing; t² of 2.5² = 6.25 is below the ≈ 8.9 critical value.

**3. What does a CUSUM chart detect?**

- A. The best trade
- B. A sustained shift in the average result, while ignoring ordinary noise
- C. A single large loss

> [!success]- Answer
> **B. A sustained shift in the average result, while ignoring ordinary noise** It accumulates shortfalls beyond a slack k.

**4. Why set the CUSUM threshold before trading?**

- A. So the stopping rule is decided calmly in advance, not under pressure after losses
- B. Because it cannot be changed later
- C. Because thresholds depend on the market price

> [!success]- Answer
> **A. So the stopping rule is decided calmly in advance, not under pressure after losses** A pre-committed rule avoids emotional decisions.

**5. A regime model looks excellent using smoothed regime probabilities. What is the problem?**

- A. None
- B. Smoothed probabilities use later data: that is look-ahead
- C. Regime models cannot be backtested

> [!success]- Answer
> **B. Smoothed probabilities use later data: that is look-ahead** Only filtered probabilities are known in real time.

---

Up: [[Academy Index]] · Previous: [[AC Q3.6 GARCH volatility models|GARCH volatility models]] · Next: [[AC Q3.8 Cointegration and pairs|Cointegration and pairs]]
