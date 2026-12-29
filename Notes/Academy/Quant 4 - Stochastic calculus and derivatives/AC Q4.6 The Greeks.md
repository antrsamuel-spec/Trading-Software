---
tags: [academy, lesson]
lesson: q-greeks
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q4-06-greeks.lesson
---

# Q4.6 The Greeks

> **In plain words:** Delta, gamma, vega and theta as derivatives of the option price, their Black–Scholes formulas, checking them with finite differences, the gamma–theta trade-off, and the dealer gamma idea behind the positioning lesson.

Up: [[Academy Index]] · Previous: [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]] · Next: [[AC Q4.7 Delta hedging in practice|Delta hedging in practice]]

| | |
|---|---|
| Path | Quant 4 · Stochastic calculus and derivatives · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q4.6 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]]

> [!abstract]- Words used here
> - **Open interest**: How many contracts are open right now.
> - **Volatility**: How much the price moves, in either direction.
> - **Call, put**: The right to buy (call) or to sell (put) at a fixed price.
> - **Strike**: The fixed price in an option.
> - **Expiry**: The moment at which an option ends.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.

## What you will learn

1. Sensitivities
2. Gamma and theta: two sides of one coin
3. Dealer gamma, revisited
4. Putting it together
5. Work it by hand
6. Check yourself (5 questions)

## Step 1: Sensitivities

The **Greeks** are partial derivatives of an option's value (lesson [[AC Q1.6 Calculus for finance|Calculus for finance]]): they say how the price changes when one input moves and the others stay fixed. For Black–Scholes, with $\varphi$ the standard normal density:

| Greek | Meaning | Call formula |
|---|---|---|
| Delta $\Delta = \partial V/\partial S$ | change per 1 move in spot; the hedge ratio | $\Phi(d_1)$ |
| Gamma $\Gamma = \partial^2 V/\partial S^2$ | change of delta per 1 move in spot | $\varphi(d_1)/(S\sigma\sqrt{T})$ |
| Vega $\nu = \partial V/\partial\sigma$ | change per 1.00 (100 points) of volatility | $S\,\varphi(d_1)\sqrt{T}$ |
| Theta $\Theta = \partial V/\partial t$ | change per year passing | $-\frac{S\varphi(d_1)\sigma}{2\sqrt{T}} - rKe^{-rT}\Phi(d_2)$ |

A put's delta is $\Phi(d_1) - 1$; its gamma and vega equal the call's. Traders usually quote vega per 1 volatility point (divide by 100) and theta per day (divide by 365).

> [!example] Exercise: Black–Scholes Greeks
> Write `bs_greeks(s, k, T, r, sigma)` returning a dictionary with keys `"delta"`, `"gamma"`, `"vega"`, `"theta"` for a **call**, using the formulas above. The check compares them with finite differences of the price.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_greeks(s, k, T, r, sigma):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_greeks(s, k, T, r, sigma):
>     nd = NormalDist()
>     d1 = (math.log(s / k) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
>     d2 = d1 - sigma * math.sqrt(T)
>     pdf = nd.pdf(d1)
>     return {
>         "delta": nd.cdf(d1),
>         "gamma": pdf / (s * sigma * math.sqrt(T)),
>         "vega": s * pdf * math.sqrt(T),
>         "theta": -s * pdf * sigma / (2 * math.sqrt(T)) - r * k * math.exp(-r * T) * nd.cdf(d2),
>     }
> ```

## Step 2: Gamma and theta: two sides of one coin

Put the Greeks into the Black–Scholes equation (lesson [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]]) for a delta-hedged position with $r \approx 0$:

$$ \Theta + \tfrac{1}{2}\sigma^2 S^2\,\Gamma \approx 0 $$

A long option position has positive gamma and negative theta: it loses a little every day (time decay) and gains when the price moves a lot. A short option position is the mirror image: it collects time decay and loses on big moves. There is no free lunch; Lesson [[AC Q4.7 Delta hedging in practice|Delta hedging in practice]] makes the trade-off exact.

Gamma is highest for at-the-money options close to expiry. A short-dated at-the-money option behaves like a switch: its delta jumps from near 0 to near 1 as the price crosses the strike.

## Step 3: Dealer gamma, revisited

The positioning lesson [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]] estimates where option dealers hold large gamma. The reasoning in terms of Greeks:

- A dealer who is **long gamma** delta-hedges by selling into rallies and buying into dips: hedging dampens moves.
- A dealer who is **short gamma** must buy into rallies and sell into dips: hedging amplifies moves.

The size of the hedging flow per 1 % move is roughly $\Gamma \times S \times 0.01S$ summed over open interest. That is why the app labels those levels **estimates**: who is long or short gamma is not observed, only inferred.

> [!example] Exercise: Gamma across strikes
> Write `gamma_curve(s, strikes, T, r, sigma)`: a numpy array of Black–Scholes gammas for each strike in `strikes` (same spot). Then write `peak_strike(s, strikes, T, r, sigma)`: the strike with the largest gamma.
>
> Start from:
> ```python
> import math
> import numpy as np
> from statistics import NormalDist
>
> def gamma_curve(s, strikes, T, r, sigma):
>     raise NotImplementedError("Replace this line with your code")
>
> def peak_strike(s, strikes, T, r, sigma):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> import numpy as np
> from statistics import NormalDist
>
> def gamma_curve(s, strikes, T, r, sigma):
>     nd = NormalDist()
>     out = []
>     for k in strikes:
>         d1 = (math.log(s / k) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
>         out.append(nd.pdf(d1) / (s * sigma * math.sqrt(T)))
>     return np.array(out)
>
> def peak_strike(s, strikes, T, r, sigma):
>     return strikes[int(np.argmax(gamma_curve(s, strikes, T, r, sigma)))]
> ```

## Step 4: Putting it together

**Worked example.** The same at-the-money call ($S = 100$, $\sigma = 80\%$, 30 days, $r = 0$).

- Gamma: $\Gamma = \varphi(d_1)/(S\sigma\sqrt{T}) = 0.396/(100 \times 0.8 \times 0.287) = 0.0173$.
- A 5-point move earns a delta-hedged holder about $\tfrac{1}{2}\Gamma\,\Delta S^2 = 0.5 \times 0.0173 \times 25 = 0.22$.
- Theta (with $r = 0$): $\Theta = -\tfrac{1}{2}\sigma^2S^2\Gamma = -55.3$ a year, or $-0.15$ a day.

The two balance when $\tfrac{1}{2}\Gamma\,\Delta S^2 = 0.15$, at $\Delta S = S\sigma/\sqrt{365} = 4.19$: exactly the daily move implied by 80 % volatility. A hedged option holder wins on days with bigger moves and loses on quieter ones.

> [!example] Exercise: The break-even move
> Write `bs_gamma(S, K, T, sigma)` (zero interest), `theta_r0(S, K, T, sigma)` $= -\tfrac{1}{2}\sigma^2S^2\Gamma$ per year, and `breakeven_move(S, sigma)` $= S\sigma/\sqrt{365}$.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_gamma(S, K, T, sigma):
>     raise NotImplementedError("Replace this line with your code")
>
> def theta_r0(S, K, T, sigma):
>     raise NotImplementedError("Replace this line with your code")
>
> def breakeven_move(S, sigma):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_gamma(S, K, T, sigma):
>     v = sigma * math.sqrt(T)
>     d1 = math.log(S / K) / v + v / 2
>     return NormalDist().pdf(d1) / (S * v)
>
> def theta_r0(S, K, T, sigma):
>     return -0.5 * sigma ** 2 * S ** 2 * bs_gamma(S, K, T, sigma)
>
> def breakeven_move(S, sigma):
>     return S * sigma / math.sqrt(365)
> ```

## Step 5: Work it by hand

1. Compute gamma for the worked example ($\varphi(0.115) = 0.396$).
2. What does a 5-point move earn a delta-hedged holder?
3. What is the daily theta?
4. What daily move makes the holder break even?

> [!info] Solutions
> 1. $0.396/(100 \times 0.8 \times 0.287) = 0.0173$.
> 2. $0.5 \times 0.0173 \times 25 = 0.22$.
> 3. $-0.5 \times 0.64 \times 10{,}000 \times 0.0173/365 = -0.15$.
> 4. $100 \times 0.8/\sqrt{365} = 4.19$.

## Check yourself

**1. A call has delta 0.6. The spot rises by 100. Roughly how much does the call gain?**

- A. 100
- B. 60
- C. 0.6

> [!success]- Answer
> **B. 60** ΔV ≈ Δ × ΔS.

**2. Which option has the highest gamma?**

- A. A deep in-the-money call with a year left
- B. An at-the-money option a few days from expiry
- C. A far out-of-the-money put with a year left

> [!success]- Answer
> **B. An at-the-money option a few days from expiry** Gamma concentrates at the strike near expiry.

**3. A delta-hedged long option position has what sign of theta?**

- A. Positive
- B. Negative: it loses value every day the price does not move enough
- C. Zero

> [!success]- Answer
> **B. Negative: it loses value every day the price does not move enough** Θ ≈ −½σ²S²Γ for a hedged position.

**4. A dealer is short gamma. How does their hedging affect price moves?**

- A. It amplifies them: they buy rallies and sell dips
- B. It dampens them
- C. It has no effect

> [!success]- Answer
> **A. It amplifies them: they buy rallies and sell dips** Short gamma means delta moves against the dealer, who must chase the price.

**5. Why are dealer gamma levels shown as estimates?**

- A. The formula is uncertain
- B. Who is long or short each option is not observed, only inferred
- C. Gamma cannot be computed

> [!success]- Answer
> **B. Who is long or short each option is not observed, only inferred** Open interest does not reveal the side.

---

Up: [[Academy Index]] · Previous: [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]] · Next: [[AC Q4.7 Delta hedging in practice|Delta hedging in practice]]
