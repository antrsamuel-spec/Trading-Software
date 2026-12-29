---
tags: [academy, lesson]
lesson: q-delta-hedging
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q4-07-delta-hedging.lesson
---

# Q4.7 Delta hedging in practice

> **In plain words:** Hedging an option position step by step, the error from hedging only at discrete times, why the profit of a hedged option depends on realised against implied volatility, and what costs and jumps do to it.

Up: [[Academy Index]] · Previous: [[AC Q4.6 The Greeks|The Greeks]] · Next: [[AC Q4.8 Implied volatility and the smile|Implied volatility and the smile]]

| | |
|---|---|
| Path | Quant 4 · Stochastic calculus and derivatives · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q4.7 · about the Chart window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.6 The Greeks|The Greeks]] and [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Volatility**: How much the price moves, in either direction.
> - **Strike**: The fixed price in an option.
> - **Expiry**: The moment at which an option ends.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.
> - **Premium**: The price paid for an option.

## What you will learn

1. Hedging an option you sold
2. The hedging error
3. Realised against implied volatility
4. Costs, jumps and reality
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Hedging an option you sold

You sell a call and want no exposure to the direction of the price. Hold $\Delta$ units of the asset against it (lesson [[AC Q4.6 The Greeks|The Greeks]]), and adjust as the price and the delta move. In the Black–Scholes world, with continuous hedging, the premium you received pays exactly for the hedging, and the final profit is zero whatever path the price takes.

In practice you hedge at discrete times: every hour, every day, or when delta has drifted by a set amount. Between adjustments the hedge is imperfect, and the result is no longer exactly zero.

> [!question] Practice: Coins needed to delta-hedge
> In the app this gives a new task with new numbers each time.

## Step 2: The hedging error

With $N$ rebalances, the hedging error is random with mean about zero and standard deviation shrinking like $1/\sqrt{N}$: four times as many rebalances halve it (Derman and Kamal). More frequent hedging costs more in fees and spread, so there is a real trade-off between hedging error and trading cost.

> [!example] Exercise: Discrete delta hedging
> Write `hedged_pnl(rng, s0, k, T, sigma, steps, n)`: simulate `n` paths of GBM with zero rates, drift zero and volatility `sigma` over `steps` equal steps. On each path, sell one call at its Black–Scholes price, hold $\Delta$ units of the asset (rebalanced at each step start), and at expiry pay the call's payoff. Return the array of final profits. A helper `bs_call_delta(s, k, T, sigma)` that works on arrays is given.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
> N = np.vectorize(NormalDist().cdf)
>
> def bs_call_delta(s, k, T, sigma):
>     d1 = (np.log(s / k) + 0.5 * sigma ** 2 * T) / (sigma * np.sqrt(T))
>     return N(d1), d1
>
> def hedged_pnl(rng, s0, k, T, sigma, steps, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
> N = np.vectorize(NormalDist().cdf)
>
> def bs_call_delta(s, k, T, sigma):
>     d1 = (np.log(s / k) + 0.5 * sigma ** 2 * T) / (sigma * np.sqrt(T))
>     return N(d1), d1
>
> def hedged_pnl(rng, s0, k, T, sigma, steps, n):
>     dt = T / steps
>     delta0, d1 = bs_call_delta(np.array([s0]), k, T, sigma)
>     premium = float(s0 * delta0[0] - k * N(d1 - sigma * np.sqrt(T))[0])
>     s = np.full(n, float(s0))
>     pnl = np.full(n, premium)
>     for i in range(steps):
>         delta, _ = bs_call_delta(s, k, T - i * dt, sigma)
>         s_new = s * np.exp(-0.5 * sigma ** 2 * dt + sigma * np.sqrt(dt) * rng.standard_normal(n))
>         pnl += delta * (s_new - s)
>         s = s_new
>     return pnl - np.maximum(s - k, 0.0)
> ```

## Step 3: Realised against implied volatility

Now suppose you hedge using the volatility at which you sold the option, $\sigma_i$ (the implied volatility), but the market actually moves with a different volatility $\sigma_r$ (realised). Each small interval adds to the profit of a **long**, delta-hedged option:

$$ d\text{P\&L} \approx \tfrac{1}{2}\,\Gamma\,S^2\left(\sigma_r^2 - \sigma_i^2\right)dt $$

So a delta-hedged option is a bet on volatility, not on direction:

- Bought at $\sigma_i$, realised $\sigma_r > \sigma_i$: profit.
- Sold at $\sigma_i$, realised $\sigma_r < \sigma_i$: profit, collected as theta.

The profit also depends on **where** the volatility happens: it is weighted by $\Gamma S^2$, so moves near the strike close to expiry count most. Two paths with the same realised volatility can give different results.

Option sellers earn, on average, a **variance risk premium**: implied volatility has historically been above subsequently realised volatility most of the time, in stocks and in crypto. The premium is compensation for occasional large losses when realised volatility explodes.

> [!example] Exercise: The volatility bet
> Write `gamma_pnl(gamma, s, sigma_real, sigma_impl, dt)`: the approximate profit of a long hedged option over one interval, $\tfrac{1}{2}\Gamma S^2(\sigma_r^2 - \sigma_i^2)\Delta t$. Then write `breakeven_move(sigma_impl, dt)`: the absolute return over `dt` at which a long hedged option breaks even, $\sigma_i\sqrt{\Delta t}$.
>
> Start from:
> ```python
> import math
>
> def gamma_pnl(gamma, s, sigma_real, sigma_impl, dt):
>     raise NotImplementedError("Replace this line with your code")
>
> def breakeven_move(sigma_impl, dt):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def gamma_pnl(gamma, s, sigma_real, sigma_impl, dt):
>     return 0.5 * gamma * s ** 2 * (sigma_real ** 2 - sigma_impl ** 2) * dt
>
> def breakeven_move(sigma_impl, dt):
>     return sigma_impl * math.sqrt(dt)
> ```

## Step 4: Costs, jumps and reality

- **Transaction costs** grow with hedging frequency. Leland (1985) shows they act like an adjustment to the volatility used: hedgers of short options effectively need a higher volatility to break even.
- **Jumps** cannot be hedged with delta: a gap through the strike happens between rebalances. Short-gamma positions lose most of their money in a few such moments, which is why the variance risk premium exists.
- **Funding and margin**: a hedged book still needs collateral, and a liquidation in the hedge leg (lesson [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]]) turns a hedged position into a naked one at the worst time.

## Step 5: Putting it together

**Worked example.** You sell the 30-day at-the-money call at 80 % implied volatility and delta-hedge it. The coin then moves with 60 % realised volatility.

- Price at 80 %: 9.13. Price at 60 %: 6.86. Your expected profit from hedging is roughly the difference: **2.27**.
- In vega terms: vega $= S\sqrt{T}\,\varphi(d_1) = 11.4$ per 100 volatility points, so about 0.11 per point, and 20 points give about 2.3.
- Had realised volatility been 100 %, you would have lost a similar amount.

A hedged option is a bet on realised against implied volatility, not on direction. The discrete-hedging noise from the earlier exercise comes on top of this.

> [!example] Exercise: The volatility bet in numbers
> Write `bs_call(S, K, T, sigma)` (zero interest), `vega(S, K, T, sigma)` $= S\sqrt{T}\,\varphi(d_1)$, and `vol_pnl(S, K, T, sig_implied, sig_real)`: the expected profit of a hedged option seller, $C(\sigma_\text{implied}) - C(\sigma_\text{real})$.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_call(S, K, T, sigma):
>     raise NotImplementedError("Replace this line with your code")
>
> def vega(S, K, T, sigma):
>     raise NotImplementedError("Replace this line with your code")
>
> def vol_pnl(S, K, T, sig_implied, sig_real):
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
> def vega(S, K, T, sigma):
>     v = sigma * math.sqrt(T)
>     d1 = math.log(S / K) / v + v / 2
>     return S * math.sqrt(T) * NormalDist().pdf(d1)
>
> def vol_pnl(S, K, T, sig_implied, sig_real):
>     return bs_call(S, K, T, sig_implied) - bs_call(S, K, T, sig_real)
> ```

## Step 6: Work it by hand

1. What is the vega of the worked example's option, per volatility point?
2. Sold at 80 %, realised 60 %: roughly what does the hedged seller make?
3. And with 100 % realised?
4. Hedging more often lowers the variance of the result. Does it change the expected result?

> [!info] Solutions
> 1. $100 \times 0.287 \times 0.396 = 11.4$ per 100 points: about 0.11 per point.
> 2. About $20 \times 0.11 \approx 2.3$.
> 3. A loss of about the same size.
> 4. No (ignoring costs): the expected profit depends on implied against realised volatility. More frequent hedging only removes noise, and costs more in fees.

## Check yourself

**1. You sold 10 calls with delta 0.35 each on 1 coin each. How many coins do you hold to be delta-neutral?**

- A. 3.5 coins long
- B. 3.5 coins short
- C. 10 coins long

> [!success]- Answer
> **A. 3.5 coins long** Short calls have negative delta; buying 10 × 0.35 offsets it.

**2. Hedging four times as often instead of once: what happens to the hedging error's spread?**

- A. It falls to a quarter
- B. It roughly halves
- C. It does not change

> [!success]- Answer
> **B. It roughly halves** The error shrinks with the square root of the number of rebalances.

**3. You bought an option at 50 % implied volatility, hedged it, and the market realised 70 %. Ignoring costs, what is the likely result?**

- A. A profit
- B. A loss
- C. Exactly zero

> [!success]- Answer
> **A. A profit** Long gamma gains when realised exceeds implied.

**4. With 73 % implied volatility, roughly what daily move does a hedged long option need to break even?**

- A. 0.73 %
- B. About 3.8 %
- C. 73 %

> [!success]- Answer
> **B. About 3.8 %** 0.73 × √(1/365) ≈ 3.8 %.

**5. Why does the variance risk premium exist?**

- A. Option sellers are smarter
- B. Buyers pay to insure against rare large moves that delta hedging cannot remove
- C. Implied volatility is computed wrongly

> [!success]- Answer
> **B. Buyers pay to insure against rare large moves that delta hedging cannot remove** It compensates for jump and crash risk.

---

Up: [[Academy Index]] · Previous: [[AC Q4.6 The Greeks|The Greeks]] · Next: [[AC Q4.8 Implied volatility and the smile|Implied volatility and the smile]]
