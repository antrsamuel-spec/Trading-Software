---
tags: [academy, lesson]
lesson: q-capacity
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q7-09-capacity.lesson
---

# Q7.9 Capacity, crowding and alpha decay

> **In plain words:** How market impact limits the size a strategy can trade, the size that maximises profit and the size that erases it, crowding, and alpha decay after discovery and publication, with fitting a decay half-life.

Up: [[Academy Index]] · Previous: [[AC Q7.8 Data pitfalls|Data pitfalls]] · Next: [[AC Q7.10 From idea to live - monitoring and stopping|From idea to live: monitoring and stopping]]

| | |
|---|---|
| Path | Quant 7 · Research craft and microstructure · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q7.9 · about the Backtest window and Portfolio window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q7.2 Price impact|Price impact]] and [[AC Q7.4 Optimal execution|Optimal execution]]

> [!abstract]- Words used here
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **IC**: How well a number's order matches the order of the later price changes, from −1 to +1.
> - **In-sample**: The older data used to choose or build something.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Edges have a size limit
2. The capacity formula
3. Crowding
4. Alpha decay
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Edges have a size limit

An edge of 0.2 % per trade is worth more with more money, until your own trading eats it. With the square-root law (lesson [[AC Q7.2 Price impact|Price impact]]), the impact cost per unit grows with $\sqrt{Q}$, so the total cost grows with $Q^{3/2}$, while the gross profit grows only with $Q$. Somewhere, more size means less profit, and further on, none at all. That size is the strategy's **capacity**.

## Step 2: The capacity formula

With edge $e$ per unit traded (as a fraction), daily volatility $\sigma$, daily volume $V$ and impact constant $Y$, the profit of one trade of size $Q$ is

$$ \Pi(Q) = e\,Q - Y\sigma\sqrt{\frac{Q}{V}}\,Q $$

- Profit is zero again at $Q_0 = V\left(\frac{e}{Y\sigma}\right)^2$.
- Profit is highest at $Q^* = \frac{4}{9}Q_0$, where the marginal impact equals the edge.

With $e = 0.2\%$, $\sigma = 3\%$, $Y = 1$: $Q_0 = V \times (0.002/0.03)^2 = 0.44\%$ of daily volume per trade. On a coin trading 20,000 BTC a day, that is about 89 BTC, and the best size about 40 BTC. Thin coins have far less capacity, which is why many backtests on small coins cannot be traded at any useful size.

> [!example] Exercise: The best size and the break-even size
> Write `profit(Q, e, sigma, V, Y=1.0)` from the formula above. Write `capacity(e, sigma, V, Y=1.0)`: return `(Q_best, Q_zero)` from the closed forms.
>
> Start from:
> ```python
> import math
>
> def profit(Q, e, sigma, V, Y=1.0):
>     raise NotImplementedError("Replace this line with your code")
>
> def capacity(e, sigma, V, Y=1.0):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def profit(Q, e, sigma, V, Y=1.0):
>     return e * Q - Y * sigma * math.sqrt(Q / V) * Q
>
> def capacity(e, sigma, V, Y=1.0):
>     q0 = V * (e / (Y * sigma)) ** 2
>     return 4 / 9 * q0, q0
> ```

## Step 3: Crowding

Capacity is shared. If others trade the same signal, their impact is your impact: all of you buy the same coins at the same time, and the edge is split and eroded. Crowding shows up as:

- returns that shrink as the idea becomes popular;
- correlated losses when crowded traders exit together (the August 2007 "quant quake" in equities is the textbook case);
- sensitivity to the same liquidation cascades in crypto (lesson [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]).

A simple, well-known signal (moving-average crossovers, funding extremes) is likely to be crowded; an edge that depends on your specific execution or data is less so.

## Step 4: Alpha decay

Edges fade. McLean and Pontiff (2016) studied 97 published stock-market anomalies: returns were about 26 % lower out of sample before publication (part of the in-sample result was overfitting) and about 58 % lower after publication (part was arbitraged away). Crypto edges, with fast-moving, well-informed participants, can fade faster.

A practical way to watch decay is to track a signal's information coefficient (lesson [[AC Q6.7 From predictions to profits|From predictions to profits]]) over time and fit an exponential decay $IC_t \approx IC_0\,e^{-t/\tau}$: a straight line through $\ln IC_t$. The half-life is $\tau\ln 2$.

> [!example] Exercise: Fitting a decay half-life
> Write `decay_half_life(t, ic)`: fit a straight line to `ln(ic)` against `t` (all `ic` positive) with `np.polyfit`, and return the half-life $-\ln 2/\text{slope}$ (return `inf` if the slope is not negative).
>
> Start from:
> ```python
> import numpy as np
>
> def decay_half_life(t, ic):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def decay_half_life(t, ic):
>     slope = np.polyfit(np.asarray(t, dtype=float), np.log(np.asarray(ic, dtype=float)), 1)[0]
>     return float("inf") if slope >= 0 else float(-np.log(2) / slope)
> ```

## Step 5: Putting it together

**Worked example.** A backtest on a mid-sized coin (daily volume 2,000 BTC, volatility 4 %) shows 0.3 % per trade before impact.

- $Q_0 = 2000 \times (0.003/0.04)^2 = 11.25$ BTC, best size about 5 BTC per trade.
- If the idea was found by searching many variants, expect perhaps a quarter less out of sample; if it is a popular idea, perhaps half less.
- Halving the edge to 0.15 % divides capacity by four: $Q_0 = 2.8$ BTC.

Capacity falls with the **square** of the edge, so the realistic size is often far smaller than the backtest suggests.

> [!example] Exercise: Net return against size
> Write `net_return_curve(e, sigma, V, sizes, Y=1.0)`: for each size, the net return per unit traded, $e - Y\sigma\sqrt{Q/V}$. Return an array. The check confirms that net return per unit falls with size and turns negative beyond $Q_0$.
>
> Start from:
> ```python
> import numpy as np
>
> def net_return_curve(e, sigma, V, sizes, Y=1.0):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def net_return_curve(e, sigma, V, sizes, Y=1.0):
>     q = np.asarray(sizes, dtype=float)
>     return e - Y * sigma * np.sqrt(q / V)
> ```

## Step 6: Work it by hand

1. Edge 0.2 %, volatility 2 %, daily volume 10,000. What are $Q_0$ and $Q^*$?
2. The edge halves. What happens to capacity?
3. A published anomaly earned 1 % a month in the paper. Using McLean and Pontiff, roughly what might remain after publication?
4. An IC falls from 0.06 to 0.03 in 18 months. What is the half-life?

> [!info] Solutions
> 1. $Q_0 = 10{,}000 \times 0.01 = 100$; $Q^* = 44.4$.
> 2. It falls to a quarter: capacity scales with the square of the edge.
> 3. About 0.4 % a month (58 % lower).
> 4. 18 months.

## Check yourself

**1. Under the square-root law, total impact cost grows with order size as:**

- A. Q
- B. Q^(3/2)
- C. √Q

> [!success]- Answer
> **B. Q^(3/2)** Per-unit impact ∝ √Q.

**2. Where is a strategy's profit per trade highest?**

- A. At 4/9 of the break-even size
- B. At the break-even size
- C. At the smallest possible size

> [!success]- Answer
> **A. At 4/9 of the break-even size** Marginal impact equals the edge there.

**3. If an edge halves, capacity:**

- A. Halves
- B. Falls to a quarter
- C. Is unchanged

> [!success]- Answer
> **B. Falls to a quarter** Capacity scales with the square of the edge: Q₀ ∝ e².

**4. What did McLean and Pontiff find after publication of anomalies?**

- A. Returns rose
- B. Returns were roughly 58 % lower
- C. Returns disappeared completely

> [!success]- Answer
> **B. Returns were roughly 58 % lower** Part overfitting, part arbitrage.

**5. Why is a popular, simple signal likely to be crowded?**

- A. It is always wrong
- B. Many traders run it, so they trade the same way at the same time and share the impact
- C. Exchanges block it

> [!success]- Answer
> **B. Many traders run it, so they trade the same way at the same time and share the impact** Crowding erodes and correlates returns.

---

Up: [[Academy Index]] · Previous: [[AC Q7.8 Data pitfalls|Data pitfalls]] · Next: [[AC Q7.10 From idea to live - monitoring and stopping|From idea to live: monitoring and stopping]]
