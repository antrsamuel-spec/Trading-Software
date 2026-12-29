---
tags: [academy, lesson]
lesson: q-impact
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q7-02-impact.lesson
---

# Q7.2 Price impact

> **In plain words:** Why trading moves prices, Kyle's lambda as the slope of price on order flow, how much of returns order flow explains, and the square-root law for the impact of large orders.

Up: [[Academy Index]] · Previous: [[AC Q7.1 The spread, measured three ways|The spread, measured three ways]] · Next: [[AC Q7.3 The statistics of order flow|The statistics of order flow]]

| | |
|---|---|
| Path | Quant 7 · Research craft and microstructure · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q7.2 · about the Chart window and Backtest window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q7.1 The spread, measured three ways|The spread, measured three ways]], [[AC 3.2 What happens inside the order book|What happens inside the order book]] and [[AC Q2.5 Linear regression|Linear regression]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Market maker**: A trader who keeps both buy and sell orders waiting and earns the gap between them.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Why trading moves prices
2. Kyle's lambda
3. Order flow explains returns, but only at the same time
4. The square-root law
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Why trading moves prices

Lesson [[AC 3.2 What happens inside the order book|What happens inside the order book]] showed the mechanics: a market buy consumes the asks, and if it is larger than the best level, the price moves. But prices also move **after** the book refills, because the other side treats buying as a hint that someone knows something. Impact has two parts:

- **mechanical**: walking the book;
- **informational**: liquidity providers raise their quotes when they see persistent buying.

The second part is why impact persists, and why even small orders move prices a little on average.

## Step 2: Kyle's lambda

In Kyle's (1985) model, an informed trader hides among noise traders, and a market maker sets the price from the **net order flow** $x$ it sees. In equilibrium the price change is linear in the flow:

$$ \Delta p = \lambda\,x $$

The slope $\lambda$, **Kyle's lambda**, measures illiquidity: how much the price moves per unit of net buying. It is estimated by regressing short-horizon price changes on signed volume (buy volume minus sell volume, from aggressor flags, lesson [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]]). A small $\lambda$ means a deep market.

> [!question] Practice: Kyle's lambda
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Estimating Kyle's lambda
> Write `kyle_lambda(dp, flow)`: regress price changes on net signed volume with an intercept (`np.polyfit` of degree 1 works) and return the slope. Then write `flow_r2(dp, flow)`: the squared correlation, the share of price variance explained by order flow.
>
> Start from:
> ```python
> import numpy as np
>
> def kyle_lambda(dp, flow):
>     raise NotImplementedError("Replace this line with your code")
>
> def flow_r2(dp, flow):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def kyle_lambda(dp, flow):
>     return float(np.polyfit(flow, dp, 1)[0])
>
> def flow_r2(dp, flow):
>     return float(np.corrcoef(flow, dp)[0, 1] ** 2)
> ```

## Step 3: Order flow explains returns, but only at the same time

Regress 5-minute returns on 5-minute net order flow and the $R^2$ is often large: a substantial part of price changes coincides with net aggressive buying or selling. That is why delta and the footprint (lessons [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]], [[AC 3.8 Reading a footprint chart|Reading a footprint chart]]) feel informative.

The trap is timing. That $R^2$ is **contemporaneous**: the flow and the return happen in the same interval. Predicting the **next** interval's return from this interval's flow is far harder, and the predictive $R^2$ is usually tiny. A backtest that uses a bar's delta to trade at that bar's open has looked ahead; this app's rule of executing at the next bar's open prevents exactly that.

## Step 4: The square-root law

For large orders executed over hours or days (a "metaorder"), a remarkably stable empirical regularity holds across markets:

$$ \text{impact} \approx Y\,\sigma\sqrt{\frac{Q}{V}} $$

where $\sigma$ is the daily volatility, $Q$ the order size, $V$ the daily volume, and $Y$ a constant of order 1 (often between 0.5 and 1). Consequences:

- Impact grows with the **square root** of size: four times the order, twice the impact per unit, eight times the total cost.
- Impact is measured in units of volatility: the same fraction of daily volume costs more in a volatile market.
- It is a rule of thumb with wide error bars, not a law of nature; small orders are dominated by the spread instead.

> [!question] Practice: Square-root impact
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: The cost of a large order
> Write `impact_frac(Q, V, sigma, Y=1.0)`: $Y\sigma\sqrt{Q/V}$ as a fraction of the price. Write `impact_cost(Q, V, sigma, price, Y=1.0)`: the total cost in money, impact times $Q$ times the price.
>
> Start from:
> ```python
> import math
>
> def impact_frac(Q, V, sigma, Y=1.0):
>     raise NotImplementedError("Replace this line with your code")
>
> def impact_cost(Q, V, sigma, price, Y=1.0):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def impact_frac(Q, V, sigma, Y=1.0):
>     return Y * sigma * math.sqrt(Q / V)
>
> def impact_cost(Q, V, sigma, price, Y=1.0):
>     return impact_frac(Q, V, sigma, Y) * Q * price
> ```

## Step 5: Putting it together

**Worked example.** You want to buy 50 BTC. Daily volume on your venue is 20,000 BTC and daily volatility 3 %.

- $Q/V = 0.0025$; $\sqrt{0.0025} = 0.05$; impact $\approx 3\% \times 0.05 = 0.15\%$.
- At 60,000 per BTC that is about 90 per coin, 4,500 in total, on top of fees and spread.
- If your strategy's edge per trade is 0.2 %, three quarters of it goes to impact at this size. At 200 BTC the impact is 0.3 %, more than the edge.

This is the root of strategy **capacity** (lesson [[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]]).

> [!example] Exercise: Contemporaneous against predictive
> Write `contemp_and_next_r2(ret, flow)`: return two $R^2$ values (squared correlations): `ret[t]` against `flow[t]`, and `ret[t+1]` against `flow[t]`. The check simulates returns that are driven by same-interval flow plus a very weak next-interval effect.
>
> Start from:
> ```python
> import numpy as np
>
> def contemp_and_next_r2(ret, flow):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def contemp_and_next_r2(ret, flow):
>     ret, flow = np.asarray(ret, dtype=float), np.asarray(flow, dtype=float)
>     now = np.corrcoef(ret, flow)[0, 1] ** 2
>     nxt = np.corrcoef(ret[1:], flow[:-1])[0, 1] ** 2
>     return float(now), float(nxt)
> ```

## Step 6: Work it by hand

1. $\lambda = 0.02$ per BTC of net flow. Net buying of 300 BTC in an interval moves the price by how much?
2. Daily volatility 4 %, order of 1 % of daily volume, $Y = 1$. What is the impact?
3. The order is doubled. What happens to the impact per unit and to the total cost?
4. 5-minute returns regressed on same-interval delta give $R^2 = 40\%$. Does delta predict returns?

> [!info] Solutions
> 1. $0.02 \times 300 = 6$.
> 2. $4\% \times 0.1 = 0.4\%$.
> 3. Per unit $\times\sqrt{2} = 1.41$; total $\times 2\sqrt{2} = 2.83$.
> 4. Not shown: that is a contemporaneous fit. Only the relation to the **next** interval's return is a prediction, and it is usually far weaker.

## Check yourself

**1. What does Kyle's lambda measure?**

- A. Volatility
- B. How far the price moves per unit of net order flow
- C. The bid–ask spread

> [!success]- Answer
> **B. How far the price moves per unit of net order flow** A small lambda means a deep market.

**2. Why does impact persist after the book refills?**

- A. Other participants treat persistent buying as information and move their quotes
- B. Because of fees
- C. It does not persist

> [!success]- Answer
> **A. Other participants treat persistent buying as information and move their quotes** The informational part of impact.

**3. A high R² between same-interval returns and order flow shows:**

- A. That order flow predicts returns
- B. That flow and price moves coincide, which is not a forecast
- C. Look-ahead in the data

> [!success]- Answer
> **B. That flow and price moves coincide, which is not a forecast** Prediction needs the next interval's return.

**4. Under the square-root law, quadrupling an order does what to its impact per unit?**

- A. Quadruples it
- B. Doubles it
- C. Leaves it unchanged

> [!success]- Answer
> **B. Doubles it** Impact ∝ √(Q/V).

**5. In the square-root law, impact is proportional to:**

- A. The price
- B. Daily volatility times √(order size / daily volume)
- C. The number of trades

> [!success]- Answer
> **B. Daily volatility times √(order size / daily volume)** Impact = Y σ √(Q/V), in units of daily volatility.

---

Up: [[Academy Index]] · Previous: [[AC Q7.1 The spread, measured three ways|The spread, measured three ways]] · Next: [[AC Q7.3 The statistics of order flow|The statistics of order flow]]
