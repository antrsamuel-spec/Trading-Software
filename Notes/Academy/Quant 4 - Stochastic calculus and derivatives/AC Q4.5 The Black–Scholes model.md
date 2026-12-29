---
tags: [academy, lesson]
lesson: q-black-scholes
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q4-05-black-scholes.lesson
---

# Q4.5 The Black–Scholes model

> **In plain words:** The hedging argument behind the Black–Scholes equation, the closed-form prices of European calls and puts, what each input does, and checking the formula against a risk-neutral Monte Carlo simulation.

Up: [[Academy Index]] · Previous: [[AC Q4.4 The binomial model and risk-neutral pricing|The binomial model and risk-neutral pricing]] · Next: [[AC Q4.6 The Greeks|The Greeks]]

| | |
|---|---|
| Path | Quant 4 · Stochastic calculus and derivatives · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q4.5 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.4 The binomial model and risk-neutral pricing|The binomial model and risk-neutral pricing]] and [[AC Q4.2 Itô's lemma and geometric Brownian motion|Itô's lemma and geometric Brownian motion]]

> [!abstract]- Words used here
> - **Volatility**: How much the price moves, in either direction.
> - **Strike**: The fixed price in an option.
> - **Expiry**: The moment at which an option ends.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.
> - **Premium**: The price paid for an option.

## What you will learn

1. The hedging argument
2. The formula
3. What each input does
4. Checking with Monte Carlo
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: The hedging argument

Assume the asset follows GBM (lesson [[AC Q4.2 Itô's lemma and geometric Brownian motion|Itô's lemma and geometric Brownian motion]]) and let $V(S, t)$ be an option's value. By Itô's lemma,

$$ dV = \left(\frac{\partial V}{\partial t} + \mu S\frac{\partial V}{\partial S} + \frac{1}{2}\sigma^2S^2\frac{\partial^2 V}{\partial S^2}\right)dt + \sigma S\frac{\partial V}{\partial S}\,dW $$

Now hold the option and short $\Delta = \partial V/\partial S$ units of the asset. The $dW$ terms cancel: over the next instant the portfolio is **riskless**. A riskless portfolio must earn the risk-free rate $r$, or there is an arbitrage. Writing that down gives the **Black–Scholes equation**:

$$ \frac{\partial V}{\partial t} + rS\frac{\partial V}{\partial S} + \frac{1}{2}\sigma^2S^2\frac{\partial^2 V}{\partial S^2} = rV $$

The real drift $\mu$ has disappeared, exactly as in the binomial tree (lesson [[AC Q4.4 The binomial model and risk-neutral pricing|The binomial model and risk-neutral pricing]]). The continuous version of replication is **continuous delta hedging**.

## Step 2: The formula

Solved with the payoff of a European call as the condition at expiry, the equation gives (Black, Scholes and Merton, 1973):

$$ C = S_0\,\Phi(d_1) - K e^{-rT}\,\Phi(d_2) \qquad P = K e^{-rT}\,\Phi(-d_2) - S_0\,\Phi(-d_1) $$

$$ d_1 = \frac{\ln(S_0/K) + \left(r + \tfrac{1}{2}\sigma^2\right)T}{\sigma\sqrt{T}} \qquad d_2 = d_1 - \sigma\sqrt{T} $$

$\Phi(d_2)$ is the risk-neutral probability that the call ends in the money, and $\Phi(d_1)$ is the call's delta.

The five inputs: spot $S_0$, strike $K$, time $T$ in years, rate $r$, and volatility $\sigma$. Four are observable; the fifth is the whole game (lesson [[AC Q4.8 Implied volatility and the smile|Implied volatility and the smile]]).

> [!example] Exercise: The Black–Scholes formula
> Write `bs_price(s, k, T, r, sigma, kind="call")` using the formula above. `NormalDist().cdf` gives $\Phi$.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_price(s, k, T, r, sigma, kind="call"):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_price(s, k, T, r, sigma, kind="call"):
>     N = NormalDist().cdf
>     d1 = (math.log(s / k) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
>     d2 = d1 - sigma * math.sqrt(T)
>     if kind == "call":
>         return s * N(d1) - k * math.exp(-r * T) * N(d2)
>     return k * math.exp(-r * T) * N(-d2) - s * N(-d1)
> ```

## Step 3: What each input does

| Input up | Call | Put | Why |
|---|---|---|---|
| Spot $S$ | up | down | Closer to / further from paying |
| Strike $K$ | down | up | Higher price to buy at |
| Volatility $\sigma$ | up | up | Payoffs are convex: big moves help, losses are capped |
| Time $T$ | up (usually) | up (usually) | More time for big moves |
| Rate $r$ | up | down | Strike is paid later, discounted more |

The volatility row is the key one. Option buyers are **long volatility**; option sellers are **short volatility**, collecting premium in exchange for exposure to large moves.

A useful rule of thumb for an at-the-money option with $r \approx 0$:

$$ C \approx P \approx 0.4\,S_0\,\sigma\sqrt{T} $$

Bitcoin at 50,000 with 60 % volatility, 30 days: $0.4 \times 50{,}000 \times 0.6 \times \sqrt{30/365} \approx 3{,}440$.

> [!question] Practice: Quick value of an at-the-money option
> In the app this gives a new task with new numbers each time.

## Step 4: Checking with Monte Carlo

The price is the discounted risk-neutral expectation of the payoff (lesson [[AC Q4.4 The binomial model and risk-neutral pricing|The binomial model and risk-neutral pricing]]). Under the risk-neutral measure the asset drifts at $r$, not $\mu$:

$$ C = e^{-rT}\,E^{\mathbb{Q}}\big[\max(S_T - K, 0)\big] \qquad S_T = S_0\,e^{(r - \sigma^2/2)T + \sigma\sqrt{T}Z} $$

Simulate, average, discount: the result must match the formula within its Monte Carlo error. This is how options without a formula are priced (lesson [[AC Q4.9 Monte Carlo pricing and variance reduction|Monte Carlo pricing and variance reduction]]).

> [!example] Exercise: A Monte Carlo price
> Write `mc_call(rng, s, k, T, r, sigma, n)`: simulate `n` risk-neutral terminal prices, and return `(price, standard_error)` of the discounted call payoff.
>
> Start from:
> ```python
> import numpy as np
>
> def mc_call(rng, s, k, T, r, sigma, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def mc_call(rng, s, k, T, r, sigma, n):
>     z = rng.standard_normal(n)
>     st = s * np.exp((r - 0.5 * sigma ** 2) * T + sigma * np.sqrt(T) * z)
>     pay = np.exp(-r * T) * np.maximum(st - k, 0.0)
>     return float(pay.mean()), float(pay.std(ddof=1) / np.sqrt(n))
> ```

> [!warning] Careful
> Black–Scholes assumes constant volatility, no jumps, continuous costless hedging and normal log returns. None holds in crypto. Traders use the formula anyway, as a **quoting convention**: they plug in whatever volatility makes the formula match the market price, and that volatility varies by strike and expiry (lesson [[AC Q4.8 Implied volatility and the smile|Implied volatility and the smile]]).

## Step 5: Putting it together

**Worked example.** An at-the-money call on a coin at 100, 30 days to expiry, volatility 80 %, zero interest. A useful rule of thumb is

$$ C \approx 0.4\,S\,\sigma\sqrt{T} = 0.4 \times 100 \times 0.8 \times \sqrt{30/365} = 9.17 $$

The exact formula with $r = 0$ gives $d_1 = \sigma\sqrt{T}/2 = 0.115$ and $C = S(2\Phi(d_1) - 1) = 9.13$. The rule follows from $\Phi(x) \approx 0.5 + 0.4x$ for small $x$. It shows at a glance that an at-the-money price grows in proportion to volatility and to the square root of time.

> [!example] Exercise: The at-the-money rule of thumb
> Write `bs_call(S, K, T, sigma)`: the Black–Scholes call price with zero interest. Write `atm_approx(S, T, sigma)`: $0.4\,S\sigma\sqrt{T}$. The check shows where the rule works and where it breaks.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_call(S, K, T, sigma):
>     raise NotImplementedError("Replace this line with your code")
>
> def atm_approx(S, T, sigma):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_call(S, K, T, sigma):
>     N = NormalDist().cdf
>     v = sigma * math.sqrt(T)
>     d1 = math.log(S / K) / v + v / 2
>     return S * N(d1) - K * N(d1 - v)
>
> def atm_approx(S, T, sigma):
>     return 0.4 * S * sigma * math.sqrt(T)
> ```

## Step 6: Work it by hand

1. Use the rule of thumb for $S = 100$, $\sigma = 80\%$, 30 days.
2. Volatility doubles. Roughly what happens to an at-the-money price?
3. Time to expiry is four times as long. What happens?
4. $S = 150$, $K = 100$, one day to expiry. Roughly what is the call worth?

> [!info] Solutions
> 1. $0.4 \times 100 \times 0.8 \times 0.2867 = 9.17$.
> 2. It roughly doubles.
> 3. It roughly doubles ($\sqrt{4} = 2$).
> 4. About 50, its intrinsic value: one day is far too short to fall 50.

## Check yourself

**1. Why does the asset's expected return μ not appear in the Black–Scholes formula?**

- A. Delta hedging removes the risk, so the hedged portfolio must earn the risk-free rate whatever μ is
- B. Because μ is assumed to be zero
- C. Because options are short-dated

> [!success]- Answer
> **A. Delta hedging removes the risk, so the hedged portfolio must earn the risk-free rate whatever μ is** The dW terms cancel in the hedged portfolio, and with them μ's role.

**2. What does Φ(d2) represent?**

- A. The real probability the call ends in the money
- B. The risk-neutral probability the call ends in the money
- C. The call's delta

> [!success]- Answer
> **B. The risk-neutral probability the call ends in the money** Φ(d1) is the delta; Φ(d2) is the risk-neutral exercise probability.

**3. Volatility rises. What happens to both call and put prices?**

- A. Both rise
- B. Calls rise, puts fall
- C. Both fall

> [!success]- Answer
> **A. Both rise** Convex payoffs benefit from bigger moves.

**4. Roughly what is a 1-year at-the-money call worth with S = 100, σ = 50 %, r = 0?**

- A. 50
- B. About 20
- C. About 5

> [!success]- Answer
> **B. About 20** 0.4 × 100 × 0.5 × 1 = 20.

**5. In a risk-neutral Monte Carlo pricer, what drift do the simulated prices use?**

- A. The historical return
- B. The risk-free rate r
- C. Zero, always

> [!success]- Answer
> **B. The risk-free rate r** Under Q the asset earns r.

---

Up: [[Academy Index]] · Previous: [[AC Q4.4 The binomial model and risk-neutral pricing|The binomial model and risk-neutral pricing]] · Next: [[AC Q4.6 The Greeks|The Greeks]]
