---
tags: [academy, lesson]
lesson: q-execution
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q7-04-execution.lesson
---

# Q7.4 Optimal execution

> **In plain words:** Splitting a large order over time, TWAP and VWAP schedules, the Almgren–Chriss trade-off between impact cost and price risk, and how risk aversion bends the optimal trajectory.

Up: [[Academy Index]] · Previous: [[AC Q7.3 The statistics of order flow|The statistics of order flow]] · Next: [[AC Q7.5 Market making and adverse selection|Market making and adverse selection]]

| | |
|---|---|
| Path | Quant 7 · Research craft and microstructure · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q7.4 · about the Backtest tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q7.2 Price impact|Price impact]] and [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]

> [!abstract]- Words used here
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Volatility**: How much the price moves, in either direction.
> - **VWAP**: Today's average price, counting big trades more.
> - **Volume profile**: How much was traded at each price, drawn as bars beside the price.

## What you will learn

1. The execution problem
2. TWAP and VWAP
3. Almgren–Chriss
4. Putting it together
5. Work it by hand
6. Check yourself (5 questions)

## Step 1: The execution problem

You decided to sell 50 BTC today. Selling it all at once pays a large impact (lesson [[AC Q7.2 Price impact|Price impact]]). Selling slowly pays less impact, but the price wanders while you wait, which is **risk**. Execution is the choice of a schedule that balances the two. It matters for anyone trading size, and it is also how the other side of your trades behaves.

## Step 2: TWAP and VWAP

Two simple benchmarks:

- **TWAP** (time-weighted average price): split the order into equal slices at equal intervals.
- **VWAP** (volume-weighted average price): trade in proportion to the market's expected volume in each interval, so that you are a constant fraction of the market. Crypto volume has strong intraday patterns (lesson [[AC 1.5 Trading hours and the crypto day|Trading hours and the crypto day]]); trading more when the market is busy lowers impact.

Their names are also benchmarks: an execution is judged by its average price against the market's TWAP or VWAP over the same period (lesson [[AC 5.7 VWAP, the average price paid|VWAP, the average price paid]]).

> [!example] Exercise: TWAP and VWAP schedules
> Write `twap(Q, n)`: `n` equal slices summing to `Q`. Write `vwap(Q, profile)`: slices proportional to the expected volume `profile` (any positive numbers), summing to `Q`.
>
> Start from:
> ```python
> import numpy as np
>
> def twap(Q, n):
>     raise NotImplementedError("Replace this line with your code")
>
> def vwap(Q, profile):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def twap(Q, n):
>     return np.full(n, Q / n)
>
> def vwap(Q, profile):
>     w = np.asarray(profile, dtype=float)
>     return Q * w / w.sum()
> ```

## Step 3: Almgren–Chriss

Almgren and Chriss (2000) wrote the trade-off down. Liquidate $X$ units over time $T$. Trading at rate $v$ costs a temporary impact proportional to $v$ (coefficient $\eta$); the price has volatility $\sigma$; you penalise variance with risk aversion $\lambda$. Minimising expected cost plus $\lambda$ times variance gives the optimal remaining holdings

$$ x(t) = X\,\frac{\sinh\big(\kappa(T - t)\big)}{\sinh(\kappa T)}, \qquad \kappa = \sqrt{\frac{\lambda\sigma^2}{\eta}} $$

- $\kappa \to 0$ (no risk aversion): $x(t)$ becomes a straight line, which is TWAP.
- Large $\kappa$ (risk-averse, volatile, liquid): sell fast at the start, then slow down.

The **efficient frontier** of execution plots expected cost against variance for every $\lambda$, the same idea as the portfolio frontier (lesson [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]]).

> [!example] Exercise: The Almgren–Chriss trajectory
> Write `ac_holdings(X, T, n, kappa)`: the remaining holdings at $t_j = jT/n$ for $j = 0, \dots, n$, from the formula above. For `kappa == 0`, return the straight line $X(1 - t/T)$.
>
> Start from:
> ```python
> import numpy as np
>
> def ac_holdings(X, T, n, kappa):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def ac_holdings(X, T, n, kappa):
>     t = np.linspace(0, T, n + 1)
>     if kappa == 0:
>         return X * (1 - t / T)
>     return X * np.sinh(kappa * (T - t)) / np.sinh(kappa * T)
> ```

## Step 4: Putting it together

**Worked example.** Sell 50 BTC worth 60,000 each (3 million in total), with daily volume 20,000 BTC and volatility 3 %.

- The square-root law, which describes orders worked over hours, puts the impact at about 0.15 %: roughly 4,500. A single market order that walks the book at once usually costs more than that.
- Working the order over a whole day exposes the unsold part to the day's price moves. If you held all 50 BTC for the day, one standard deviation of the move would be about 3 %, or 90,000; selling steadily halves the average holding but leaves a risk of the same order.
- The price risk dwarfs the impact. Unless you are indifferent to that risk, a faster, front-loaded schedule is worth a somewhat higher impact, and that is what a positive $\kappa$ produces.

For most retail-sized trades in liquid coins, none of this matters: the spread and fees dominate. It becomes the main cost as size grows (lesson [[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]]).

> [!example] Exercise: Cost against risk
> Write `schedule_cost_var(holdings, T, eta, sigma)`: for holdings $x_0 \dots x_n$ at equal steps of length $\tau = T/n$, the expected temporary-impact cost $\sum \eta\,(\Delta x_j/\tau)^2\,\tau$ and the price-risk variance $\sum \sigma^2 x_j^2\,\tau$ over $j = 1 \dots n$ (holdings after each step). Return `(cost, variance)`.
>
> Start from:
> ```python
> import numpy as np
>
> def schedule_cost_var(holdings, T, eta, sigma):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def schedule_cost_var(holdings, T, eta, sigma):
>     x = np.asarray(holdings, dtype=float)
>     tau = T / (len(x) - 1)
>     v = -np.diff(x) / tau
>     return float(np.sum(eta * v ** 2 * tau)), float(np.sum(sigma ** 2 * x[1:] ** 2 * tau))
> ```

## Step 5: Work it by hand

1. Split 60 BTC by TWAP into 4 slices, and by VWAP with a volume profile 1 : 2 : 2 : 1.
2. What does the Almgren–Chriss trajectory become when $\kappa = 0$?
3. A trader becomes more risk-averse. Does their schedule become faster or slower at the start?
4. Why does optimal execution matter little for a 0.1 BTC trade?

> [!info] Solutions
> 1. TWAP: 15 each. VWAP: 10, 20, 20, 10.
> 2. A straight line: TWAP.
> 3. Faster at the start: higher $\lambda$ raises $\kappa$.
> 4. Its impact is negligible; the spread and fees dominate its cost.

## Check yourself

**1. What does selling slowly trade off?**

- A. Lower impact against more price risk while waiting
- B. Lower fees against higher fees
- C. Nothing; slower is always better

> [!success]- Answer
> **A. Lower impact against more price risk while waiting** The execution trade-off.

**2. A VWAP schedule trades:**

- A. Equal amounts at equal intervals
- B. In proportion to the market's expected volume
- C. Everything at the open

> [!success]- Answer
> **B. In proportion to the market's expected volume** A constant share of the market.

**3. In Almgren–Chriss, higher risk aversion makes the schedule:**

- A. Closer to a straight line
- B. Front-loaded
- C. Back-loaded

> [!success]- Answer
> **B. Front-loaded** κ = √(λσ²/η) grows.

**4. With κ = 0, the optimal schedule is:**

- A. TWAP
- B. All at once
- C. VWAP

> [!success]- Answer
> **A. TWAP** No penalty on risk.

**5. For small retail trades, the main execution cost is:**

- A. Market impact
- B. Spread and fees
- C. Price risk during execution

> [!success]- Answer
> **B. Spread and fees** Impact matters as size grows.

---

Up: [[Academy Index]] · Previous: [[AC Q7.3 The statistics of order flow|The statistics of order flow]] · Next: [[AC Q7.5 Market making and adverse selection|Market making and adverse selection]]
