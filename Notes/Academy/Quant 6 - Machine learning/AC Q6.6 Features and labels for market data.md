---
tags: [academy, lesson]
lesson: q-features-labels
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q6-06-features-labels.lesson
---

# Q6.6 Features and labels for market data

> **In plain words:** Stationary and causal features, normalising with past data only, fixed-horizon and triple-barrier labels, meta-labelling, and weighting overlapping labels by their uniqueness.

Up: [[Academy Index]] · Previous: [[AC Q6.5 Trees, forests and boosting|Trees, forests and boosting]] · Next: [[AC Q6.7 From predictions to profits|From predictions to profits]]

| | |
|---|---|
| Path | Quant 6 · Machine learning · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q6.6 · about the Research window and Backtest window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q6.3 Cross-validation for time series|Cross-validation for time series]] and [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]

> [!abstract]- Words used here
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.
> - **z-score**: How unusual a value is compared with its own recent past.

## What you will learn

1. Features must be stationary and causal
2. Normalising with the past only
3. Labels: fixed horizon and triple barrier
4. Meta-labelling
5. Overlapping labels and uniqueness
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Features must be stationary and causal

A model learns a mapping from features to labels in the training period and applies it later. That only works if the features **mean the same thing** later (lesson [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]):

- A price **level** (bitcoin at 30,000) is not stationary. A model trained when prices were 30,000 has never seen 90,000. Use returns, distances from a moving average in volatility units, or ranks instead.
- Volume grows over the years; use volume relative to its recent average.

Features must also be **causal**: computed only from data available at decision time. The classic mistakes: normalising with the mean and standard deviation of the **whole** sample, filling gaps with later values, and using a bar's close to decide a trade at that bar's open. This app's builder checks all its indicators for causality, and its backtests execute at the next bar's open for the same reason.

## Step 2: Normalising with the past only

To put features on a common scale without look-ahead, normalise each value with statistics from a **trailing window** that ends at that point:

- **Rolling z-score**: $(x_t - \bar{x}_{t-w+1..t})/s_{t-w+1..t}$.
- **Rolling rank**: the percentile of $x_t$ among the last $w$ values. Ranks are robust to outliers and fat tails.

The test for causality is simple: change a **future** value and check that no **earlier** output changes.

> [!example] Exercise: A causal rolling rank
> Write `causal_rank(x, w)`: for each $t \ge w - 1$, the share of the window `x[t-w+1 .. t]` that is less than or equal to `x[t]`; return `nan` for the first `w - 1` positions.
>
> Start from:
> ```python
> import numpy as np
>
> def causal_rank(x, w):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def causal_rank(x, w):
>     x = np.asarray(x, dtype=float)
>     out = np.full(len(x), np.nan)
>     for t in range(w - 1, len(x)):
>         out[t] = np.mean(x[t - w + 1:t + 1] <= x[t])
>     return out
> ```

## Step 3: Labels: fixed horizon and triple barrier

The obvious label is the **fixed-horizon** return: the sign of the return over the next $h$ bars. It ignores the path: a trade that hits its stop on the way and recovers by the horizon counts as a win, which no real trader with a stop would get.

The **triple-barrier** label (López de Prado) follows the path from the entry:

- an **upper** barrier (profit target, e.g. +2 %): label +1 if touched first;
- a **lower** barrier (stop, e.g. −1 %): label −1 if touched first;
- a **vertical** barrier (time limit of $h$ bars): label 0 (or the sign of the return) if neither is touched.

Barriers are often set in units of recent volatility, so that a label means the same thing in calm and wild markets.

> [!example] Exercise: Triple-barrier labels
> Write `triple_barrier(prices, t0, up, down, h)`: starting from the price at index `t0`, look at the next `h` prices in order. Return +1 if the return first reaches `+up` or more, −1 if it first reaches `-down` or less, and 0 if neither happens within `h` bars (or the data end).
>
> Start from:
> ```python
> import numpy as np
>
> def triple_barrier(prices, t0, up, down, h):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def triple_barrier(prices, t0, up, down, h):
>     p0 = prices[t0]
>     for p in prices[t0 + 1:t0 + 1 + h]:
>         r = p / p0 - 1
>         if r >= up:
>             return 1
>         if r <= -down:
>             return -1
>     return 0
> ```

## Step 4: Meta-labelling

Predicting direction from scratch is hard. **Meta-labelling** splits the job:

1. A simple primary rule (a breakout, a mean-reversion trigger) proposes trades and their side.
2. A second model, the meta-model, predicts the probability that each proposed trade **succeeds** (hits the target before the stop), using extra features.
3. Trades are taken, or sized, only when that probability is high enough.

The meta-model's job is a filter: raise precision (lesson [[AC Q6.4 Classification and probabilities|Classification and probabilities]]) by skipping the primary rule's weak setups. It is easier to judge "is this a good moment for my rule?" than "where will the price go?".

## Step 5: Overlapping labels and uniqueness

Labels that span several bars overlap, so they are not independent observations. A model trained on them overcounts the evidence, and bootstrap resamples (used by forests) overrepresent busy periods. One remedy is to **weight** each label by its **average uniqueness**: for each bar, count how many labels cover it (the concurrency $c_t$); a label's uniqueness is the average of $1/c_t$ over its bars. A label that shares every bar with 19 others gets weight about 1/20.

## Step 6: Putting it together

**Worked example.** Daily labels, each covering the next 20 days, one per day. In the middle of the sample every day is covered by 20 labels, so each label's uniqueness is $1/20$, and 1,000 labels carry roughly the information of $1000/20 = 50$ independent ones: the same count as in [[AC Q2.6 When regressions lie|When regressions lie]], now as sample weights.

> [!example] Exercise: Average uniqueness
> Write `uniqueness(starts, h, n)`: each label `i` covers bars `starts[i] .. starts[i] + h - 1` (within `0 .. n-1`). Compute the concurrency of every bar, then return each label's average of $1/c_t$ over its bars, as an array.
>
> Start from:
> ```python
> import numpy as np
>
> def uniqueness(starts, h, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def uniqueness(starts, h, n):
>     c = np.zeros(n)
>     spans = [(s, min(s + h, n)) for s in starts]
>     for a, b in spans:
>         c[a:b] += 1
>     return np.array([np.mean(1 / c[a:b]) for a, b in spans])
> ```

## Step 7: Work it by hand

1. Which are stationary features: the bitcoin price, the 1-day return, volume, volume divided by its 30-day average?
2. Prices 100, 101, 99, 102.5 after entry at 100, target +2 %, stop −1.5 %, horizon 3. What is the triple-barrier label?
3. Three labels of 4 bars each start at bars 0, 1 and 2. What is the concurrency of bar 2?
4. In meta-labelling, what does the second model predict?

> [!info] Solutions
> 1. The return and relative volume. The price and raw volume trend over time.
> 2. 99 is −1 %, not yet the stop; 102.5 is +2.5 %, above the target: label +1.
> 3. All three cover bar 2: concurrency 3.
> 4. The probability that a trade proposed by the primary rule succeeds; it filters or sizes those trades rather than choosing the side.

## Check yourself

**1. Why is a raw price level a poor feature?**

- A. It is not stationary: future values may lie outside anything seen in training
- B. It is too noisy
- C. It is always causal

> [!success]- Answer
> **A. It is not stationary: future values may lie outside anything seen in training** Use returns, distances in volatility units, or ranks.

**2. Which normalisation is causal?**

- A. Subtracting the mean of the whole sample
- B. A z-score using only a trailing window ending at the current bar
- C. Dividing by the maximum of the whole sample

> [!success]- Answer
> **B. A z-score using only a trailing window ending at the current bar** Only past data may be used.

**3. What does the triple-barrier label capture that a fixed-horizon return misses?**

- A. The volume
- B. The path: whether the stop or the target is touched first
- C. The funding rate

> [!success]- Answer
> **B. The path: whether the stop or the target is touched first** A real trade with a stop would have been closed.

**4. What does a meta-model do?**

- A. Chooses the side of every trade
- B. Predicts whether a primary rule's proposed trade will succeed, to filter or size it
- C. Replaces the backtest

> [!success]- Answer
> **B. Predicts whether a primary rule's proposed trade will succeed, to filter or size it** It raises precision.

**5. Why weight overlapping labels by their uniqueness?**

- A. Overlapping labels are not independent, and unweighted training overcounts the evidence
- B. To make training faster
- C. To remove outliers

> [!success]- Answer
> **A. Overlapping labels are not independent, and unweighted training overcounts the evidence** 1,000 daily 20-day labels hold about 50 independent ones.

---

Up: [[Academy Index]] · Previous: [[AC Q6.5 Trees, forests and boosting|Trees, forests and boosting]] · Next: [[AC Q6.7 From predictions to profits|From predictions to profits]]
