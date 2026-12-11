---
tags: [academy, lesson]
lesson: q-kalman
path: quant track
minutes: 24
source: frontend/src/academy/lessons/q3-09-kalman.lesson
---

# Q3.9 State-space models and the Kalman filter

> **In plain words:** Hidden states seen through noisy observations, the local-level model, the Kalman filter's predict-and-update steps, the Kalman gain as a precision weight, and a hedge ratio that changes over time.

Up: [[Academy Index]] · Previous: [[AC Q3.8 Cointegration and pairs|Cointegration and pairs]] · Next: [[AC Q3.10 Intraday data, realised volatility and seasonality|Intraday data, realised volatility and seasonality]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 24 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.9 · about the Research tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]] and [[AC Q3.8 Cointegration and pairs|Cointegration and pairs]]

> [!abstract]- Words used here
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **z-score**: How unusual a value is compared with its own recent past.

## What you will learn

1. What you see is not what is there
2. The Kalman filter
3. A hedge ratio that changes
4. Choosing Q and R
5. Check yourself (5 questions)

## Step 1: What you see is not what is there

Many quantities in trading are not observed directly: the "fair" price behind noisy trades, the current hedge ratio of a pair, the true trend under daily noise. A **state-space model** separates the hidden **state** $\mu_t$ from the noisy **observation** $y_t$:

$$ \text{observation:}\quad y_t = \mu_t + \varepsilon_t \qquad \varepsilon_t \sim N(0, R) $$
$$ \text{state:}\quad \mu_t = \mu_{t-1} + \eta_t \qquad \eta_t \sim N(0, Q) $$

This is the **local-level** model: the hidden level wanders like a random walk (variance $Q$ per step), and each observation adds independent noise (variance $R$).

## Step 2: The Kalman filter

The **Kalman filter** (1960) tracks the best estimate of the state, $m_t$, and its uncertainty, $P_t$, with two steps per observation:

**Predict.** Before seeing $y_t$, the level may have moved:

$$ m_{t \mid t-1} = m_{t-1} \qquad P_{t \mid t-1} = P_{t-1} + Q $$

**Update.** Combine the prediction with the new observation, weighted by their precisions:

$$ K_t = \frac{P_{t \mid t-1}}{P_{t \mid t-1} + R} \qquad m_t = m_{t \mid t-1} + K_t\,(y_t - m_{t \mid t-1}) \qquad P_t = (1 - K_t)\,P_{t \mid t-1} $$

The **Kalman gain** $K_t$ is exactly the shrinkage weight of lesson [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]]: the share of the surprise $y_t - m_{t \mid t-1}$ that you believe. Noisy observations (large $R$) give a small gain and a smooth estimate; a fast-moving state (large $Q$) gives a large gain and a responsive one.

In the local-level model the gain settles to a constant, and the filter becomes an EWMA of the observations (lesson [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]]). The Kalman filter tells you which $\lambda$ is optimal for a given ratio $Q/R$.

> [!example] Exercise: The local-level Kalman filter
> Write `kalman_level(y, q, r, m0, p0)`: run the filter above and return the array of updated estimates $m_t$, one per observation. Start from `m0` with variance `p0`.
>
> Start from:
> ```python
> import numpy as np
>
> def kalman_level(y, q, r, m0, p0):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def kalman_level(y, q, r, m0, p0):
>     m, p = m0, p0
>     out = np.empty(len(y))
>     for t, obs in enumerate(y):
>         p = p + q
>         k = p / (p + r)
>         m = m + k * (obs - m)
>         p = (1 - k) * p
>         out[t] = m
>     return out
> ```

## Step 3: A hedge ratio that changes

The hedge ratio of a pair (lesson [[AC Q3.8 Cointegration and pairs|Cointegration and pairs]]) is rarely constant. Make it a hidden state:

$$ y_t = \beta_t\,x_t + \varepsilon_t \qquad \beta_t = \beta_{t-1} + \eta_t $$

The filter is the same with one change: the observation multiplies the state by $x_t$. The gain becomes

$$ K_t = \frac{P_{t \mid t-1}\,x_t}{x_t^2\,P_{t \mid t-1} + R} \qquad \beta_t = \beta_{t \mid t-1} + K_t\,(y_t - \beta_{t \mid t-1}x_t) \qquad P_t = (1 - K_t x_t)\,P_{t \mid t-1} $$

and the one-step prediction error $y_t - \beta_{t \mid t-1}x_t$ is a spread that adapts automatically, using only past data. Its variance $x_t^2 P_{t \mid t-1} + R$ gives a z-score with no rolling window to choose.

> [!example] Exercise: A time-varying hedge ratio
> Write `kalman_beta(y, x, q, r, b0, p0)`: run the filter for $\beta_t$ above and return the array of updated $\beta_t$.
>
> Start from:
> ```python
> import numpy as np
>
> def kalman_beta(y, x, q, r, b0, p0):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def kalman_beta(y, x, q, r, b0, p0):
>     b, p = b0, p0
>     out = np.empty(len(y))
>     for t in range(len(y)):
>         p = p + q
>         k = p * x[t] / (x[t] ** 2 * p + r)
>         b = b + k * (y[t] - b * x[t])
>         p = (1 - k * x[t]) * p
>         out[t] = b
>     return out
> ```

## Step 4: Choosing Q and R

The filter is only as good as its two variances. They can be estimated by maximum likelihood (lesson [[AC Q2.2 Maximum likelihood|Maximum likelihood]]): the prediction errors are normal with known variances, so the likelihood is a by-product of the filter. Chosen by hand to make a backtest look good, they are parameters like any other and count towards your number of trials (lesson [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]).

## Check yourself

**1. In the local-level model, what does a large observation noise R do to the Kalman gain?**

- A. Increases it
- B. Decreases it: new observations are trusted less
- C. Nothing

> [!success]- Answer
> **B. Decreases it: new observations are trusted less** K = P / (P + R).

**2. Prior variance 2, observation variance 2. By what share of the surprise does the estimate move?**

- A. 100 %
- B. 50 %
- C. 0 %

> [!success]- Answer
> **B. 50 %** K = 2 / (2 + 2).

**3. What does the local-level Kalman filter become once its gain has settled?**

- A. An exponentially weighted moving average
- B. A simple moving average
- C. A random walk

> [!success]- Answer
> **A. An exponentially weighted moving average** A constant gain is a constant smoothing weight.

**4. What is the advantage of a Kalman hedge ratio over one fitted on the whole sample?**

- A. It is always more accurate
- B. It uses only past data and adapts as the relationship changes
- C. It needs no parameters

> [!success]- Answer
> **B. It uses only past data and adapts as the relationship changes** No look-ahead, and no fixed β.

**5. Q and R were tuned until the backtest looked best. What should you remember?**

- A. Nothing, they are not parameters
- B. They are fitted parameters and count as trials
- C. They guarantee out-of-sample performance

> [!success]- Answer
> **B. They are fitted parameters and count as trials** Tuning by results is selection.

---

Up: [[Academy Index]] · Previous: [[AC Q3.8 Cointegration and pairs|Cointegration and pairs]] · Next: [[AC Q3.10 Intraday data, realised volatility and seasonality|Intraday data, realised volatility and seasonality]]
