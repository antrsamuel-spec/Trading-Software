---
tags: [academy, lesson]
lesson: q-binomial
path: quant track
minutes: 24
source: frontend/src/academy/lessons/q4-04-binomial.lesson
---

# Q4.4 The binomial model and risk-neutral pricing

> **In plain words:** Pricing an option by replicating it in a one-step world, risk-neutral probabilities and why they are not real probabilities, multi-step trees, and early exercise of American options.

Up: [[Academy Index]] · Previous: [[AC Q4.3 Options, payoffs and no-arbitrage|Options, payoffs and no-arbitrage]] · Next: [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]]

| | |
|---|---|
| Path | Quant 4 · Stochastic calculus and derivatives · quant track, in order |
| Kind | General trading knowledge |
| Time | about 24 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q4.4 · about the Chart tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.3 Options, payoffs and no-arbitrage|Options, payoffs and no-arbitrage]]

> [!abstract]- Words used here
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. One step, two outcomes
2. Risk-neutral probabilities
3. Many steps: the CRR tree
4. American options
5. Check yourself (5 questions)

## Step 1: One step, two outcomes

Take the simplest possible world: the asset is worth $S$ today and, one period later, either $uS$ (up) or $dS$ (down). An option pays $V_u$ or $V_d$. Cash grows by $e^{r\Delta t}$.

Build a portfolio of $\Delta$ units of the asset and $B$ in cash that pays the same as the option in both states:

$$ \Delta\,uS + B e^{r\Delta t} = V_u \qquad \Delta\,dS + B e^{r\Delta t} = V_d $$

Two equations, two unknowns:

$$ \Delta = \frac{V_u - V_d}{(u - d)S} $$

The option must cost what the portfolio costs, $\Delta S + B$, or there is an arbitrage. Nobody needed the probability of an up move.

## Step 2: Risk-neutral probabilities

Rearranging the price gives a neat form:

$$ V = e^{-r\Delta t}\left(q\,V_u + (1 - q)\,V_d\right) \qquad q = \frac{e^{r\Delta t} - d}{u - d} $$

It looks like a discounted expected payoff with probability $q$ of going up. But $q$ is **not** the real probability. It is the probability under which the asset itself earns exactly the risk-free rate, the **risk-neutral** measure. Real-world probabilities and risk preferences are already contained in today's price $S$, so they cancel out.

This is the most important idea of derivatives pricing: price = discounted expectation of the payoff **under the risk-neutral measure**. It never says anything about what will actually happen.

> [!question] Practice: Risk-neutral probability in a one-step tree
> In the app this gives a new task with new numbers each time.

## Step 3: Many steps: the CRR tree

Chain the step $n$ times. Cox, Ross and Rubinstein (1979) chose

$$ u = e^{\sigma\sqrt{\Delta t}} \qquad d = 1/u $$

so that the tree's volatility matches $\sigma$. Price backwards: at expiry the value is the payoff; at each earlier node it is the discounted risk-neutral average of the two nodes after it. As $n$ grows, the price converges to the Black–Scholes price (lesson [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]]).

## Step 4: American options

An American option can be exercised early. At each node of the tree, its value is the larger of continuing and exercising now:

$$ V = \max\!\big(\text{payoff now},\; e^{-r\Delta t}(qV_u + (1-q)V_d)\big) $$

An American call on an asset with no income is never worth exercising early, so it costs the same as the European one. An American put can be: with high rates and a deep in-the-money put, getting the strike now beats waiting.

> [!example] Exercise: A binomial tree pricer
> Write `crr_price(s0, k, r, sigma, T, n, kind="call", american=False)`: build the CRR tree with `n` steps, start from the payoffs at expiry, step backwards with the risk-neutral average, and, if `american`, take the maximum with immediate exercise at every node. Return today's value. Use numpy arrays for each layer of nodes: at step `i` the prices are `s0 * u ** (i - 2 * j)` for `j = 0..i`.
>
> Start from:
> ```python
> import numpy as np
>
> def crr_price(s0, k, r, sigma, T, n, kind="call", american=False):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def crr_price(s0, k, r, sigma, T, n, kind="call", american=False):
>     dt = T / n
>     u = np.exp(sigma * np.sqrt(dt))
>     d = 1 / u
>     q = (np.exp(r * dt) - d) / (u - d)
>     disc = np.exp(-r * dt)
>     pay = (lambda s: np.maximum(s - k, 0.0)) if kind == "call" else (lambda s: np.maximum(k - s, 0.0))
>     v = pay(s0 * u ** (n - 2 * np.arange(n + 1)))
>     for i in range(n - 1, -1, -1):
>         v = disc * (q * v[:-1] + (1 - q) * v[1:])
>         if american:
>             v = np.maximum(v, pay(s0 * u ** (i - 2 * np.arange(i + 1))))
>     return float(v[0])
> ```

> [!warning] Careful
> A risk-neutral probability of 70 % that bitcoin ends above a strike does not mean the market "expects" a 70 % chance. Risk-neutral probabilities mix real probabilities with the price of risk: protection against crashes is expensive, so crash states get more risk-neutral weight than real-world weight.

## Check yourself

**1. In a one-step model, why does the real probability of an up move not affect the option price?**

- A. The option is replicated exactly by the asset and cash; their prices already reflect real probabilities
- B. Because it is always 50 %
- C. Because options ignore risk

> [!success]- Answer
> **A. The option is replicated exactly by the asset and cash; their prices already reflect real probabilities** Replication pins down the price without probabilities.

**2. u = 1.2, d = 0.8, r = 0. What is the risk-neutral up probability?**

- A. 0.6
- B. 0.5
- C. 0.4

> [!success]- Answer
> **B. 0.5** q = (1 − 0.8) / (1.2 − 0.8) = 0.5.

**3. Under the risk-neutral measure, what return does the asset earn on average?**

- A. Its real expected return
- B. The risk-free rate
- C. Zero

> [!success]- Answer
> **B. The risk-free rate** That is what defines the measure.

**4. When is an American call on an asset without income exercised early?**

- A. When it is deep in the money
- B. Never; it is worth the same as the European call
- C. At half the time to expiry

> [!success]- Answer
> **B. Never; it is worth the same as the European call** Waiting keeps the option's time value and delays paying the strike.

**5. A binomial tree's price converges to which value as the steps increase?**

- A. The intrinsic value
- B. The Black–Scholes price
- C. Zero

> [!success]- Answer
> **B. The Black–Scholes price** The CRR tree converges to the continuous-time model.

---

Up: [[Academy Index]] · Previous: [[AC Q4.3 Options, payoffs and no-arbitrage|Options, payoffs and no-arbitrage]] · Next: [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]]
