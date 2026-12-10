---
tags: [academy, lesson]
lesson: q-drawdowns
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q5-06-drawdowns.lesson
---

# Q5.6 The mathematics of drawdowns

> **In plain words:** Computing the drawdown path, why the deepest drawdown of a backtest understates what is likely to come, the expected maximum drawdown of a random walk with drift, time under water, and setting drawdown limits that do not stop a good strategy by accident.

Up: [[Academy Index]] · Previous: [[AC Q5.5 Value at risk and expected shortfall|Value at risk and expected shortfall]] · Next: [[AC Q5.7 Leverage, growth and the Kelly portfolio|Leverage, growth and the Kelly portfolio]]

| | |
|---|---|
| Path | Quant 5 · Portfolios and risk · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q5.6 · about the Backtest, Robustness and Portfolio tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q5.5 Value at risk and expected shortfall|Value at risk and expected shortfall]] and [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Leverage**: Position size divided by the deposit for it.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The risk traders actually feel
2. Your backtest's worst drawdown is not the worst to expect
3. Drawdown limits
4. Work it by hand
5. Check yourself (5 questions)

## Step 1: The risk traders actually feel

Volatility and VaR describe single periods. What ends trading careers is a sequence of losses: the **drawdown**, the fall from the highest equity so far.

$$ \text{DD}_t = 1 - \frac{E_t}{\max_{s \le t} E_s} \qquad \text{MaxDD} = \max_t \text{DD}_t $$

The core lesson [[AC 4.7 Drawdowns and losing streaks|Drawdowns and losing streaks]] showed the practical side and the recovery problem: after a loss of $d$, you need a gain of $d/(1-d)$ to get back (50 % after a 33 % loss, 100 % after a 50 % loss). This lesson asks how large drawdowns should be **expected** to be.

> [!example] Exercise: The drawdown path
> Write `drawdowns(equity)`: an array of drawdowns $1 - E_t/\max_{s\le t}E_s$ (use `np.maximum.accumulate`). Then write `max_drawdown(equity)` and `time_under_water(equity)`: the longest stretch of consecutive periods with a drawdown above zero.
>
> Start from:
> ```python
> import numpy as np
>
> def drawdowns(equity):
>     raise NotImplementedError("Replace this line with your code")
>
> def max_drawdown(equity):
>     raise NotImplementedError("Replace this line with your code")
>
> def time_under_water(equity):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def drawdowns(equity):
>     e = np.asarray(equity, float)
>     return 1 - e / np.maximum.accumulate(e)
>
> def max_drawdown(equity):
>     return float(drawdowns(equity).max())
>
> def time_under_water(equity):
>     longest = run = 0
>     for d in drawdowns(equity):
>         run = run + 1 if d > 0 else 0
>         longest = max(longest, run)
>     return longest
> ```

## Step 2: Your backtest's worst drawdown is not the worst to expect

The maximum drawdown of one backtest is a single draw from a distribution, and a biased one: researchers keep strategies whose backtest happened to avoid a deep drawdown (selection, lesson [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]). Simulating the same edge many times shows how wide that distribution is.

For a random walk with drift (log equity with mean $\mu$ and volatility $\sigma$ per period), Magdon-Ismail and others derived the expected maximum drawdown. Two useful facts follow:

- A weaker edge means deeper drawdowns. Over very long horizons the drawdown scale is $\sigma^2/\mu$, so halving the Sharpe ratio at the same volatility eventually doubles the typical deep drawdown. Over a few years the effect is smaller (about a quarter deeper over ten years in the exercise below), because volatility alone already produces deep drawdowns.
- Over a long enough time, the expected maximum drawdown grows like $\frac{\sigma^2}{2\mu}\ln(T)$ for a positive edge: longer track records **always** contain deeper drawdowns. A strategy that has never had a 30 % drawdown in 2 years can easily have one in 10.

> [!example] Exercise: The distribution of maximum drawdowns
> Write `simulate_maxdd(rng, mu, sigma, periods, paths)`: simulate `paths` log-equity random walks with normal steps of mean `mu` and standard deviation `sigma`, and return the array of maximum drawdowns (as fractions of the peak, using `np.exp` of the log equity). Work on all paths at once.
>
> Start from:
> ```python
> import numpy as np
>
> def simulate_maxdd(rng, mu, sigma, periods, paths):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def simulate_maxdd(rng, mu, sigma, periods, paths):
>     steps = rng.normal(mu, sigma, (paths, periods))
>     log_eq = np.concatenate([np.zeros((paths, 1)), np.cumsum(steps, axis=1)], axis=1)
>     peak = np.maximum.accumulate(log_eq, axis=1)
>     return (1 - np.exp(log_eq - peak)).max(axis=1)
> ```

## Step 3: Drawdown limits

Many traders stop a strategy (or are stopped by an investor or a prop firm) after a fixed drawdown, say 20 %. If the limit is set without looking at the strategy's own distribution, it will often stop a **good** strategy during an ordinary bad patch. The right questions are:

1. Given the edge and volatility you believe in (shrunk, lesson [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]]), what is the probability of hitting the limit within the horizon? If it is 40 %, the limit and the sizing do not fit together.
2. What sizing keeps that probability acceptable? Drawdowns scale roughly with leverage: halving the position roughly halves the drawdowns while keeping the Sharpe ratio.
3. Which drawdown would be **evidence** that the edge is gone, rather than bad luck? That is the CUSUM question of lesson [[AC Q3.7 Structural breaks and regimes|Structural breaks and regimes]].

> [!example] Exercise: Probability of hitting a drawdown limit
> Write `prob_hit_limit(rng, mu, sigma, periods, limit, paths=4000)`: the share of simulated paths (as in the previous exercise) whose maximum drawdown reaches `limit` or more. The check compares two position sizes for the same edge.
>
> Start from:
> ```python
> import numpy as np
>
> def prob_hit_limit(rng, mu, sigma, periods, limit, paths=4000):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def prob_hit_limit(rng, mu, sigma, periods, limit, paths=4000):
>     steps = rng.normal(mu, sigma, (paths, periods))
>     log_eq = np.concatenate([np.zeros((paths, 1)), np.cumsum(steps, axis=1)], axis=1)
>     dd = 1 - np.exp(log_eq - np.maximum.accumulate(log_eq, axis=1))
>     return float((dd.max(axis=1) >= limit).mean())
> ```

## Step 4: Work it by hand

1. Equity goes 100 → 150 → 105 → 160 → 120. What is the maximum drawdown? What gain is needed after it to recover?
2. A strategy's backtest maximum drawdown is 15 % over 3 years. Why should you plan for more?
3. You halve the leverage of a strategy. Roughly what happens to its typical drawdowns and its Sharpe ratio?
4. A prop firm stops you at a 10 % drawdown. Your strategy has 1 % daily volatility and a Sharpe ratio of 1.5. Is the limit compatible with that sizing? (Use the scaling: typical deep drawdowns are several times $\sigma^2/\mu$ per period.)

> [!info] Solutions
> 1. Peaks 150 and 160. Falls: 150 → 105 is 30 %; 160 → 120 is 25 %. MaxDD = 30 %, recovery needs $0.3/0.7 = 42.9\%$.
> 2. The observed maximum is one draw, likely a lucky one if the strategy was selected, and longer periods contain deeper drawdowns.
> 3. Drawdowns roughly halve; the Sharpe ratio is unchanged (both return and volatility halve).
> 4. Daily $\mu = 1.5/\sqrt{365} \times 1\% \approx 0.0785\%$; $\sigma^2/\mu = 0.0001/0.000785 \approx 12.7\%$. Typical deep drawdowns of the order of 13 % or more mean a 10 % limit will often be hit by bad luck: reduce the size.

## Check yourself

**1. Equity goes 100, 80, 120, 90. What is the maximum drawdown?**

- A. 20 %
- B. 25 %
- C. 33 %

> [!success]- Answer
> **B. 25 %** 120 to 90 is 25 %; 100 to 80 is 20 %.

**2. Why does a backtest's maximum drawdown understate future drawdowns?**

- A. It is one draw from a wide distribution, often selected for looking good, and longer periods hold deeper drawdowns
- B. Because backtests ignore costs
- C. It does not; it is an upper bound

> [!success]- Answer
> **A. It is one draw from a wide distribution, often selected for looking good, and longer periods hold deeper drawdowns** The worst drawdown so far is not the worst to come.

**3. Halving the position size does what to the Sharpe ratio?**

- A. Halves it
- B. Leaves it unchanged
- C. Doubles it

> [!success]- Answer
> **B. Leaves it unchanged** Return and volatility both halve.

**4. Halving a strategy's Sharpe ratio at the same volatility does what to typical drawdowns?**

- A. Deepens them; over very long horizons it roughly doubles them
- B. Halves them
- C. Nothing

> [!success]- Answer
> **A. Deepens them; over very long horizons it roughly doubles them** The long-run drawdown scale is σ²/μ.

**5. What should a drawdown limit be based on?**

- A. A round number such as 20 %
- B. The strategy's own simulated drawdown distribution and the chosen size
- C. The best month

> [!success]- Answer
> **B. The strategy's own simulated drawdown distribution and the chosen size** Otherwise it stops good strategies during normal bad luck.

---

Up: [[Academy Index]] · Previous: [[AC Q5.5 Value at risk and expected shortfall|Value at risk and expected shortfall]] · Next: [[AC Q5.7 Leverage, growth and the Kelly portfolio|Leverage, growth and the Kelly portfolio]]
