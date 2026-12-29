---
tags: [academy, lesson]
lesson: q-high-frequency
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q3-10-high-frequency.lesson
---

# Q3.10 Intraday data, realised volatility and seasonality

> **In plain words:** Realised variance from intraday returns, why microstructure noise makes very fine sampling misleading, the volatility signature plot, intraday and weekly seasonality, and adjusting for it.

Up: [[Academy Index]] · Previous: [[AC Q3.9 State-space models and the Kalman filter|State-space models and the Kalman filter]] · Next: [[AC Q4.1 Brownian motion|Brownian motion]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.10 · about the Chart window and Research window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q3.6 GARCH volatility models|GARCH volatility models]] and [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Tick**: The smallest step a price can move.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Volatility measured from inside the day
2. Microstructure noise
3. The signature plot
4. Seasonality
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Volatility measured from inside the day

A daily return gives one noisy observation of the day's variance. With intraday data you can do much better: add up the squared returns of many small intervals. The **realised variance** for a day with $M$ intraday returns is

$$ \operatorname{RV} = \sum_{i=1}^{M} r_{i}^2 $$

If the price followed a pure random walk, RV would get closer and closer to the true daily variance as $M$ grows. Realised measures from 5-minute data are the standard "true volatility" against which GARCH models (lesson [[AC Q3.6 GARCH volatility models|GARCH volatility models]]) are evaluated, and modelling RV directly, for example with the HAR model of Corsi (2009), forecasts volatility well.

## Step 2: Microstructure noise

Observed prices are not the true price. They bounce between bid and ask, they move in ticks, and trades print at slightly stale levels. Model the observed log price as the true one plus noise:

$$ p_i^{\text{obs}} = p_i + u_i \qquad u_i \sim (0, \sigma_u^2) $$

Each observed return then contains $u_i - u_{i-1}$, adding $2\sigma_u^2$ to every squared return. Summed over $M$ intervals:

$$ E[\operatorname{RV}] \approx \sigma^2_{\text{day}} + 2M\sigma_u^2 $$

The noise term **grows** with the sampling frequency. Realised variance from tick data can be several times the true variance. The negative lag-1 autocorrelation of tick returns (bid-ask bounce, lesson [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]]) is the same effect.

## Step 3: The signature plot

Plot average RV against the sampling interval: the **volatility signature plot**. It is flat for coarse sampling and rises at fine sampling, where noise dominates. The usual compromise is the shortest interval where the plot is still flat, often around 5 minutes for liquid markets, shorter for the most liquid crypto pairs. Better estimators (subsampling, realised kernels) average over several offsets or correct for the autocorrelation directly.

> [!example] Exercise: Realised variance and noise
> Write `realized_var(logp, step)`: given one day of observed log prices `logp` sampled every second, take every `step`-th price (`logp[::step]`), and return the sum of squared differences. The check simulates a day with noise and shows the signature effect.
>
> Start from:
> ```python
> import numpy as np
>
> def realized_var(logp, step):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def realized_var(logp, step):
>     p = np.asarray(logp, dtype=float)[::step]
>     return float((np.diff(p) ** 2).sum())
> ```

## Step 4: Seasonality

Volatility and volume follow the clock. Even in crypto, which trades all day every day, activity peaks when major markets are open: around the US equity open (13:30–14:30 UTC), at funding times on many exchanges (every 8 hours), and is lowest on weekend nights. Scheduled news (lesson [[AC 4.9 The event calendar|The event calendar]]) adds spikes at fixed times.

Two consequences:

- A volatility forecast for "the next hour" must include the time-of-day pattern, otherwise it is too high at night and too low at the open.
- A signal that looks predictive may only be picking up the clock. Deseasonalise first: divide each interval's return by the typical volatility of that time slot, estimated from **past** days only.

> [!example] Exercise: An intraday volatility profile
> Write `hour_profile(returns, hours)`: given an array of hourly returns and the matching array of hours (0–23 UTC), return an array of 24 values, the root mean square return for each hour. Then write `deseasonalise(returns, hours, profile)`: divide each return by the profile value of its hour.
>
> Start from:
> ```python
> import numpy as np
>
> def hour_profile(returns, hours):
>     raise NotImplementedError("Replace this line with your code")
>
> def deseasonalise(returns, hours, profile):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def hour_profile(returns, hours):
>     r, h = np.asarray(returns, dtype=float), np.asarray(hours)
>     return np.array([np.sqrt((r[h == k] ** 2).mean()) for k in range(24)])
>
> def deseasonalise(returns, hours, profile):
>     return np.asarray(returns, dtype=float) / np.asarray(profile)[np.asarray(hours)]
> ```

## Step 5: Putting it together

**Worked example.** A coin's true daily variance is 0.0004 (2 % volatility). Each observed price carries independent noise with standard deviation 0.05 % (half the spread, roughly). With $n$ returns a day, realised variance is biased upwards:

$$ E[RV] = IV + 2n\,\omega^2 $$

- One-minute returns ($n = 1440$): $0.0004 + 2 \times 1440 \times 0.00000025 = 0.00112$: 3.35 % instead of 2 %.
- Five-minute returns ($n = 288$): $0.0004 + 0.000144 = 0.000544$: 2.33 %.

More data is not always better: at high frequency, you measure the spread rather than the volatility.

> [!example] Exercise: The noise bias of realised variance
> Write `rv(logp, step)`: the realised variance from log prices sampled every `step` observations (sum of squared differences of `logp[::step]`). Write `expected_rv(iv, n, noise_sd)`: $iv + 2n\,\text{noise\_sd}^2$. The check simulates 200 days of one-minute prices with noise.
>
> Start from:
> ```python
> import numpy as np
>
> def rv(logp, step):
>     raise NotImplementedError("Replace this line with your code")
>
> def expected_rv(iv, n, noise_sd):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def rv(logp, step):
>     return float(np.sum(np.diff(logp[::step]) ** 2))
>
> def expected_rv(iv, n, noise_sd):
>     return iv + 2 * n * noise_sd ** 2
> ```

## Step 6: Work it by hand

1. Check the one-minute figure in the worked example. What volatility does it imply?
2. Check the five-minute figure.
3. Without noise, the relative standard error of realised variance from $n$ returns is about $\sqrt{2/n}$. What is it for 288 returns?
4. Intraday volatility is higher around the US open. Why scale returns by a time-of-day profile before comparing them?

> [!info] Solutions
> 1. $0.0004 + 0.00072 = 0.00112$; $\sqrt{0.00112} = 3.35\%$.
> 2. $0.0004 + 0.000144 = 0.000544$; 2.33 %.
> 3. $\sqrt{2/288} = 8.3\%$. Lower frequency means less noise bias but more sampling error.
> 4. Otherwise a normal busy hour looks like a volatility shock, and a quiet hour like calm.

## Check yourself

**1. Why is realised variance from 5-minute returns a better daily volatility measure than the squared daily return?**

- A. It averages many intraday observations instead of relying on one
- B. It ignores large moves
- C. It is always smaller

> [!success]- Answer
> **A. It averages many intraday observations instead of relying on one** More observations of the same day's variance mean less noise.

**2. Realised variance computed from 1-second data is four times the 5-minute value. What is the likely cause?**

- A. Volatility was four times higher within seconds
- B. Microstructure noise such as bid-ask bounce, which grows with sampling frequency
- C. A data error

> [!success]- Answer
> **B. Microstructure noise such as bid-ask bounce, which grows with sampling frequency** Noise adds about 2σᵤ² per interval.

**3. What does a volatility signature plot show?**

- A. Volatility over the years
- B. Average realised variance against the sampling interval
- C. The distribution of returns

> [!success]- Answer
> **B. Average realised variance against the sampling interval** It rises at fine intervals where noise dominates.

**4. A signal predicts higher volatility at 13:30 UTC. Why may it be worthless?**

- A. Because 13:30 is not important
- B. Because volatility at that time is high every day; the clock alone predicts it
- C. Because volatility cannot be predicted

> [!success]- Answer
> **B. Because volatility at that time is high every day; the clock alone predicts it** Compare against the seasonal profile first.

**5. When deseasonalising returns in a backtest, which data may the profile use?**

- A. All days, including the future
- B. Only past days
- C. Only the current day

> [!success]- Answer
> **B. Only past days** The profile is an estimate and must obey the no-look-ahead rule.

---

Up: [[Academy Index]] · Previous: [[AC Q3.9 State-space models and the Kalman filter|State-space models and the Kalman filter]] · Next: [[AC Q4.1 Brownian motion|Brownian motion]]
