---
tags: [academy, lesson]
lesson: q-spreads
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q7-01-spreads.lesson
---

# Q7.1 The spread, measured three ways

> **In plain words:** Quoted, effective and realised spreads, the split of the effective spread into dealer revenue and price impact, and Roll's estimator, which recovers the spread from trade prices alone.

Up: [[Academy Index]] · Previous: [[AC Q6.10 Neural networks, honestly|Neural networks, honestly]] · Next: [[AC Q7.2 Price impact|Price impact]]

| | |
|---|---|
| Path | Quant 7 · Research craft and microstructure · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q7.1 · about the Chart and Backtest tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]], [[AC 4.2 Trading costs|Trading costs]] and [[AC Q3.2 Testing for dependence|Testing for dependence]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **bp (basis point)**: 0.01 %.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Spread**: The gap between the highest bid and the lowest ask.

## What you will learn

1. What the spread pays for
2. Quoted and effective spread
3. Realised spread and price impact
4. Roll's estimator
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: What the spread pays for

Lesson [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]] showed that an aggressive buyer pays the ask and an aggressive seller hits the bid. The gap is the price of immediacy, and it pays the liquidity provider for three things:

- **processing costs** (fees, systems);
- **inventory risk**: holding a position the provider did not choose;
- **adverse selection**: some counterparties know more, and the provider loses to them.

Market microstructure measures how large each part is. For a trader, the spread is usually the largest cost after fees (lesson [[AC 4.2 Trading costs|Trading costs]]), and for short-term strategies it decides whether an edge survives.

## Step 2: Quoted and effective spread

- **Quoted spread**: ask minus bid. Relative to the mid price $m = (\text{bid} + \text{ask})/2$, it is usually given in basis points (1 bp = 0.01 %).
- **Effective spread**: what a trade actually paid against the mid, doubled to be comparable with the quoted spread:

$$ S^\text{eff} = 2\,q\,(p - m) $$

where $p$ is the trade price and $q = +1$ for a buy, $-1$ for a sell. Large orders that walk the book pay more than the quoted spread; orders filled inside the spread (hidden liquidity) pay less.

> [!example] Exercise: Effective spreads in basis points
> Write `effective_bps(price, mid, side)`: arrays of trade prices, mid prices at the trade, and sides (+1 buy, −1 sell); return the effective spread of each trade in basis points, $2q(p - m)/m \times 10{,}000$.
>
> Start from:
> ```python
> import numpy as np
>
> def effective_bps(price, mid, side):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def effective_bps(price, mid, side):
>     p, m, q = (np.asarray(a, dtype=float) for a in (price, mid, side))
>     return 2 * q * (p - m) / m * 1e4
> ```

## Step 3: Realised spread and price impact

What happens **after** the trade tells you who was informed. Measure the mid again some time later, $m_{t+\Delta}$ (say 5 minutes):

$$ S^\text{real} = 2\,q\,(p - m_{t+\Delta}), \qquad \text{impact} = 2\,q\,(m_{t+\Delta} - m_t) $$

and $S^\text{eff} = S^\text{real} + \text{impact}$.

- The **realised spread** is what the liquidity provider kept after the price moved: their revenue.
- The **price impact** is how far the mid moved in the trade's direction: the information the trade carried, and the provider's adverse-selection loss.

When most of the effective spread is impact, the flow was informed, and providing liquidity against it loses money.

> [!example] Exercise: Splitting the effective spread
> Write `decompose(price, side, mid_now, mid_later)`: return the averages `(effective, realised, impact)` in price units, using the formulas above.
>
> Start from:
> ```python
> import numpy as np
>
> def decompose(price, side, mid_now, mid_later):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def decompose(price, side, mid_now, mid_later):
>     p, q, m0, m1 = (np.asarray(a, dtype=float) for a in (price, side, mid_now, mid_later))
>     return float(np.mean(2 * q * (p - m0))), float(np.mean(2 * q * (p - m1))), float(np.mean(2 * q * (m1 - m0)))
> ```

## Step 4: Roll's estimator

Often only trade prices are available, with no quotes. Roll (1984) noticed that bouncing between bid and ask makes successive price changes **negatively** correlated. If the mid follows a random walk and each trade is at $m_t \pm s/2$ with independent random signs, then

$$ \operatorname{Cov}(\Delta p_t, \Delta p_{t-1}) = -\frac{s^2}{4} \qquad\Rightarrow\qquad s = 2\sqrt{-\operatorname{Cov}(\Delta p_t, \Delta p_{t-1})} $$

It fails when the covariance is positive (trends, or trade signs that persist, lesson [[AC Q7.3 The statistics of order flow|The statistics of order flow]]), and it needs many trades, but it gives a spread from data that contain only prices.

> [!question] Practice: Roll's spread estimator
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Roll's spread from prices alone
> Write `roll_estimate(p)`: compute the price changes, their first-order autocovariance (`np.cov` of consecutive changes), and return $2\sqrt{-\text{cov}}$, or `nan` if the covariance is not negative.
>
> Start from:
> ```python
> import numpy as np
>
> def roll_estimate(p):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def roll_estimate(p):
>     d = np.diff(np.asarray(p, dtype=float))
>     c = np.cov(d[1:], d[:-1])[0, 1]
>     return float(2 * np.sqrt(-c)) if c < 0 else float("nan")
> ```

## Step 5: Putting it together

**Worked example.** A buy fills at 60,003 when the mid is 60,000. Five minutes later the mid is 60,004.

- Effective spread: $2 \times 3 = 6$, or 1 bp of 60,000.
- Realised spread: $2 \times (60{,}003 - 60{,}004) = -2$: the seller (the liquidity provider) lost.
- Price impact: $2 \times 4 = 8$.

One trade says little, but averaged over thousands, this split shows whether a venue's flow is informed. For your own strategy, it says something sharper: if your market orders consistently show large impact, you are the informed side and paying the spread is worth it; if your limit orders are filled just before the price runs through them, you are being adversely selected.

## Step 6: Work it by hand

1. Bid 59,999, ask 60,001. What is the quoted spread in price and in basis points?
2. Consecutive price changes have an autocovariance of −0.25. What spread does Roll's estimator give?
3. A sell fills at 99.98 with the mid at 100.00; a minute later the mid is 99.90. Compute the effective spread, the realised spread and the impact.
4. Why does Roll's estimator fail in a strong trend?

> [!info] Solutions
> 1. 2; $2/60{,}000 \times 10{,}000 = 0.33$ bp.
> 2. $2\sqrt{0.25} = 1$.
> 3. $q = -1$: effective $2 \times (-1)(99.98 - 100) = 0.04$; realised $2 \times (-1)(99.98 - 99.90) = -0.16$; impact $2 \times (-1)(99.90 - 100) = 0.20$. The seller was informed.
> 4. Trending changes are positively correlated, which hides or outweighs the negative bid–ask bounce; the covariance is no longer negative.

## Check yourself

**1. What does the effective spread measure?**

- A. Twice the distance between the trade price and the mid at the time of the trade, signed by the side
- B. The ask minus the bid
- C. The change in the mid after the trade

> [!success]- Answer
> **A. Twice the distance between the trade price and the mid at the time of the trade, signed by the side** It is what the trade actually paid for immediacy.

**2. A large price impact after trades means:**

- A. The flow was uninformed
- B. The trades carried information, and liquidity providers lost to them
- C. The spread was too wide

> [!success]- Answer
> **B. The trades carried information, and liquidity providers lost to them** Impact is the adverse-selection part.

**3. Why are successive trade price changes negatively correlated in Roll's model?**

- A. Because markets mean-revert
- B. Because trades bounce between bid and ask
- C. Because of fees

> [!success]- Answer
> **B. Because trades bounce between bid and ask** Bid–ask bounce.

**4. Roll's estimator needs what data?**

- A. Trade prices only
- B. Quotes and trades
- C. Order book depth

> [!success]- Answer
> **A. Trade prices only** s = 2√(−Cov(Δpₜ, Δpₜ₋₁)).

**5. Effective spread 6, price impact 8. What is the realised spread?**

- A. 14
- B. −2
- C. 2

> [!success]- Answer
> **B. −2** Effective = realised + impact.

---

Up: [[Academy Index]] · Previous: [[AC Q6.10 Neural networks, honestly|Neural networks, honestly]] · Next: [[AC Q7.2 Price impact|Price impact]]
