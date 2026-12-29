---
tags: [academy, lesson]
lesson: q-trend
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q8-01-trend.lesson
---

# Q8.1 Trend: the oldest documented edge

> **In plain words:** What a century of evidence says about following trends, who might be paying for it, how it did on Binance perpetuals year by year, how to tell decay from noise, and how to code it as a testable rule.

Up: [[Academy Index]] · Previous: [[AC Q7.10 From idea to live - monitoring and stopping|From idea to live: monitoring and stopping]] · Next: [[AC Q8.2 Carry - being paid to hold|Carry: being paid to hold]]

| | |
|---|---|
| Path | Quant 8 · Documented edges · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q8.1 · about the Builder window, Backtest window and Research window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.5 Moving averages and crossovers|Moving averages and crossovers]], [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]], [[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]] and [[AC Q7.7 Research design and the research log|Research design and the research log]]

> [!abstract]- Words used here
> - **Expectancy**: The average result of one trade after costs.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **t-statistic**: How large a result is compared with what luck produces.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Start from what is documented
2. The evidence
3. The rule, so exact that it can fail
4. What it did on Binance perpetuals
5. Has it decayed?
6. Build it in the app
7. Putting it together
8. Work it by hand
9. Check yourself (5 questions)

## Step 1: Start from what is documented

Most beginners start with an indicator and look for a setting that worked. There are dozens of indicators and thousands of settings, so something always worked.

The other way is slower and more honest. A handful of effects have been described in public, tested by many people on many markets, and followed for years after they were published. They are small. They have bad years. But they come with a reason and with a record you did not produce yourself.

This part of the course covers three of them:

| Edge | The rule in one sentence | Lesson |
|---|---|---|
| **Trend** | Hold what has gone up, short what has gone down, each market on its own | This one |
| **Carry** | Hold what pays you for holding it | [[AC Q8.2 Carry - being paid to hold\|Carry: being paid to hold]] |
| **Momentum** | Hold the strongest, short the weakest, compared with each other | [[AC Q8.3 Momentum - winners against losers\|Momentum: winners against losers]] |

## Step 2: The evidence

- **Futures, 1985 to 2009.** Moskowitz, Ooi and Pedersen (2012) took 58 futures markets. The return of the past 12 months predicted the next month, in the same direction, and the simple rule made money in every one of the 58 markets. Over longer horizons the effect partly reversed.
- **137 years.** Hurst, Ooi and Pedersen (2017) rebuilt the rule back to 1880, with up to 67 markets. It had a positive average return in **every decade**. Most of that time lies before the idea was published, so nobody can have fitted the rule to it.
- **Crypto.** Studies on coins find the same direction of effect, on shorter horizons: weeks instead of a year. The history is short, and much of it is one long bull market.

Why would it exist? The usual explanations:

1. **Slow reactions.** News spreads step by step, and people anchor on old prices.
2. **Herding.** Later buyers join because the price has risen.
3. **Traders with other goals.** Hedgers, miners and central banks trade for reasons other than profit.

None of these is proven. They do say when the effect should weaken: when everyone reacts at once, and when many follow the same rule.

## Step 3: The rule, so exact that it can fail

"The trend is up" is not a rule. This is one:

1. **Signal:** the return over the last $n$ days. Positive: long. Negative: short.
2. **Size:** $\min\left(1, \frac{\sigma_\text{target}}{\sigma}\right)$, where $\sigma$ is the recent yearly volatility. A coin that swings twice as much gets half the money.
3. **Timing:** decide at the close, hold from the next bar.
4. **Costs:** pay on every change of the position.

The size matters as much as the signal. Without it, the wildest coin decides the result of the whole portfolio.

> [!question] Practice: Size a position by its volatility
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Signal and size
> Write `trend_weights(prices, lookback, vol_days, target)`. For each day `t`, the weight is the sign of `prices[t] / prices[t - lookback] - 1`, times `min(1, target / vol)`. `vol` is the standard deviation (`ddof=1`) of the last `vol_days` daily returns up to and including day `t`, times $\sqrt{365}$. Where there is not enough history, the weight is 0. Return an array as long as `prices`.
>
> Start from:
> ```python
> import numpy as np
>
> def trend_weights(prices, lookback, vol_days, target):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def trend_weights(prices, lookback, vol_days, target):
>     p = np.asarray(prices, dtype=float)
>     r = p[1:] / p[:-1] - 1          # r[t - 1] is the return of day t
>     w = np.zeros(len(p))
>     for t in range(max(lookback, vol_days), len(p)):
>         vol = r[t - vol_days: t].std(ddof=1) * np.sqrt(365)
>         w[t] = np.sign(p[t] / p[t - lookback] - 1) * min(1.0, target / vol)
>     return w
> ```

> [!example] Exercise: Returns after costs
> Write `trend_returns(prices, weights, fee)`: the net return of each day from day 1 on. On day `t` you earn the weight decided at the close of day `t - 1` times the price return of day `t`. Subtract `fee` times the change of the weight at the close of `t - 1` (compared with the close before; before the first day the weight was 0).
>
> Start from:
> ```python
> import numpy as np
>
> def trend_returns(prices, weights, fee):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def trend_returns(prices, weights, fee):
>     p, w = np.asarray(prices, dtype=float), np.asarray(weights, dtype=float)
>     r = p[1:] / p[:-1] - 1
>     held = w[:-1]
>     return held * r - fee * np.abs(np.diff(held, prepend=0.0))
> ```

## Step 4: What it did on Binance perpetuals

We fixed one version before looking at any result: the **20 largest** coins of each week by volume, direction from the last 28 days, size $\min(1, 40\,\%/\sigma)$ divided by 20, rebalanced every Sunday, 0.05 % cost on everything traded, funding paid and received. Coins that were later delisted are included. Percent of capital, weekly returns added up:

| Year | Price | Funding | Costs | **Net** | Sharpe | Worst week |
|---|---|---|---|---|---|---|
| 2021 | +52.9 | −6.5 | −0.4 | **+46.0** | 2.05 | −6.8 |
| 2022 | +11.6 | −2.1 | −0.6 | **+9.0** | 0.43 | −7.0 |
| 2023 | +23.7 | +1.7 | −0.8 | **+24.6** | 1.34 | −5.3 |
| 2024 | +5.7 | −2.7 | −0.8 | **+2.3** | 0.11 | −7.4 |
| 2025 | +30.1 | +0.7 | −0.6 | **+30.2** | 1.55 | −6.5 |
| 2026 (to mid-December) | +15.8 | +2.3 | −0.7 | **+17.5** | 0.81 | −7.5 |

All 311 weeks: Sharpe 1.04, $t = 2.55$, deepest fall 18 %.

How to read this:

- We tested three rules in this part, so the bar is $t = 2.39$ (lesson [[AC Q8.7 Locked rules and a counter that cannot forget|Locked rules and a counter that cannot forget]]). Trend clears it, barely.
- 2024 earned almost nothing in a whole year. Whoever started then would probably have stopped.
- It is a record of the past with a simple cost model. It says nothing certain about next year.

> [!info] What this test leaves out
> Slippage in thin coins, limits on position size, exchange risk and taxes are missing. Entering at the exact Sunday close is optimistic. Six years contain only a few independent market phases, so the t-statistic flatters the result. Source: Binance market data; our own calculation with `scripts/edge_study.py`.

## Step 5: Has it decayed?

Split the weeks in half. The Sharpe ratio was 1.20 up to December 2023 and 0.89 after it. Down by a quarter, so is the edge fading?

A Sharpe ratio measured over $T$ years has a standard error of about $1/\sqrt{T}$ (lesson [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]). For the difference of two independent halves with $T_1$ and $T_2$ years:

$$ z = \frac{SR_2 - SR_1}{\sqrt{1/T_1 + 1/T_2}} $$

Here each half has three years, so the standard error is 0.82, and $z = -0.31/0.82 = -0.4$. This data cannot tell a fading edge from a steady one.

That cuts both ways. "It still works" is not proven either. In traditional futures, trend followers had a weak decade after 2009, which many blame on the money that had flowed in. Plan with less than the table shows. For published stock anomalies, McLean and Pontiff found more than half of the return gone after publication (lesson [[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]]).

> [!example] Exercise: Decay or noise?
> Write `decay_z(first, second, per_year)`: from two arrays of returns, compute the annual Sharpe ratio of each (mean / standard deviation with `ddof=1`, times $\sqrt{\text{per\_year}}$) and return $z$ from the formula above, where each $T$ is the number of returns divided by `per_year`.
>
> Start from:
> ```python
> import numpy as np
>
> def decay_z(first, second, per_year):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def decay_z(first, second, per_year):
>     def sharpe(x):
>         x = np.asarray(x, dtype=float)
>         return x.mean() / x.std(ddof=1) * np.sqrt(per_year)
>     t1, t2 = len(first) / per_year, len(second) / per_year
>     return float((sharpe(second) - sharpe(first)) / np.sqrt(1 / t1 + 1 / t2))
> ```

## Step 6: Build it in the app

The Builder has everything for a one-coin version:

1. **Long entry:** ROC (period 28) **crosses above** 0. **Short entry:** ROC (period 28) **crosses below** 0.
2. No target. A trend rule lives from a few large wins, and a target cuts exactly those.
3. Backtest on BTC with **1D** candles over the longest range, then on ETH and others **without changing anything**.

Expect long losing streaks in sideways markets. One coin has few trades, so its t-statistic will be small. That is the reason to run it on many coins at once ([[AC Q8.4 Many small bets - ranking the top coins|Many small bets: ranking the top coins]]). The one-market part of the Backtest window does not charge funding.

## Step 7: Putting it together

**Worked example.** A coin stands at 110, and 28 days ago at 100. Its volatility is 80 % a year, your target 40 %, your capital 20,000 spread over 20 coins.

- Direction: $110/100 - 1 > 0$, long.
- Size: $40/80 = 0.5$ of the coin's share. The share is $20{,}000/20 = 1{,}000$, so you buy 500.
- A week later the coin is at 98, below its price of 28 days ago, which was 104. You turn around: sell 500, short about 500. The trade lost $500 \times 12/110 = 55$, or 0.27 % of capital.

Most weeks look like this. The strategy earns its money in the few weeks in which many coins run in one direction.

## Step 8: Work it by hand

1. A coin has 120 % volatility a year and the target is 30 %. What share of its capital goes in?
2. Two halves of 4 years each have Sharpe ratios of 1.4 and 0.6. What is $z$? What do you conclude?
3. A trend rule wins 35 % of its trades, the average win is 3 R and the average loss 1 R. What is the expectancy?
4. Why does a fixed profit target harm a trend rule?

> [!info] Solutions
> 1. 25 %.
> 2. $-0.8/\sqrt{0.25 + 0.25} = -1.13$: not distinguishable from noise.
> 3. $0.35 \times 3 - 0.65 \times 1 = +0.40$ R.
> 4. The few very large wins pay for the many small losses. The target removes them and leaves the losses.

## Check yourself

**1. What makes the evidence before 1985 in the 137-year study so valuable?**

- A. Prices were more accurate then
- B. The rule was described later, so nobody could have fitted it to those years
- C. There were no losses

> [!success]- Answer
> **B. The rule was described later, so nobody could have fitted it to those years** It is out-of-sample evidence from before the idea was published.

**2. A coin swings twice as much as another. What does volatility sizing do?**

- A. Doubles its position
- B. Halves its position
- C. Removes it

> [!success]- Answer
> **B. Halves its position** Each position then contributes a similar share of the risk.

**3. The Sharpe ratio fell from 1.20 to 0.89 between two halves of three years. What follows?**

- A. The edge has decayed
- B. The edge is stable
- C. The data cannot tell: the difference is far smaller than its uncertainty

> [!success]- Answer
> **C. The data cannot tell: the difference is far smaller than its uncertainty** z = −0.4. Neither claim is proven.

**4. A published anomaly looks great in the original sample. What should you plan with?**

- A. Clearly less, because part of it was luck and part of it has been traded away
- B. The same return
- C. More, because more people know it

> [!success]- Answer
> **A. Clearly less, because part of it was luck and part of it has been traded away** On average more than half was gone after publication.

**5. Why not add a profit target to a trend rule?**

- A. Targets are expensive
- B. It cuts the rare large wins that pay for the many small losses
- C. The backtester forbids it

> [!success]- Answer
> **B. It cuts the rare large wins that pay for the many small losses** The payoff of trend following sits in the tail.

---

Up: [[Academy Index]] · Previous: [[AC Q7.10 From idea to live - monitoring and stopping|From idea to live: monitoring and stopping]] · Next: [[AC Q8.2 Carry - being paid to hold|Carry: being paid to hold]]
