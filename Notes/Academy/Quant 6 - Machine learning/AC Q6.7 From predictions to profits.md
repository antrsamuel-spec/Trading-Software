---
tags: [academy, lesson]
lesson: q-ml-evaluation
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q6-07-evaluation.lesson
---

# Q6.7 From predictions to profits

> **In plain words:** Judging forecasts by rank information coefficient as the Signal lab does, the fundamental law linking IC and breadth to the information ratio, hit rate against payoff, and the effect of turnover and costs on net returns.

Up: [[Academy Index]] · Previous: [[AC Q6.6 Features and labels for market data|Features and labels for market data]] · Next: [[AC Q6.8 Overfitting the search|Overfitting the search]]

| | |
|---|---|
| Path | Quant 6 · Machine learning · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q6.7 · about the Research window and Backtest window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q6.6 Features and labels for market data|Features and labels for market data]] and [[AC Q5.9 Measuring performance honestly|Measuring performance honestly]]

> [!abstract]- Words used here
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **IC**: How well a number's order matches the order of the later price changes, from −1 to +1.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **t-statistic**: How large a result is compared with what luck produces.

## What you will learn

1. Forecast quality is not profit
2. The information coefficient
3. The fundamental law
4. Hit rate and payoff
5. Turnover and costs
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Forecast quality is not profit

A model that predicts well by a statistical score can still lose money: its predictions may be right about small moves and wrong about big ones, or require so much trading that costs eat the edge. Evaluation therefore has two steps: is the forecast informative, and does a trading rule built on it survive costs?

## Step 2: The information coefficient

The standard measure of forecast quality in quantitative trading is the **information coefficient** (IC): the correlation between forecasts and subsequent returns. Usually the **rank** (Spearman) correlation is used, because it ignores the scale of both and is robust to fat tails.

This is what the app's Signal lab reports ([[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]): the Spearman IC between a feature and forward returns, with a t-statistic

$$ t = IC\sqrt{\frac{n - 2}{1 - IC^2}} $$

and a stricter required $t$ when you test many features (lesson [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]). An IC of 0.02 to 0.05 on single-asset returns is typical of real, useful signals; an IC of 0.3 almost always means a bug or look-ahead.

> [!question] Practice: t-statistic of an information coefficient
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Rank IC and its t-statistic
> Write `ranks(x)`: the ranks 1..n of the values (no ties; use `np.argsort` twice). Write `spearman_ic(f, r)`: the correlation of the ranks. Write `ic_t(ic, n)` from the formula above.
>
> Start from:
> ```python
> import numpy as np
>
> def ranks(x):
>     raise NotImplementedError("Replace this line with your code")
>
> def spearman_ic(f, r):
>     raise NotImplementedError("Replace this line with your code")
>
> def ic_t(ic, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def ranks(x):
>     return np.argsort(np.argsort(x)) + 1.0
>
> def spearman_ic(f, r):
>     return float(np.corrcoef(ranks(f), ranks(r))[0, 1])
>
> def ic_t(ic, n):
>     return ic * np.sqrt((n - 2) / (1 - ic * ic))
> ```

## Step 3: The fundamental law

Grinold's **fundamental law of active management** links forecast skill to the risk-adjusted return of a strategy that uses it:

$$ IR \approx IC \times \sqrt{\text{breadth}} $$

where **breadth** is the number of independent bets per period, and $IR$ is the information ratio (Sharpe ratio of active returns). Consequences:

- A small IC applied to many **independent** bets (many assets, or many uncorrelated periods) can give a good Sharpe ratio.
- Breadth counts independent bets only. Thirty coins that all move with bitcoin are far fewer than thirty bets.
- The law is an upper bound in practice: constraints, costs and an IC that varies over time all reduce it.

> [!question] Practice: The fundamental law
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: IC and breadth by simulation
> Write `sim_ir(rng, ic, N, periods)`: in each period, draw `N` independent standard normal forecasts and returns with correlation `ic` (return $= ic\cdot f + \sqrt{1 - ic^2}\cdot\varepsilon$); the strategy's period return is the average of forecast times return across the `N` assets. Return the mean divided by the standard deviation of the period returns.
>
> Start from:
> ```python
> import numpy as np
>
> def sim_ir(rng, ic, N, periods):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def sim_ir(rng, ic, N, periods):
>     f = rng.standard_normal((periods, N))
>     r = ic * f + np.sqrt(1 - ic * ic) * rng.standard_normal((periods, N))
>     pnl = (f * r).mean(axis=1)
>     return float(pnl.mean() / pnl.std())
> ```

## Step 4: Hit rate and payoff

A **hit rate** (share of winning trades) means nothing without the **payoff ratio** (average win over average loss). The expected value per trade is

$$ EV = p \cdot W - (1 - p) \cdot L $$

A 45 % hit rate with wins 1.5 times the losses has $EV = 0.45 \times 1.5 - 0.55 = 0.125$ losses per trade; a 60 % hit rate with wins half the size of losses has $EV = 0.6 \times 0.5 - 0.4 = -0.1$. Classifiers trained on direction alone optimise the hit rate and ignore the payoff; that is why labels that encode the stop and target (lesson [[AC Q6.6 Features and labels for market data|Features and labels for market data]]) are preferred.

## Step 5: Turnover and costs

A model's forecasts change, and every change in position costs fees, spread and slippage. Net return per period:

$$ r^\text{net}_t = w_{t-1}\,r_t - c\,|w_t - w_{t-1}| $$

where $w$ is the position and $c$ the cost per unit traded. A forecast that flips every day pays costs every day. Smoothing forecasts, trading only when the forecast changes by enough, or adding a turnover penalty usually helps more than a better model.

> [!example] Exercise: Net returns after costs
> Write `net_returns(pos, rets, cost)`: given positions `pos[0..n-1]` (decided at each bar's end) and returns `rets[0..n-1]`, return the array of net returns for bars 1..n-1: `pos[t-1] * rets[t] - cost * abs(pos[t] - pos[t-1])`. The check compares a fast-flipping signal with a slow one.
>
> Start from:
> ```python
> import numpy as np
>
> def net_returns(pos, rets, cost):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def net_returns(pos, rets, cost):
>     pos, rets = np.asarray(pos, dtype=float), np.asarray(rets, dtype=float)
>     return pos[:-1] * rets[1:] - cost * np.abs(np.diff(pos))
> ```

## Step 6: Putting it together

**Worked example.** A single-coin daily forecast has IC 0.03, and the strategy holds a position proportional to the forecast.

- By the fundamental law with one bet a day, the daily IR is about 0.03, so about $0.03\sqrt{365} = 0.57$ a year before costs.
- If the position changes on average by half its size each day and a round trip costs 0.1 %, the cost drag can easily exceed the gross edge.
- Spread across 10 truly independent coins, the gross IR would be about $0.57\sqrt{10} = 1.8$, but crypto coins are highly correlated, so the real gain is much smaller.

## Step 7: Work it by hand

1. IC 0.05 with 100 independent bets per period. What is the IR per period?
2. IC 0.05 over 402 observations. What is the t-statistic?
3. Hit rate 45 %, average win 1.5 R, average loss 1 R. What is the expected value per trade?
4. Position goes from +1 to −1, cost 0.05 % per unit traded. What is the cost of that change?

> [!info] Solutions
> 1. $0.05 \times 10 = 0.5$.
> 2. $0.05\sqrt{400/0.9975} \approx 1.0$. Not significant.
> 3. $0.45 \times 1.5 - 0.55 = 0.125$ R.
> 4. Two units traded: 0.1 %.

## Check yourself

**1. What is the information coefficient?**

- A. The correlation between forecasts and subsequent returns, often by rank
- B. The share of correct direction calls
- C. The Sharpe ratio of a strategy

> [!success]- Answer
> **A. The correlation between forecasts and subsequent returns, often by rank** The Signal lab reports the Spearman IC.

**2. An IC of 0.3 on daily single-coin returns most likely means:**

- A. An exceptional discovery
- B. A bug or look-ahead
- C. A normal signal

> [!success]- Answer
> **B. A bug or look-ahead** Real signals are usually 0.02 to 0.05.

**3. According to the fundamental law, how does the information ratio grow with independent bets?**

- A. Linearly
- B. With the square root of the number of independent bets
- C. Not at all

> [!success]- Answer
> **B. With the square root of the number of independent bets** IR ≈ IC × √breadth.

**4. A 60 % hit rate with wins half the size of losses gives:**

- A. A positive expected value
- B. A negative expected value
- C. Zero

> [!success]- Answer
> **B. A negative expected value** 0.6 × 0.5 − 0.4 = −0.1.

**5. Which usually helps a high-turnover model most?**

- A. A more complex model
- B. Smoothing forecasts or trading only on large changes, to cut costs
- C. More features

> [!success]- Answer
> **B. Smoothing forecasts or trading only on large changes, to cut costs** Costs are paid on every change in position.

---

Up: [[Academy Index]] · Previous: [[AC Q6.6 Features and labels for market data|Features and labels for market data]] · Next: [[AC Q6.8 Overfitting the search|Overfitting the search]]
