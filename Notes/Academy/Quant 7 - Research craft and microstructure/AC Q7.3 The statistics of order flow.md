---
tags: [academy, lesson]
lesson: q-order-flow
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q7-03-order-flow.lesson
---

# Q7.3 The statistics of order flow

> **In plain words:** Classifying trades as buys or sells when the aggressor is not reported (tick rule, bulk volume), the long memory of trade signs caused by split orders, and why predictable flow does not mean predictable prices.

Up: [[Academy Index]] · Previous: [[AC Q7.2 Price impact|Price impact]] · Next: [[AC Q7.4 Optimal execution|Optimal execution]]

| | |
|---|---|
| Path | Quant 7 · Research craft and microstructure · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q7.3 · about the Chart window and Research window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q7.2 Price impact|Price impact]], [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]] and [[AC Q3.2 Testing for dependence|Testing for dependence]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Tick**: The smallest step a price can move.

## What you will learn

1. Who was the aggressor?
2. Trade signs have long memory
3. Predictable flow, unpredictable prices
4. Putting it together
5. Work it by hand
6. Check yourself (5 questions)

## Step 1: Who was the aggressor?

Crypto exchanges report the aggressor side of every trade, and this app's footprint and delta use that flag directly (lesson [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]]). Many other datasets do not: older equity and futures data, or bars without trades. Then the side must be **inferred**:

- **Tick rule**: a trade above the previous trade price is a buy, below is a sell; at the same price it takes the previous trade's side. Simple, and right roughly 70-80 % of the time in studies of equity data.
- **Quote rule** (Lee–Ready): above the mid is a buy, below a sell; the tick rule decides trades at the mid.
- **Bulk volume classification**: for a bar with price change $\Delta p$ and volume $V$, estimate the buy volume as $V\,\Phi(\Delta p/\sigma_{\Delta p})$. Coarse but usable with bars only.

All are estimates; delta built from them is noisier than delta from exchange flags.

> [!example] Exercise: The tick rule
> Write `tick_rule(prices)`: return an array of trade signs (+1 buy, −1 sell). The first trade gets 0; afterwards an uptick is +1, a downtick −1, and an unchanged price repeats the previous sign.
>
> Start from:
> ```python
> import numpy as np
>
> def tick_rule(prices):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def tick_rule(prices):
>     p = np.asarray(prices, dtype=float)
>     s = np.zeros(len(p), dtype=int)
>     for i in range(1, len(p)):
>         s[i] = 1 if p[i] > p[i - 1] else -1 if p[i] < p[i - 1] else s[i - 1]
>     return s
> ```

> [!example] Exercise: Bulk volume classification
> Write `bvc_buy_volume(dp, volume, sigma)`: the estimated buy volume of each bar, `volume * Phi(dp / sigma)`, using `statistics.NormalDist`. Write `bvc_delta(dp, volume, sigma)`: buy minus sell volume.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def bvc_buy_volume(dp, volume, sigma):
>     raise NotImplementedError("Replace this line with your code")
>
> def bvc_delta(dp, volume, sigma):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def bvc_buy_volume(dp, volume, sigma):
>     cdf = NormalDist().cdf
>     return np.array([v * cdf(d / sigma) for d, v in zip(dp, volume)])
>
> def bvc_delta(dp, volume, sigma):
>     buy = bvc_buy_volume(dp, volume, sigma)
>     return 2 * buy - np.asarray(volume, dtype=float)
> ```

## Step 2: Trade signs have long memory

Look at the sequence of trade signs (+1, −1). It is strongly **autocorrelated**: buys follow buys. The autocorrelation decays slowly, like a power law $\rho(k) \propto k^{-\gamma}$ with $\gamma$ below 1, so it is still measurable hundreds of trades later (Lillo and Farmer; Bouchaud and co-authors).

The main cause is **order splitting**: large traders cut a big order into many small ones (lesson [[AC Q7.4 Optimal execution|Optimal execution]]), so one decision produces a long run of same-side trades. Heavy-tailed order sizes give heavy-tailed run lengths, and those give the slow decay.

## Step 3: Predictable flow, unpredictable prices

If buys predict more buys, why do prices not trend? Because liquidity providers anticipate the flow: after a run of buys, they expect more and raise the ask in advance, so the **surprise** in the next buy is smaller. Impact responds to the unexpected part of the flow. Price changes stay close to unpredictable even though the flow is predictable. That is the efficiency of the market at work, and it is why "there are many buyers" is not by itself a signal (lesson [[AC 3.3 Who is trading, and why they do it|Who is trading, and why they do it]]).

> [!example] Exercise: Long memory from split orders
> Write `sign_acf(s, lag)`: the sample autocorrelation of a sign series at the given lag (demean, then the usual formula). The check builds signs from runs of heavy-tailed length, as order splitting would, and compares them with independent signs.
>
> Start from:
> ```python
> import numpy as np
>
> def sign_acf(s, lag):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def sign_acf(s, lag):
>     x = np.asarray(s, dtype=float) - np.mean(s)
>     return float(x[lag:] @ x[:-lag] / (x @ x))
> ```

## Step 4: Putting it together

**Worked example.** A bar's price rose by 0.5 standard deviations on 1,000 BTC of volume, and the exchange flag is not available. Bulk volume classification estimates $1000 \times \Phi(0.5) = 691$ BTC bought and 309 sold: a delta of +383. With exchange flags the real delta might be +200 or +500. Treat inferred delta as a rough proxy, and when testing a delta-based idea, prefer data with real aggressor flags, as this app uses for crypto.

## Step 5: Work it by hand

1. Prices 50, 51, 51, 50.5, 50.5. Apply the tick rule (the first trade unknown).
2. Bulk volume: a bar rose by exactly one standard deviation on 400 contracts. Estimated buy volume? ($\Phi(1) = 0.841$)
3. Why do trade signs stay correlated over hundreds of trades?
4. Buys predict more buys. Why does that not make prices predictable?

> [!info] Solutions
> 1. ?, +1, +1, −1, −1.
> 2. $400 \times 0.841 = 336$.
> 3. Large orders are split into many small trades on the same side, and order sizes are heavy-tailed, so runs are long.
> 4. Liquidity providers anticipate the flow and adjust quotes in advance; prices respond to the unexpected part of the flow.

## Check yourself

**1. When is trade classification (tick rule, bulk volume) needed?**

- A. Always, even with exchange aggressor flags
- B. When the data do not report the aggressor side
- C. Only for options

> [!success]- Answer
> **B. When the data do not report the aggressor side** Crypto exchanges report the aggressor.

**2. How does the tick rule treat a trade at the same price as the previous one?**

- A. As a buy
- B. With the previous trade's sign
- C. It drops it

> [!success]- Answer
> **B. With the previous trade's sign** Zero ticks inherit the last sign.

**3. What mainly causes the long memory of trade signs?**

- A. Large orders split into many small trades
- B. Exchange fees
- C. Random noise

> [!success]- Answer
> **A. Large orders split into many small trades** One decision, many same-side trades.

**4. Order flow is predictable. Why are price changes nearly unpredictable?**

- A. Because flow does not move prices
- B. Because liquidity providers anticipate the flow, so only its surprise moves prices
- C. Because of regulation

> [!success]- Answer
> **B. Because liquidity providers anticipate the flow, so only its surprise moves prices** Impact responds to unexpected flow.

**5. Bulk volume classification estimates buy volume as:**

- A. Half the volume
- B. Volume × Φ(Δp / σ)
- C. Volume × Δp

> [!success]- Answer
> **B. Volume × Φ(Δp / σ)** A coarse estimate from bars alone.

---

Up: [[Academy Index]] · Previous: [[AC Q7.2 Price impact|Price impact]] · Next: [[AC Q7.4 Optimal execution|Optimal execution]]
