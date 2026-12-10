---
tags: [academy, lesson]
lesson: q-ito
path: quant track
minutes: 24
source: frontend/src/academy/lessons/q4-02-ito.lesson
---

# Q4.2 Itô's lemma and geometric Brownian motion

> **In plain words:** Stochastic differential equations, Itô's lemma and where its extra term comes from, solving geometric Brownian motion, why the median price grows more slowly than the mean, and simulating with the Euler scheme.

Up: [[Academy Index]] · Previous: [[AC Q4.1 Brownian motion|Brownian motion]] · Next: [[AC Q4.3 Options, payoffs and no-arbitrage|Options, payoffs and no-arbitrage]]

| | |
|---|---|
| Path | Quant 4 · Stochastic calculus and derivatives · quant track, in order |
| Kind | General trading knowledge |
| Time | about 24 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q4.2 · about the Chart tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.1 Brownian motion|Brownian motion]] and [[AC Q1.6 Calculus for finance|Calculus for finance]]

> [!abstract]- Words used here
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Stochastic differential equations
2. Itô's lemma
3. Solving GBM
4. Simulating an SDE: the Euler scheme
5. Check yourself (5 questions)

## Step 1: Stochastic differential equations

A **stochastic differential equation** (SDE) describes how a quantity changes over a tiny interval as a drift plus a random shock:

$$ dX_t = a(X_t, t)\,dt + b(X_t, t)\,dW_t $$

The standard model for a price is **geometric Brownian motion** (GBM): the return over $dt$ has mean $\mu\,dt$ and standard deviation $\sigma\sqrt{dt}$:

$$ \frac{dS_t}{S_t} = \mu\,dt + \sigma\,dW_t $$

To work with such equations, you need to know how a function of $X_t$, such as $\ln S_t$ or an option's value, changes. Ordinary calculus gives the wrong answer.

## Step 2: Itô's lemma

Expand $f(X_t)$ with a Taylor series (lesson [[AC Q1.6 Calculus for finance|Calculus for finance]]) to second order:

$$ df = f'(X)\,dX + \tfrac{1}{2}f''(X)\,(dX)^2 + \dots $$

In ordinary calculus, $(dX)^2$ is negligible. Here it is not: from lesson [[AC Q4.1 Brownian motion|Brownian motion]], $(dW)^2 = dt$, while $dt\,dW$ and $(dt)^2$ vanish. So $(dX)^2 = b^2\,dt$, and **Itô's lemma** for $f(X_t, t)$ reads

$$ df = \left(\frac{\partial f}{\partial t} + a\frac{\partial f}{\partial x} + \frac{1}{2}b^2\frac{\partial^2 f}{\partial x^2}\right)dt + b\frac{\partial f}{\partial x}\,dW_t $$

The term $\tfrac{1}{2}b^2 f''$ is the whole difference from ordinary calculus. It is why convex payoffs gain from volatility, and it is the gamma term of the Black–Scholes equation (lesson [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]]).

## Step 3: Solving GBM

Apply Itô to $f(S) = \ln S$, with $f' = 1/S$, $f'' = -1/S^2$, $a = \mu S$, $b = \sigma S$:

$$ d\ln S_t = \left(\mu - \tfrac{1}{2}\sigma^2\right)dt + \sigma\,dW_t $$

The right side has constant coefficients, so it integrates directly:

$$ S_T = S_0 \exp\!\left(\left(\mu - \tfrac{1}{2}\sigma^2\right)T + \sigma W_T\right) $$

The log price is normal, so the price is **lognormal**. The $-\tfrac{1}{2}\sigma^2$ is the volatility drag of lesson [[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]], now derived rather than observed:

- The **mean** price grows at $\mu$: $E[S_T] = S_0 e^{\mu T}$.
- The **median** price grows at $\mu - \tfrac{1}{2}\sigma^2$: $\operatorname{median}(S_T) = S_0 e^{(\mu - \sigma^2/2)T}$.

With $\mu = 20\%$ and $\sigma = 80\%$ (a volatile coin), the median grows at $0.2 - 0.32 = -12\%$ a year, while the mean grows at +20 %. Most holders lose; a few gain enormously.

> [!question] Practice: Median growth under geometric Brownian motion
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Mean against median
> Write `gbm_terminal(rng, s0, mu, sigma, T, n)`: `n` exact draws of $S_T$ using the solution above. Then write `gbm_mean_median(s0, mu, sigma, T)` returning the theoretical `(mean, median)`.
>
> Start from:
> ```python
> import numpy as np
>
> def gbm_terminal(rng, s0, mu, sigma, T, n):
>     raise NotImplementedError("Replace this line with your code")
>
> def gbm_mean_median(s0, mu, sigma, T):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def gbm_terminal(rng, s0, mu, sigma, T, n):
>     z = rng.standard_normal(n)
>     return s0 * np.exp((mu - 0.5 * sigma ** 2) * T + sigma * np.sqrt(T) * z)
>
> def gbm_mean_median(s0, mu, sigma, T):
>     return s0 * np.exp(mu * T), s0 * np.exp((mu - 0.5 * sigma ** 2) * T)
> ```

## Step 4: Simulating an SDE: the Euler scheme

Most SDEs have no closed-form solution. The **Euler–Maruyama** scheme steps forward with the SDE itself:

$$ X_{t+\Delta t} = X_t + a(X_t, t)\,\Delta t + b(X_t, t)\sqrt{\Delta t}\,Z $$

It is biased for finite $\Delta t$, and the bias shrinks as the steps get smaller. For GBM you can compare it with the exact solution. For models like Heston (random volatility) or mean-reverting rates, Euler or a refinement is often all you have.

> [!example] Exercise: Euler against the exact solution
> Write `euler_gbm(rng, s0, mu, sigma, T, steps, n)`: simulate `n` paths with the Euler scheme $S \leftarrow S(1 + \mu\Delta t + \sigma\sqrt{\Delta t}Z)$ and return the `n` final values. The check compares the distribution of $\ln S_T$ with the exact one.
>
> Start from:
> ```python
> import numpy as np
>
> def euler_gbm(rng, s0, mu, sigma, T, steps, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def euler_gbm(rng, s0, mu, sigma, T, steps, n):
>     dt = T / steps
>     s = np.full(n, float(s0))
>     for _ in range(steps):
>         s = s * (1 + mu * dt + sigma * np.sqrt(dt) * rng.standard_normal(n))
>     return s
> ```

## Check yourself

**1. What does Itô's lemma add compared with the ordinary chain rule?**

- A. A term in dW²
- B. A term ½ b² f'' dt, coming from (dW)² = dt
- C. Nothing

> [!success]- Answer
> **B. A term ½ b² f'' dt, coming from (dW)² = dt** The second-order term survives because Brownian motion is rough.

**2. Under GBM with μ = 10 % and σ = 60 %, at what rate does the median price grow?**

- A. 10 %
- B. −8 %
- C. 4 %

> [!success]- Answer
> **B. −8 %** μ − σ²/2 = 0.10 − 0.18.

**3. Under GBM, how is the price at time T distributed?**

- A. Lognormally
- B. Normally
- C. Uniformly

> [!success]- Answer
> **A. Lognormally** ln S_T is normal.

**4. Why does a volatile asset with positive expected return often leave most holders with a loss?**

- A. The expected return is wrong
- B. The mean is pulled up by a few huge winners, while the median grows at μ − σ²/2
- C. Volatility lowers the mean

> [!success]- Answer
> **B. The mean is pulled up by a few huge winners, while the median grows at μ − σ²/2** Mean and median differ for lognormal outcomes.

**5. How does the Euler scheme's error change as the step size shrinks?**

- A. It grows
- B. It shrinks
- C. It stays the same

> [!success]- Answer
> **B. It shrinks** Euler is biased for finite Δt and converges as Δt → 0.

---

Up: [[Academy Index]] · Previous: [[AC Q4.1 Brownian motion|Brownian motion]] · Next: [[AC Q4.3 Options, payoffs and no-arbitrage|Options, payoffs and no-arbitrage]]
