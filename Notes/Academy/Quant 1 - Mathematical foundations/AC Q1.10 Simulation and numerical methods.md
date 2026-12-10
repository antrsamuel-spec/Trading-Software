---
tags: [academy, lesson]
lesson: q-simulation
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q1-10-simulation.lesson
---

# Q1.10 Simulation and numerical methods

> **In plain words:** Pseudo-random numbers and seeds, Monte Carlo estimates and their error, simulating price paths, the bootstrap, and Newton's method for solving equations.

Up: [[Academy Index]] · Previous: [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]] · Next: [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]]

| | |
|---|---|
| Path | Quant 1 · Mathematical foundations · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q1.10 · about the Robustness tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]] and [[AC Q1.6 Calculus for finance|Calculus for finance]]

> [!abstract]- Words used here
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Random numbers on a computer
2. Monte Carlo
3. Simulating price paths
4. The bootstrap
5. Newton's method
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Random numbers on a computer

Computers produce **pseudo-random** numbers: a deterministic sequence that passes statistical tests for randomness. The sequence is fixed by a **seed**. The same seed gives the same numbers, which makes simulations reproducible, a rule this app follows everywhere (every robustness test takes the request's seed).

In numpy, create one generator and pass it around:

`rng = np.random.default_rng(42)` then `rng.normal(size=1000)`, `rng.integers(0, 10, 5)`, `rng.choice(data, size=n)`.

Avoid the old global functions (`np.random.seed`, `np.random.normal`): a generator object makes it clear which numbers belong to which experiment.

## Step 2: Monte Carlo

**Monte Carlo** estimates an expectation by averaging over simulated draws:

$$ E[g(X)] \approx \frac{1}{N}\sum_{i=1}^{N} g(X_i) $$

It works for anything you can simulate, however complicated: the probability that a strategy's drawdown exceeds 30 %, the value of a path-dependent option, the distribution of a portfolio's worst month.

Its error is a standard error (lesson [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]): $\operatorname{SD}(g(X))/\sqrt{N}$. Ten thousand paths give about 1 % of the spread; to gain one more correct digit you need **one hundred times** as many paths. Always report the Monte Carlo error with the estimate.

> [!example] Exercise: Monte Carlo and its error
> Write `mc_estimate(rng, n)`: estimate $\pi$ by drawing `n` points uniformly in the unit square and computing 4 times the share that lands inside the quarter circle $x^2 + y^2 \le 1$. Return `(estimate, standard_error)`, where the standard error is 4 times the standard deviation of the 0/1 "inside" indicator divided by $\sqrt{n}$.
>
> Start from:
> ```python
> import numpy as np
>
> def mc_estimate(rng, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def mc_estimate(rng, n):
>     x, y = rng.random(n), rng.random(n)
>     inside = (x * x + y * y <= 1).astype(float)
>     return float(4 * inside.mean()), float(4 * inside.std(ddof=1) / np.sqrt(n))
> ```

## Step 3: Simulating price paths

The standard model for a price in continuous time is **geometric Brownian motion** (Quant 4 derives it). Its exact simulation over steps of length $\Delta t$ is

$$ S_{t+\Delta t} = S_t \exp\!\left(\left(\mu - \tfrac{1}{2}\sigma^2\right)\Delta t + \sigma\sqrt{\Delta t}\,Z\right) \qquad Z \sim N(0, 1) $$

The $-\tfrac{1}{2}\sigma^2$ is volatility drag again: it makes the **expected** price grow at $\mu$, $E[S_T] = S_0 e^{\mu T}$, while the **typical** (median) price grows only at $\mu - \tfrac{1}{2}\sigma^2$. With high volatility, most paths end below the average path, which is pulled up by a few huge winners.

> [!example] Exercise: Price paths
> Write `gbm_paths(rng, s0, mu, sigma, years, steps, n)`: an array of shape `(n, steps + 1)` with `n` simulated paths, each starting at `s0` and taking `steps` equal steps over `years`. Build the log returns for all steps at once, use `np.cumsum` along each path, and `np.exp`.
>
> Start from:
> ```python
> import numpy as np
>
> def gbm_paths(rng, s0, mu, sigma, years, steps, n):
>     dt = years / steps
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def gbm_paths(rng, s0, mu, sigma, years, steps, n):
>     dt = years / steps
>     z = rng.standard_normal((n, steps))
>     logs = (mu - 0.5 * sigma ** 2) * dt + sigma * np.sqrt(dt) * z
>     paths = s0 * np.exp(np.cumsum(logs, axis=1))
>     return np.hstack([np.full((n, 1), float(s0)), paths])
> ```

## Step 4: The bootstrap

Often you have data but no model. The **bootstrap** simulates new samples by drawing from the data itself **with replacement**. To judge how much a backtest's Sharpe ratio could vary, resample its trades thousands of times and look at the spread of the results.

The bootstrap assumes the observations are independent. For returns with volatility clusters or trends, resample **blocks** of consecutive days instead of single days. The app's robustness lab (lesson [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]) uses both ideas.

## Step 5: Newton's method

Many quantities are defined by an equation that cannot be solved by hand: the implied volatility that makes a model price equal a market price, the growth rate of a series of cash flows. **Newton's method** finds a root of $f(x) = 0$ by following the tangent:

$$ x_{k+1} = x_k - \frac{f(x_k)}{f'(x_k)} $$

Near the root it converges very fast: the number of correct digits roughly **doubles** at each step. Far from the root it can jump away, so practical code limits the steps and checks progress. Quant 4 uses it to compute implied volatilities.

> [!example] Exercise: Newton's method
> Write `newton(f, df, x0, tol=1e-12, max_steps=50)`: repeat the Newton step from `x0` until the step is smaller than `tol`, and return the root. Raise `ValueError` if it has not converged after `max_steps`, or if the tangent is flat (`df(x) == 0`).
>
> Start from:
> ```python
> def newton(f, df, x0, tol=1e-12, max_steps=50):
>     x = x0
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def newton(f, df, x0, tol=1e-12, max_steps=50):
>     x = x0
>     for _ in range(max_steps):
>         slope = df(x)
>         if slope == 0:
>             raise ValueError("flat tangent: Newton's method cannot continue")
>         step = f(x) / slope
>         x -= step
>         if abs(step) < tol:
>             return x
>     raise ValueError("Newton's method did not converge")
> ```

## Step 6: Putting it together

**Worked example.** A Monte Carlo estimate with 10,000 paths has a standard error of 0.02. You need 0.005. The error falls like $1/\sqrt{N}$, so a quarter of the error needs $4^2 = 16$ times the paths: 160,000.

Variance reduction can be cheaper than more paths. **Antithetic variates** pair every draw $Z$ with $-Z$. For a payoff that rises with $Z$, the two results are negatively correlated, so their average varies less. It costs nothing. How much it helps depends on the payoff: for $e^{Z}$ the error falls by about 20 %, for a nearly linear payoff by far more (Quant 4 uses it for option pricing).

> [!example] Exercise: Antithetic variates
> Write `plain_mc(rng, n)` and `antithetic_mc(rng, n)`, each estimating $E[e^{Z}]$ for standard normal $Z$ (true value $e^{0.5}$) with `n` evaluations in total. The antithetic version draws `n // 2` values and averages $(e^{Z} + e^{-Z})/2$. Each returns `(estimate, standard_error)`, where the antithetic standard error is the standard deviation of the pair averages divided by $\sqrt{n/2}$.
>
> Start from:
> ```python
> import numpy as np
>
> def plain_mc(rng, n):
>     raise NotImplementedError("Replace this line with your code")
>
> def antithetic_mc(rng, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def plain_mc(rng, n):
>     x = np.exp(rng.standard_normal(n))
>     return float(x.mean()), float(x.std(ddof=1) / np.sqrt(n))
>
> def antithetic_mc(rng, n):
>     z = rng.standard_normal(n // 2)
>     pairs = 0.5 * (np.exp(z) + np.exp(-z))
>     return float(pairs.mean()), float(pairs.std(ddof=1) / np.sqrt(n // 2))
> ```

## Step 7: Work it by hand

1. 10,000 paths give a standard error of 0.02. How many paths for 0.005?
2. Use Newton's method on $f(x) = x^2 - 2$ from $x_0 = 1$. What are $x_1$ and $x_2$?
3. GBM with $S_0 = 100$, $\mu = 10\%$, $\sigma = 50\%$. What is the median price after one year?
4. Why does the bootstrap draw **with** replacement?

> [!info] Solutions
> 1. $10{,}000 \times 16 = 160{,}000$.
> 2. $x_{n+1} = x_n - (x_n^2 - 2)/(2x_n)$: $x_1 = 1.5$, $x_2 = 1.5 - 0.25/3 = 1.4167$. ($\sqrt{2} = 1.4142$.)
> 3. $100\,e^{(0.1 - 0.125)} = 100\,e^{-0.025} = 97.5$. The median falls although the mean rises.
> 4. Without replacement, every resample of the full size would be the original sample reordered, and every statistic would come out the same.

## Check yourself

**1. A Monte Carlo estimate with 10,000 paths has a standard error of 0.02. About how many paths are needed for 0.002?**

- A. 100,000
- B. 1,000,000
- C. 20,000

> [!success]- Answer
> **B. 1,000,000** The error falls with √N: ten times smaller needs a hundred times as many paths.

**2. Why fix the seed of a random number generator in research code?**

- A. So that the same run gives the same numbers and results can be reproduced
- B. So that the numbers are more random
- C. So that the simulation runs faster

> [!success]- Answer
> **A. So that the same run gives the same numbers and results can be reproduced** A seed makes a pseudo-random sequence repeatable.

**3. Under geometric Brownian motion with high volatility, how does the median final price compare with the mean?**

- A. They are equal
- B. The median is lower: it grows at μ − σ²/2 while the mean grows at μ
- C. The median is higher

> [!success]- Answer
> **B. The median is lower: it grows at μ − σ²/2 while the mean grows at μ** A few very large paths pull the mean up; the typical path suffers volatility drag.

**4. What does the bootstrap draw from?**

- A. A normal distribution fitted to the data
- B. The observed data itself, with replacement
- C. New market data downloaded each time

> [!success]- Answer
> **B. The observed data itself, with replacement** It resamples the data, so it needs no distribution assumption, only independence (or blocks).

**5. Close to the root, how fast does Newton's method converge?**

- A. One more correct digit per step
- B. The number of correct digits roughly doubles per step
- C. It never converges exactly

> [!success]- Answer
> **B. The number of correct digits roughly doubles per step** Newton's method converges quadratically near a simple root.

---

Up: [[Academy Index]] · Previous: [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]] · Next: [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]]
