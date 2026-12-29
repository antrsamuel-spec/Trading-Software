---
tags: [academy, lesson]
lesson: q-brownian
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q4-01-brownian.lesson
---

# Q4.1 Brownian motion

> **In plain words:** The random walk in continuous time, the defining properties of Brownian motion, the square-root scaling of its moves, quadratic variation, and why its paths have no slope anywhere.

Up: [[Academy Index]] · Previous: [[AC Q3.10 Intraday data, realised volatility and seasonality|Intraday data, realised volatility and seasonality]] · Next: [[AC Q4.2 Itô's lemma and geometric Brownian motion|Itô's lemma and geometric Brownian motion]]

| | |
|---|---|
| Path | Quant 4 · Stochastic calculus and derivatives · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q4.1 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]] and [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]

> [!abstract]- Words used here
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.

## What you will learn

1. From random walk to continuous time
2. The definition
3. Simulating it
4. Quadratic variation
5. Nowhere smooth
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: From random walk to continuous time

A random walk takes a step of $\pm 1$ every unit of time (lesson [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]). Now make the steps smaller and more frequent: steps of size $\sqrt{\Delta t}$ every $\Delta t$. As $\Delta t \to 0$, the walk converges to a continuous random path, **Brownian motion** $W_t$ (also called a Wiener process).

The step size $\sqrt{\Delta t}$, not $\Delta t$, is the key. With $n = T/\Delta t$ steps, the variance at time $T$ is $n \cdot \Delta t = T$: finite and non-zero. Steps proportional to $\Delta t$ would make the walk vanish; larger steps would make it explode.

## Step 2: The definition

A standard Brownian motion has four properties:

1. $W_0 = 0$.
2. **Independent increments:** moves over non-overlapping intervals are independent.
3. **Normal increments:** $W_t - W_s \sim N(0,\; t - s)$ for $s < t$.
4. **Continuous paths:** no jumps.

So the move over a time $\Delta t$ has standard deviation $\sqrt{\Delta t}$. That is the square-root-of-time rule from lesson [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]], now built into the model.

## Step 3: Simulating it

Following the definition, add up independent normal steps with variance $\Delta t$:

$$ W_{t_k} = \sum_{i=1}^{k} \sqrt{\Delta t}\,Z_i \qquad Z_i \sim N(0, 1) $$

> [!example] Exercise: Simulating Brownian paths
> Write `brownian_paths(rng, n_paths, steps, T)`: an array of shape `(n_paths, steps + 1)` starting at 0, with `steps` independent normal increments of variance `T / steps` along each path.
>
> Start from:
> ```python
> import numpy as np
>
> def brownian_paths(rng, n_paths, steps, T):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def brownian_paths(rng, n_paths, steps, T):
>     dt = T / steps
>     inc = rng.standard_normal((n_paths, steps)) * np.sqrt(dt)
>     return np.concatenate([np.zeros((n_paths, 1)), np.cumsum(inc, axis=1)], axis=1)
> ```

## Step 4: Quadratic variation

Add up the **squared** increments of a path over $[0, T]$, with ever finer steps:

$$ [W]_T = \lim_{\Delta t \to 0}\sum_{i}\left(W_{t_{i+1}} - W_{t_i}\right)^2 = T $$

The limit is not random: every path gives exactly $T$. Each squared step has mean $\Delta t$, and there are $T/\Delta t$ of them; their randomness averages out.

For an ordinary smooth function, the same sum goes to **zero**: each step is of size $\Delta t$, squared $\Delta t^2$. Brownian motion is fundamentally rougher. This one fact is the source of the extra term in Itô's lemma (lesson [[AC Q4.2 Itô's lemma and geometric Brownian motion|Itô's lemma and geometric Brownian motion]]), and in practice it is the realised variance of lesson [[AC Q3.10 Intraday data, realised volatility and seasonality|Intraday data, realised volatility and seasonality]]: summing squared returns measures volatility.

> [!example] Exercise: Quadratic variation
> Write `quadratic_variation(path)`: the sum of squared differences of one path. The check shows that it converges to $T$ for Brownian motion, while the **total variation** (sum of absolute differences) grows without bound.
>
> Start from:
> ```python
> import numpy as np
>
> def quadratic_variation(path):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def quadratic_variation(path):
>     return float((np.diff(np.asarray(path, dtype=float)) ** 2).sum())
> ```

## Step 5: Nowhere smooth

Over a small interval, the typical move is $\sqrt{\Delta t}$, so the slope $\Delta W / \Delta t \sim 1/\sqrt{\Delta t}$ explodes as $\Delta t \to 0$. Brownian paths are continuous but have no derivative at any point. That is why ordinary calculus fails for them and stochastic calculus exists: you cannot write $dW/dt$, only $dW$, the increment, with $(dW)^2 = dt$.

> [!info] Is a price really Brownian?
> Real prices have jumps (liquidations, news), clustered volatility (lesson [[AC Q3.6 GARCH volatility models|GARCH volatility models]]) and fat tails (lesson [[AC Q1.3 Random variables and distributions|Random variables and distributions]]). Brownian motion is the starting point because it makes the mathematics tractable and because, over many small independent trades, sums tend towards normal (the central limit theorem). Extensions add jumps (Merton) or random volatility (Heston).

## Step 6: Putting it together

**Worked example.** A standard Brownian motion starts at 0. How likely is it to be above 1 at time 1? $W_1 \sim N(0, 1)$, so $P(W_1 > 1) = 1 - \Phi(1) = 15.9\%$.

How likely is it to **touch** 1 at some point before time 1? By the reflection principle (every path that touches 1 and ends below has a mirror image that ends above), it is exactly twice that: **31.7 %**.

For a trader: a stop or a take-profit level is touched about twice as often as the price ends the period beyond it. A simulation that checks only at the end of each bar, or at too few points, will understate how often levels are hit.

> [!example] Exercise: Touching a level
> Write `touch_prob(rng, a, n_steps, reps)`: simulate `reps` Brownian paths on $[0, 1]$ with `n_steps` steps each and return the share whose maximum reaches `a`. Write `reflection(a)`: $2(1 - \Phi(a))$.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def touch_prob(rng, a, n_steps, reps):
>     raise NotImplementedError("Replace this line with your code")
>
> def reflection(a):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def touch_prob(rng, a, n_steps, reps):
>     paths = np.cumsum(rng.standard_normal((reps, n_steps)) * np.sqrt(1 / n_steps), axis=1)
>     return float((paths.max(axis=1) >= a).mean())
>
> def reflection(a):
>     return 2 * (1 - NormalDist().cdf(a))
> ```

## Step 7: Work it by hand

1. What is the standard deviation of $W_4$?
2. What is $P(W_1 > 1)$?
3. What is the probability that $W$ touches 1 before time 1?
4. What is the quadratic variation of $W$ over $[0, 3]$?

> [!info] Solutions
> 1. $\sqrt{4} = 2$.
> 2. $1 - \Phi(1) = 15.9\%$.
> 3. $2 \times 15.9\% = 31.7\%$.
> 4. 3: quadratic variation equals elapsed time.

## Check yourself

**1. Brownian motion has variance t at time t. What is the standard deviation of its move over 4 time units?**

- A. 4
- B. 2
- C. 16

> [!success]- Answer
> **B. 2** The standard deviation is √4 = 2.

**2. Why are the random-walk steps scaled by √Δt rather than Δt?**

- A. So the variance at a fixed time stays finite and non-zero as the steps get smaller
- B. Because Δt is too small
- C. To make the paths smooth

> [!success]- Answer
> **A. So the variance at a fixed time stays finite and non-zero as the steps get smaller** n steps of variance Δt add up to T.

**3. What is the quadratic variation of a standard Brownian motion over [0, T]?**

- A. 0
- B. T
- C. Infinite

> [!success]- Answer
> **B. T** Every path gives exactly T in the limit.

**4. What is the quadratic variation of a smooth, differentiable function?**

- A. 0
- B. T
- C. 1

> [!success]- Answer
> **A. 0** Steps of size Δt squared vanish faster than their number grows.

**5. Which property does Brownian motion NOT have?**

- A. Continuous paths
- B. Independent increments
- C. A derivative (slope) at each point

> [!success]- Answer
> **C. A derivative (slope) at each point** Its paths are nowhere differentiable.

---

Up: [[Academy Index]] · Previous: [[AC Q3.10 Intraday data, realised volatility and seasonality|Intraday data, realised volatility and seasonality]] · Next: [[AC Q4.2 Itô's lemma and geometric Brownian motion|Itô's lemma and geometric Brownian motion]]
