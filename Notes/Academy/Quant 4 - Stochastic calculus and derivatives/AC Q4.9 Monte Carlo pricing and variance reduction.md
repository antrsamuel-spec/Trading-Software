---
tags: [academy, lesson]
lesson: q-mc-pricing
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q4-09-mc-pricing.lesson
---

# Q4.9 Monte Carlo pricing and variance reduction

> **In plain words:** Pricing path-dependent options such as Asian and barrier options by simulation, antithetic variates and control variates to cut the error, and the discretisation bias of checking a barrier only at fixed times.

Up: [[Academy Index]] · Previous: [[AC Q4.8 Implied volatility and the smile|Implied volatility and the smile]] · Next: [[AC Q4.10 Futures, basis and perpetual funding|Futures, basis and perpetual funding]]

| | |
|---|---|
| Path | Quant 4 · Stochastic calculus and derivatives · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q4.9 · about the Robustness window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]] and [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]]

> [!abstract]- Words used here
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Expiry**: The moment at which an option ends.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.

## What you will learn

1. When there is no formula
2. Antithetic variates
3. Control variates
4. Barriers and the discretisation trap
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: When there is no formula

Black–Scholes prices plain European options. Many contracts depend on the whole **path**:

- An **Asian** option pays on the **average** price over its life, for example $\max(\bar{S} - K, 0)$. Averaging makes it cheaper and harder to manipulate at expiry.
- A **barrier** option switches on or off if the price touches a level. A knock-out call dies if the price ever reaches the barrier.
- A **lookback** pays on the maximum or minimum of the path.

The recipe from lesson [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]] still works: simulate risk-neutral paths, compute the payoff on each, average, discount. The cost is the Monte Carlo error, which falls only like $1/\sqrt{N}$ (lesson [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]]). **Variance reduction** gets the same accuracy with far fewer paths.

> [!example] Exercise: Pricing an Asian option
> Write `asian_call(rng, s0, k, T, r, sigma, steps, n)`: simulate `n` risk-neutral GBM paths with `steps` steps (exact scheme), average each path's prices **excluding** the start, and return `(price, standard_error)` of the discounted payoff $\max(\bar{S} - K, 0)$. Also return the array of discounted payoffs as a third value.
>
> Start from:
> ```python
> import numpy as np
>
> def asian_call(rng, s0, k, T, r, sigma, steps, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def asian_call(rng, s0, k, T, r, sigma, steps, n):
>     dt = T / steps
>     z = rng.standard_normal((n, steps))
>     paths = s0 * np.exp(np.cumsum((r - 0.5 * sigma ** 2) * dt + sigma * np.sqrt(dt) * z, axis=1))
>     pay = np.exp(-r * T) * np.maximum(paths.mean(axis=1) - k, 0.0)
>     return float(pay.mean()), float(pay.std(ddof=1) / np.sqrt(n)), pay
> ```

## Step 2: Antithetic variates

For every normal draw $Z$, also use $-Z$. The two paths are negatively correlated, so their average varies less than two independent paths. It costs nothing and helps most for payoffs that are close to linear in $Z$.

## Step 3: Control variates

Suppose you simulate the payoff $X$ you care about together with another quantity $Y$ whose expectation you **know** exactly. Then

$$ \hat{\theta}_{\text{cv}} = \bar{X} - b\,\big(\bar{Y} - E[Y]\big) \qquad b = \frac{\operatorname{Cov}(X, Y)}{\operatorname{Var}(Y)} $$

has the same expectation as $\bar{X}$ and variance reduced by the factor $1 - \rho_{XY}^2$. A control that is 95 % correlated with the payoff cuts the variance by about 90 %, worth ten times the paths.

For an Asian option, a good control is the discounted terminal price $e^{-rT}S_T$, whose risk-neutral expectation is $S_0$. An even better one is the **geometric**-average Asian option, which has a closed-form price.

> [!example] Exercise: A control variate
> Write `control_variate(x, y, y_mean)`: the estimate $\hat{\theta}_{\text{cv}}$ above (estimate `b` from the samples) and its standard error, computed as the standard deviation of $x - b(y - E[y])$ divided by $\sqrt{n}$. Return `(estimate, standard_error)`.
>
> Start from:
> ```python
> import numpy as np
>
> def control_variate(x, y, y_mean):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def control_variate(x, y, y_mean):
>     x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
>     b = np.cov(x, y)[0, 1] / y.var(ddof=1)
>     adj = x - b * (y - y_mean)
>     return float(adj.mean()), float(adj.std(ddof=1) / np.sqrt(len(x)))
> ```

## Step 4: Barriers and the discretisation trap

A knock-out barrier is breached if the **continuous** path touches it. A simulation only checks at its time steps and misses touches between them, so it overprices knock-out options. The error shrinks slowly, like $\sqrt{\Delta t}$. Two fixes: shift the barrier towards the price by $0.5826\,\sigma\sqrt{\Delta t}$ (Broadie, Glasserman and Kou), or compute the probability of a touch between steps with the **Brownian bridge** formula.

The same trap exists for stop orders in a backtest on bar data: a stop between the bar's high and low may or may not have been hit first, and the bar does not tell you. This app's backtester takes the conservative side in such cases.

## Step 5: Putting it together

**Worked example.** A Monte Carlo price from 10,000 paths has a payoff standard deviation of 15, so a standard error of $15/\sqrt{10{,}000} = 0.15$.

- To reach 0.05 by brute force needs nine times the paths: 90,000.
- A control variate with correlation 0.95 to the payoff (say, the same option under a model with a known price) reduces the variance by the factor $1 - \rho^2 = 0.0975$. The standard error falls to $0.15 \times \sqrt{0.0975} = 0.047$, with the original 10,000 paths.

The better the control tracks the payoff, the bigger the gain, which is why a geometric-average Asian option is such a good control for an arithmetic one.

> [!example] Exercise: How much a control variate helps
> Write `cv_estimate(y, x, x_mean)`: with $b = \operatorname{Cov}(x, y)/\operatorname{Var}(x)$, return the controlled estimate $\bar{y} - b(\bar{x} - \text{x\_mean})$ and its standard error (standard deviation of $y - b(x - \text{x\_mean})$ over $\sqrt{n}$), as a tuple.
>
> Start from:
> ```python
> import numpy as np
>
> def cv_estimate(y, x, x_mean):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def cv_estimate(y, x, x_mean):
>     y, x = np.asarray(y, dtype=float), np.asarray(x, dtype=float)
>     b = np.cov(x, y)[0, 1] / np.var(x, ddof=1)
>     adj = y - b * (x - x_mean)
>     return float(adj.mean()), float(adj.std(ddof=1) / np.sqrt(len(y)))
> ```

## Step 6: Work it by hand

1. 10,000 paths, payoff standard deviation 15. What is the standard error?
2. How many paths give 0.05 without variance reduction?
3. With a control variate of correlation 0.95, what is the standard error from 10,000 paths?
4. A knock-out option is simulated with the barrier checked once a day. Is the price too high or too low?

> [!info] Solutions
> 1. 0.15.
> 2. 90,000.
> 3. $0.15 \times \sqrt{1 - 0.9025} = 0.047$.
> 4. Too high: daily checks miss touches between them, so too few paths are knocked out.

## Check yourself

**1. Why is an Asian call cheaper than the European call with the same strike?**

- A. The average of the path varies less than the final price
- B. Because it expires earlier
- C. Because it has no time value

> [!success]- Answer
> **A. The average of the path varies less than the final price** Averaging lowers the effective volatility.

**2. How do antithetic variates work?**

- A. By using fewer paths
- B. By pairing each draw Z with −Z so that errors partly cancel
- C. By changing the volatility

> [!success]- Answer
> **B. By pairing each draw Z with −Z so that errors partly cancel** Negatively correlated pairs average out.

**3. A control variate has correlation 0.9 with the payoff. By how much does the variance fall?**

- A. 10 %
- B. About 81 %
- C. 90 %

> [!success]- Answer
> **B. About 81 %** The factor is 1 − ρ² = 0.19.

**4. What does a control variate need?**

- A. A payoff with a high price
- B. A quantity simulated alongside the payoff whose exact expectation is known
- C. A different random seed

> [!success]- Answer
> **B. A quantity simulated alongside the payoff whose exact expectation is known** The known mean anchors the correction.

**5. A simulation checks a knock-out barrier only once a day. Which way is the price biased?**

- A. Too high: touches between checks are missed
- B. Too low
- C. It is unbiased

> [!success]- Answer
> **A. Too high: touches between checks are missed** Missed knock-outs leave options alive that should be dead.

---

Up: [[Academy Index]] · Previous: [[AC Q4.8 Implied volatility and the smile|Implied volatility and the smile]] · Next: [[AC Q4.10 Futures, basis and perpetual funding|Futures, basis and perpetual funding]]
