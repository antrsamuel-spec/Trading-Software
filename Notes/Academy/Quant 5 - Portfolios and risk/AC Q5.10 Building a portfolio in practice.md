---
tags: [academy, lesson]
lesson: q-construction
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q5-10-construction.lesson
---

# Q5.10 Building a portfolio in practice

> **In plain words:** Constraints that keep an optimiser sensible, long-only optimisation by projected gradient descent, the cost of turnover and rebalancing bands, estimating weights walk-forward instead of in-sample, and a complete checklist for combining strategies.

Up: [[Academy Index]] · Previous: [[AC Q5.9 Measuring performance honestly|Measuring performance honestly]] · Next: [[AC E1.1 Layouts, colours and the Academy itself|Layouts, colours and the Academy itself]]

| | |
|---|---|
| Path | Quant 5 · Portfolios and risk · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q5.10 · about the Portfolio tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]], [[AC Q5.3 Risk contributions and risk parity|Risk contributions and risk parity]] and [[AC Q5.9 Measuring performance honestly|Measuring performance honestly]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **In-sample**: The older data used to choose or build something.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. From formula to portfolio
2. Constraints
3. Projecting onto the simplex
4. Costs and turnover
5. Weights without look-ahead
6. A checklist for combining strategies
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: From formula to portfolio

The formulas of this part assume no costs, no limits and known inputs. A real portfolio of strategies or coins needs four more things: **constraints**, **costs**, a **rebalancing rule**, and weights estimated **without look-ahead**. This lesson adds each and finishes with a checklist.

## Step 2: Constraints

Constraints are a form of shrinkage (lesson [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]]): they stop the optimiser from acting on extreme, noisy inputs. Jagannathan and Ma (2003) showed that simply forbidding short positions in a minimum-variance portfolio has an effect similar to shrinking the covariance matrix. Common constraints:

- **Long only**: $w_i \ge 0$.
- **Fully invested**: $\sum_i w_i = 1$.
- **Position limits**: $w_i \le w_{\max}$, for example 25 %.
- **Risk limits**: maximum volatility, maximum beta, maximum share of risk per holding (lesson [[AC Q5.3 Risk contributions and risk parity|Risk contributions and risk parity]]).

With inequality constraints, closed-form solutions disappear and you need a numerical optimiser. A simple and robust method is **projected gradient descent**: take a gradient step on the objective, then project back onto the allowed set.

## Step 3: Projecting onto the simplex

The set $\{w : w_i \ge 0,\, \sum w_i = 1\}$ is the **simplex**. The Euclidean projection of any vector $v$ onto it has a neat algorithm (Duchi et al., 2008): sort $v$ in decreasing order as $u$, find the largest $k$ with $u_k - (\sum_{j\le k}u_j - 1)/k > 0$, set $\theta = (\sum_{j\le k}u_j - 1)/k$, and return $\max(v - \theta, 0)$.

> [!example] Exercise: Long-only minimum variance
> Write `project_simplex(v)` with the algorithm above. Then write `long_only_min_var(cov, steps=2000, lr=None)`: start at equal weights and repeat $w \leftarrow \text{project}(w - \eta\,2\Sigma w)$, with step size `lr` defaulting to `0.5 / max eigenvalue of cov`.
>
> Start from:
> ```python
> import numpy as np
>
> def project_simplex(v):
>     raise NotImplementedError("Replace this line with your code")
>
> def long_only_min_var(cov, steps=2000, lr=None):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def project_simplex(v):
>     v = np.asarray(v, float)
>     u = np.sort(v)[::-1]
>     css = np.cumsum(u)
>     k = np.arange(1, len(v) + 1)
>     ok = u - (css - 1) / k > 0
>     kmax = k[ok][-1]
>     theta = (css[kmax - 1] - 1) / kmax
>     return np.maximum(v - theta, 0.0)
>
> def long_only_min_var(cov, steps=2000, lr=None):
>     cov = np.asarray(cov, float)
>     if lr is None:
>         lr = 0.5 / np.linalg.eigvalsh(cov).max()
>     w = np.full(len(cov), 1 / len(cov))
>     for _ in range(steps):
>         w = project_simplex(w - lr * 2 * cov @ w)
>     return w
> ```

## Step 4: Costs and turnover

Every rebalance costs money: fees, spread and market impact. A useful way to include costs is to penalise **turnover** in the objective:

$$ \min_w\; w^\top\Sigma w - \lambda\,w^\top\mu + \kappa\,\lVert w - w_{\text{current}}\rVert_1 $$

The absolute-value penalty creates a **no-trade region**: small deviations from the target are not worth paying for. In practice the simplest version is a **rebalancing band**: trade back to the target only when a weight has drifted outside a band, for example ±5 points.

> [!example] Exercise: Rebalancing bands
> Write `rebalance(returns, target, band)`: start at the `target` weights; each period, let the weights drift with the returns of the holdings ($w_i \leftarrow w_i(1+r_i)/\sum_j w_j(1+r_j)$); if any weight is more than `band` away from its target, trade back to the target. Return `(turnover, tracking)`: the total of $\tfrac{1}{2}\sum|w_{\text{new}} - w_{\text{old}}|$ over all trades, and the average over periods of $\sum|w - w_{\text{target}}|$ **after** any trade.
>
> Start from:
> ```python
> import numpy as np
>
> def rebalance(returns, target, band):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def rebalance(returns, target, band):
>     target = np.asarray(target, float)
>     w = target.copy()
>     turnover, gaps = 0.0, []
>     for r in np.asarray(returns, float):
>         w = w * (1 + r)
>         w = w / w.sum()
>         if np.abs(w - target).max() > band:
>             turnover += 0.5 * np.abs(target - w).sum()
>             w = target.copy()
>         gaps.append(np.abs(w - target).sum())
>     return float(turnover), float(np.mean(gaps))
> ```

## Step 5: Weights without look-ahead

Every input to the weights, whether volatilities, correlations or expected returns, must come from data **before** the period the weights are applied to. The Portfolio tab's inverse-volatility option estimates on the same period it tests, and it says so; a fair test estimates on a window, applies the weights to the next period, and rolls forward (lesson [[AC Q3.4 Forecasting honestly|Forecasting honestly]]).

The difference is not cosmetic. In-sample weights know which strategy will be calm and which will blow up; walk-forward weights must find out.

> [!example] Exercise: Walk-forward inverse volatility
> Write `walk_forward_invvol(pnl, window)`: `pnl` is a 2-D array (days × strategies) of daily results. For each day `t` from `window` on, compute inverse-volatility weights from `pnl[t - window:t]` (standard deviation with `ddof=1`), and record the portfolio result `w @ pnl[t]`. Return the array of portfolio results.
>
> Start from:
> ```python
> import numpy as np
>
> def walk_forward_invvol(pnl, window):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def walk_forward_invvol(pnl, window):
>     pnl = np.asarray(pnl, float)
>     out = []
>     for t in range(window, len(pnl)):
>         iv = 1 / pnl[t - window:t].std(axis=0, ddof=1)
>         out.append((iv / iv.sum()) @ pnl[t])
>     return np.array(out)
> ```

## Step 6: A checklist for combining strategies

1. **Start from a benchmark**: equal weights or equal risk. Any optimiser must beat it walk-forward, after costs.
2. **Estimate risks, not returns**, unless you have strong, shrunk evidence for return differences (lessons [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]] and [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]]).
3. **Look at risk contributions**, not capital weights (lesson [[AC Q5.3 Risk contributions and risk parity|Risk contributions and risk parity]]), and at factor exposures (lesson [[AC Q5.4 Factor models and hedging|Factor models and hedging]]).
4. **Constrain**: long only where sensible, position and risk limits.
5. **Size the whole** by drawdown tolerance and fractional Kelly at most (lessons [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]] and [[AC Q5.7 Leverage, growth and the Kelly portfolio|Leverage, growth and the Kelly portfolio]]).
6. **Stress test** with correlations at 1 and fat tails (lessons [[AC Q5.8 When correlations change|When correlations change]] and [[AC Q5.5 Value at risk and expected shortfall|Value at risk and expected shortfall]]).
7. **Rebalance with bands**, count turnover, include costs.
8. **Measure honestly**: walk-forward, after costs, with the probabilistic Sharpe ratio and the number of trials (lesson [[AC Q5.9 Measuring performance honestly|Measuring performance honestly]]).

## Step 7: Work it by hand

1. Project $v = (0.6, 0.6, -0.2)$ onto the simplex.
2. Target 50/50. After a period, asset A rose 20 % and B fell 10 %. What are the new weights? With a ±5-point band, do you trade? How much turnover?
3. Turnover of 3 times a year at a cost of 0.2 % per unit traded. What is the annual cost?
4. Why does forbidding short positions act like shrinkage?

> [!info] Solutions
> 1. Sorted $u = (0.6, 0.6, -0.2)$. $k = 1$: $0.6 - (0.6 - 1)/1 = 1.0 > 0$. $k = 2$: $0.6 - (1.2 - 1)/2 = 0.5 > 0$. $k = 3$: $-0.2 - (1.0 - 1)/3 = -0.2$, not positive. So $k = 2$, $\theta = 0.1$: $(0.5, 0.5, 0)$.
> 2. Values $0.6$ and $0.45$, total 1.05: weights 57.1 % and 42.9 %. The gap is 7.1 points, beyond the band: trade. Turnover $\tfrac{1}{2}(7.1 + 7.1) = 7.1\%$ of the portfolio.
> 3. $3 \times 0.2\% = 0.6\%$ a year.
> 4. The optimiser wants to short assets whose estimated covariances make them look like perfect hedges, which are mostly estimation errors. The constraint caps exactly those extreme bets; Jagannathan and Ma showed it is equivalent to adjusting the covariance matrix.

## Check yourself

**1. Why do constraints often improve optimised portfolios out of sample?**

- A. They stop the optimiser from acting on extreme, noisy estimates
- B. They raise the expected return
- C. They are required by law

> [!success]- Answer
> **A. They stop the optimiser from acting on extreme, noisy estimates** Constraints act like shrinkage.

**2. What does a rebalancing band do?**

- A. Rebalances every day
- B. Trades only when weights drift far enough from target to be worth the cost
- C. Prevents all trading

> [!success]- Answer
> **B. Trades only when weights drift far enough from target to be worth the cost** A no-trade region around the target.

**3. What must the inputs to a portfolio's weights for a given day be based on?**

- A. The whole history
- B. Only data before that day
- C. Only that day's data

> [!success]- Answer
> **B. Only data before that day** Otherwise the backtest knows the future.

**4. What should any optimised portfolio be compared with?**

- A. The best single strategy in hindsight
- B. A simple benchmark such as equal weight or equal risk, walk-forward and after costs
- C. Nothing

> [!success]- Answer
> **B. A simple benchmark such as equal weight or equal risk, walk-forward and after costs** Equal weights are hard to beat.

**5. What is the projection of a vector onto the simplex used for?**

- A. To compute correlations
- B. To keep weights long-only and fully invested inside an iterative optimiser
- C. To annualise returns

> [!success]- Answer
> **B. To keep weights long-only and fully invested inside an iterative optimiser** Projected gradient descent.

---

Up: [[Academy Index]] · Previous: [[AC Q5.9 Measuring performance honestly|Measuring performance honestly]] · Next: [[AC E1.1 Layouts, colours and the Academy itself|Layouts, colours and the Academy itself]]
