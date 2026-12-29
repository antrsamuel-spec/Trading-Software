---
tags: [academy, lesson]
lesson: q-implied-vol
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q4-08-implied-vol.lesson
---

# Q4.8 Implied volatility and the smile

> **In plain words:** Backing out implied volatility from an option price, solving with bisection and Newton's method, the volatility smile and skew, the term structure, and what crypto option prices say about expected moves.

Up: [[Academy Index]] · Previous: [[AC Q4.7 Delta hedging in practice|Delta hedging in practice]] · Next: [[AC Q4.9 Monte Carlo pricing and variance reduction|Monte Carlo pricing and variance reduction]]

| | |
|---|---|
| Path | Quant 4 · Stochastic calculus and derivatives · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q4.8 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q4.5 The Black–Scholes model|The Black–Scholes model]] and [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]

> [!abstract]- Words used here
> - **Bid**: A waiting order to buy.
> - **Volatility**: How much the price moves, in either direction.
> - **Call, put**: The right to buy (call) or to sell (put) at a fixed price.
> - **Strike**: The fixed price in an option.
> - **Expiry**: The moment at which an option ends.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.
> - **Premium**: The price paid for an option.

## What you will learn

1. Inverting the formula
2. The smile and the skew
3. The term structure and expected moves
4. Putting it together
5. Work it by hand
6. Check yourself (5 questions)

## Step 1: Inverting the formula

Black–Scholes turns a volatility into a price. The market does the opposite: options trade at prices, and the **implied volatility** is the $\sigma$ that makes the formula reproduce the market price:

$$ C_{\text{BS}}(S, K, T, r, \sigma_{\text{impl}}) = C_{\text{market}} $$

There is no closed-form inverse, so you solve numerically (lesson [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]). The call price increases steadily with $\sigma$ (vega is positive), so there is exactly one solution when the price is within the no-arbitrage bounds (lesson [[AC Q4.3 Options, payoffs and no-arbitrage|Options, payoffs and no-arbitrage]]).

- **Bisection**: keep an interval that contains the answer and halve it. Slow but cannot fail.
- **Newton's method**: $\sigma \leftarrow \sigma - (C_{\text{BS}}(\sigma) - C_{\text{mkt}})/\nu(\sigma)$. Very fast, but can jump wildly for deep out-of-the-money options where vega is tiny.

Production code uses Newton with a bisection fallback.

> [!example] Exercise: Implied volatility by bisection
> Write `implied_vol(price, s, k, T, r)`: find $\sigma$ in $[0.001, 5]$ such that the Black–Scholes call price matches `price`, by bisection until the interval is smaller than `1e-8`. Raise `ValueError` if the price is outside the no-arbitrage bounds. A `bs_call` helper is given.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_call(s, k, T, r, sigma):
>     N = NormalDist().cdf
>     d1 = (math.log(s / k) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
>     return s * N(d1) - k * math.exp(-r * T) * N(d1 - sigma * math.sqrt(T))
>
> def implied_vol(price, s, k, T, r):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> from statistics import NormalDist
>
> def bs_call(s, k, T, r, sigma):
>     N = NormalDist().cdf
>     d1 = (math.log(s / k) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
>     return s * N(d1) - k * math.exp(-r * T) * N(d1 - sigma * math.sqrt(T))
>
> def implied_vol(price, s, k, T, r):
>     if not max(s - k * math.exp(-r * T), 0.0) < price < s:
>         raise ValueError("price outside the no-arbitrage bounds")
>     lo, hi = 0.001, 5.0
>     while hi - lo > 1e-8:
>         mid = 0.5 * (lo + hi)
>         if bs_call(s, k, T, r, mid) > price:
>             hi = mid
>         else:
>             lo = mid
>     return 0.5 * (lo + hi)
> ```

## Step 2: The smile and the skew

If Black–Scholes were right, every option on the same asset and expiry would have the same implied volatility. It does not. Plot implied volatility against strike:

- **Equity indices** show a **skew**: low strikes (crash protection) have much higher implied volatility than high strikes.
- **Crypto** usually shows a **smile**, often tilted. Upside calls can be bid in bull markets, downside puts in sell-offs.

The smile is the market's correction for everything the model leaves out: fat tails, jumps, volatility that rises when prices fall. A common summary is the **25-delta risk reversal** (implied volatility of the 25-delta call minus that of the 25-delta put): positive means upside is priced richer.

> [!example] Exercise: Reading a smile
> Write `smile(prices, s, strikes, T, r)`: the implied volatility for each (call price, strike) pair, as a numpy array (paste your `implied_vol` and `bs_call`). Then write `skew_sign(ivs, strikes, s)`: `"downside"` if the average implied volatility of strikes below `s` is higher than of strikes above, otherwise `"upside"`.
>
> Start from:
> ```python
> import math
> import numpy as np
> from statistics import NormalDist
>
> def smile(prices, s, strikes, T, r):
>     raise NotImplementedError("Replace this line with your code")
>
> def skew_sign(ivs, strikes, s):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> import numpy as np
> from statistics import NormalDist
>
> def bs_call(s, k, T, r, sigma):
>     N = NormalDist().cdf
>     d1 = (math.log(s / k) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
>     return s * N(d1) - k * math.exp(-r * T) * N(d1 - sigma * math.sqrt(T))
>
> def implied_vol(price, s, k, T, r):
>     lo, hi = 0.001, 5.0
>     while hi - lo > 1e-8:
>         mid = 0.5 * (lo + hi)
>         if bs_call(s, k, T, r, mid) > price:
>             hi = mid
>         else:
>             lo = mid
>     return 0.5 * (lo + hi)
>
> def smile(prices, s, strikes, T, r):
>     return np.array([implied_vol(p, s, k, T, r) for p, k in zip(prices, strikes)])
>
> def skew_sign(ivs, strikes, s):
>     ivs, strikes = np.asarray(ivs), np.asarray(strikes)
>     return "downside" if ivs[strikes < s].mean() > ivs[strikes > s].mean() else "upside"
> ```

## Step 3: The term structure and expected moves

Implied volatility also varies with expiry: the **term structure**. Normally it rises gently with maturity; before a known event (an ETF decision, a major upgrade) the expiry just after the event is bid up, and after a crash short-dated volatility jumps above long-dated (an **inverted** term structure).

Implied volatility translates directly into the move the market prices. Over $T$ years, one standard deviation is about $S\,\sigma_{\text{impl}}\sqrt{T}$. Crypto traders often quote the "DVOL" index (an implied volatility index for bitcoin, similar in spirit to the VIX): a DVOL of 55 implies a typical daily move of about $55\% / \sqrt{365} \approx 2.9\%$.

> [!warning] Careful
> Implied volatility is a price, not a forecast. It contains the variance risk premium (lesson [[AC Q4.7 Delta hedging in practice|Delta hedging in practice]]) and the cost of crash protection, so it is on average higher than the volatility that is later realised.

## Step 4: Putting it together

**Worked example.** A 7-day at-the-money straddle on a coin at 100 costs 9. What move does the market expect?

The rule of thumb from the Black–Scholes lesson, applied to a call plus a put, gives $\text{straddle} \approx 0.8\,S\sigma\sqrt{T}$. So

$$ \sigma \approx \frac{9}{0.8 \times 100 \times \sqrt{7/365}} = 81\% $$

That is a one-standard-deviation move of about $100 \times 0.81 \times \sqrt{7/365} = 11.2$ over the week, and the straddle price itself is roughly the expected **absolute** move. Bisection (the earlier exercise) gives the exact implied volatility; Newton's method gets there in a few steps by using vega as the slope.

> [!example] Exercise: Implied volatility by Newton's method
> Write `bs_call(S, K, T, sigma)` (zero interest) and `vega(S, K, T, sigma)`. Then write `iv_newton(price, S, K, T, x0=0.5, steps=20)`: repeat $\sigma \leftarrow \sigma - (C(\sigma) - \text{price})/\text{vega}(\sigma)$ and return $\sigma$.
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
> def iv_newton(price, S, K, T, x0=0.5, steps=20):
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
> def iv_newton(price, S, K, T, x0=0.5, steps=20):
>     s = x0
>     for _ in range(steps):
>         s -= (bs_call(S, K, T, s) - price) / vega(S, K, T, s)
>     return s
> ```

## Step 5: Work it by hand

1. A 7-day at-the-money straddle on 100 costs 9. Roughly what is the implied volatility?
2. Implied volatility is 50 % a year. What is the expected one-day standard deviation of returns?
3. An at-the-money 3-month call on 100 costs 4. What is the implied volatility by the rule of thumb?
4. Out-of-the-money puts trade at higher implied volatility than calls. What does that say?

> [!info] Solutions
> 1. About 81 %.
> 2. $50\%/\sqrt{365} = 2.6\%$.
> 3. $4/(0.4 \times 100 \times 0.5) = 20\%$.
> 4. Buyers pay extra for crash protection: the market prices a fatter left tail than the lognormal model assumes.

## Check yourself

**1. What is implied volatility?**

- A. The volatility that makes the Black–Scholes formula match the market price
- B. The historical volatility of the asset
- C. The volatility forecast by GARCH

> [!success]- Answer
> **A. The volatility that makes the Black–Scholes formula match the market price** It is backed out from prices.

**2. Why does a unique implied volatility exist for any call price within the no-arbitrage bounds?**

- A. Because volatility is always positive
- B. Because the call price increases steadily with volatility
- C. Because Newton's method always converges

> [!success]- Answer
> **B. Because the call price increases steadily with volatility** Positive vega makes the price a one-to-one function of σ.

**3. Low-strike puts trade at higher implied volatility than high-strike calls. What is this called?**

- A. A flat smile
- B. A downside skew
- C. An inverted term structure

> [!success]- Answer
> **B. A downside skew** Crash protection is priced richer.

**4. An implied volatility index reads 73. What daily move does it imply, roughly?**

- A. 7.3 %
- B. About 3.8 %
- C. 0.73 %

> [!success]- Answer
> **B. About 3.8 %** 73 % / √365 ≈ 3.8 %.

**5. Implied volatility is usually above later realised volatility. Why?**

- A. It includes a premium paid for protection against large moves
- B. Because the formula is wrong
- C. Because realised volatility is measured badly

> [!success]- Answer
> **A. It includes a premium paid for protection against large moves** The variance risk premium.

---

Up: [[Academy Index]] · Previous: [[AC Q4.7 Delta hedging in practice|Delta hedging in practice]] · Next: [[AC Q4.9 Monte Carlo pricing and variance reduction|Monte Carlo pricing and variance reduction]]
