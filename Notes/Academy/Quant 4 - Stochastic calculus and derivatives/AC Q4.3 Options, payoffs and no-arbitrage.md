---
tags: [academy, lesson]
lesson: q-options
path: quant track
minutes: 22
source: frontend/src/academy/lessons/q4-03-options.lesson
---

# Q4.3 Options, payoffs and no-arbitrage

> **In plain words:** Calls and puts, payoff diagrams and combinations, put–call parity, bounds that any option price must respect, and the idea of pricing by replication rather than by forecasting.

Up: [[Academy Index]] · Previous: [[AC Q4.2 Itô's lemma and geometric Brownian motion|Itô's lemma and geometric Brownian motion]] · Next: [[AC Q4.4 The binomial model and risk-neutral pricing|The binomial model and risk-neutral pricing]]

| | |
|---|---|
| Path | Quant 4 · Stochastic calculus and derivatives · quant track, in order |
| Kind | General trading knowledge |
| Time | about 22 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q4.3 · about the Chart tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.2 Itô's lemma and geometric Brownian motion|Itô's lemma and geometric Brownian motion]]

> [!abstract]- Words used here
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Calls and puts
2. Payoffs and combinations
3. Put–call parity
4. No-arbitrage bounds
5. Pricing by replication, not forecasting
6. Check yourself (5 questions)

## Step 1: Calls and puts

An **option** gives the right, but not the obligation, to trade an asset at a fixed **strike** price $K$ on (or until) an **expiry** date $T$.

- A **call** is the right to buy. At expiry it pays $\max(S_T - K, 0)$.
- A **put** is the right to sell. At expiry it pays $\max(K - S_T, 0)$.

A **European** option can be exercised only at expiry, an **American** one at any time. Crypto options on the largest venue (Deribit) are European and cash-settled. The buyer pays a **premium**; the seller receives it and takes on the obligation.

The positioning lesson [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]] uses these options to estimate where dealers may hedge. This part explains the mathematics behind those estimates.

## Step 2: Payoffs and combinations

Payoffs add, so combinations build any shape:

| Position | Payoff at expiry | View |
|---|---|---|
| Long call | $\max(S-K, 0)$ | Up, with limited loss |
| Long put | $\max(K-S, 0)$ | Down, or protection |
| Straddle: call + put, same $K$ | $\lvert S - K \rvert$ | Large move, either way |
| Bull spread: long call $K_1$, short call $K_2 > K_1$ | capped between 0 and $K_2 - K_1$ | Moderately up |
| Covered call: asset + short call | capped above $K$ | Flat to slightly up |

> [!example] Exercise: Payoff functions
> Write `call_payoff(s, k)`, `put_payoff(s, k)` and `straddle_payoff(s, k)`, each working on a numpy array of terminal prices `s`. Then write `bull_spread(s, k1, k2)`: long a call at `k1`, short a call at `k2`.
>
> Start from:
> ```python
> import numpy as np
>
> def call_payoff(s, k):
>     raise NotImplementedError("Replace this line with your code")
>
> def put_payoff(s, k):
>     raise NotImplementedError("Replace this line with your code")
>
> def straddle_payoff(s, k):
>     raise NotImplementedError("Replace this line with your code")
>
> def bull_spread(s, k1, k2):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def call_payoff(s, k):
>     return np.maximum(np.asarray(s, dtype=float) - k, 0.0)
>
> def put_payoff(s, k):
>     return np.maximum(k - np.asarray(s, dtype=float), 0.0)
>
> def straddle_payoff(s, k):
>     return call_payoff(s, k) + put_payoff(s, k)
>
> def bull_spread(s, k1, k2):
>     return call_payoff(s, k1) - call_payoff(s, k2)
> ```

## Step 3: Put–call parity

Look at the last check: a long call plus a short put with the same strike pays $S_T - K$ in **every** state, the same as holding the asset and owing $K$. Two portfolios with identical payoffs must cost the same today, or someone earns a riskless profit (an **arbitrage**). With interest rate $r$ and no dividends:

$$ C - P = S_0 - K e^{-rT} $$

This holds whatever model you believe, with no assumption about volatility or the distribution of prices. It is the simplest example of the central idea of derivatives pricing.

> [!question] Practice: Put–call parity
> In the app this gives a new task with new numbers each time.

## Step 4: No-arbitrage bounds

The same reasoning limits any European call price:

$$ \max\!\left(S_0 - Ke^{-rT},\, 0\right) \le C \le S_0 $$

- It cannot be worth more than the asset: the asset always pays at least as much.
- It cannot be worth less than the asset minus the discounted strike, or you would buy the call, short the asset, and lock in a profit.

Prices that violate these bounds on a real exchange usually mean stale quotes, wide spreads or a mistake in the data, rarely free money.

## Step 5: Pricing by replication, not forecasting

The question "what is this option worth?" seems to need a forecast of the price. Derivatives theory avoids that: if a portfolio of the asset and cash can **replicate** the option's payoff, the option must cost what the portfolio costs. Nothing about expected returns enters. Lessons [[AC Q4.4 The binomial model and risk-neutral pricing|The binomial model and risk-neutral pricing]] and [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]] build that replicating portfolio. That is why the expected return $\mu$ of the asset does not appear in the Black–Scholes formula, a surprising and important result.

> [!example] Exercise: Put–call parity and arbitrage
> Write `parity_gap(call, put, s0, k, r, T)`: the amount by which $C - P$ exceeds $S_0 - Ke^{-rT}$. Then write `arbitrage_action(call, put, s0, k, r, T, cost)`: return `"buy call, sell put, short asset"` when the gap is below `-cost`, `"sell call, buy put, buy asset"` when it is above `cost`, and `"none"` otherwise.
>
> Start from:
> ```python
> import math
>
> def parity_gap(call, put, s0, k, r, T):
>     raise NotImplementedError("Replace this line with your code")
>
> def arbitrage_action(call, put, s0, k, r, T, cost):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def parity_gap(call, put, s0, k, r, T):
>     return (call - put) - (s0 - k * math.exp(-r * T))
>
> def arbitrage_action(call, put, s0, k, r, T, cost):
>     g = parity_gap(call, put, s0, k, r, T)
>     if g < -cost:
>         return "buy call, sell put, short asset"
>     if g > cost:
>         return "sell call, buy put, buy asset"
>     return "none"
> ```

## Check yourself

**1. A call with strike 100 expires with the price at 130. What does it pay?**

- A. 30
- B. 0
- C. 130

> [!success]- Answer
> **A. 30** max(130 − 100, 0).

**2. With r = 0, C = 12 and P = 7 for the same strike K = 100. What spot price does parity imply?**

- A. 100
- B. 105
- C. 95

> [!success]- Answer
> **B. 105** C − P = S − K, so S = 100 + 5.

**3. What does a long straddle profit from?**

- A. The price staying near the strike
- B. A large move in either direction
- C. Only a rise

> [!success]- Answer
> **B. A large move in either direction** It pays |S − K|.

**4. Which assumption does put–call parity need?**

- A. Prices follow geometric Brownian motion
- B. No arbitrage between portfolios with identical payoffs
- C. Volatility is constant

> [!success]- Answer
> **B. No arbitrage between portfolios with identical payoffs** It is model-free.

**5. Why does the asset's expected return not appear in the option price?**

- A. The option is priced by the cost of a portfolio that replicates it, not by forecasting
- B. Because the expected return is zero
- C. Because options are always fairly priced

> [!success]- Answer
> **A. The option is priced by the cost of a portfolio that replicates it, not by forecasting** Replication removes the need for a forecast.

---

Up: [[Academy Index]] · Previous: [[AC Q4.2 Itô's lemma and geometric Brownian motion|Itô's lemma and geometric Brownian motion]] · Next: [[AC Q4.4 The binomial model and risk-neutral pricing|The binomial model and risk-neutral pricing]]
