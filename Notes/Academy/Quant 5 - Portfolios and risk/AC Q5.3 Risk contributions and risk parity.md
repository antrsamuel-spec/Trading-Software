---
tags: [academy, lesson]
lesson: q-risk-parity
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q5-03-risk-parity.lesson
---

# Q5.3 Risk contributions and risk parity

> **In plain words:** Splitting portfolio risk into the contribution of each holding with Euler's theorem, why capital weights hide where the risk is, inverse-volatility and equal-risk-contribution portfolios, and leverage in risk parity.

Up: [[Academy Index]] · Previous: [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]] · Next: [[AC Q5.4 Factor models and hedging|Factor models and hedging]]

| | |
|---|---|
| Path | Quant 5 · Portfolios and risk · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q5.3 · about the Portfolio window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Capital is not risk
2. Euler's decomposition
3. Inverse volatility
4. Equal risk contribution
5. Leverage and risk parity
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Capital is not risk

A portfolio that is 60 % in a volatile coin and 40 % in a stable carry strategy looks balanced by capital. By risk it is not: the coin may produce 95 % of the swings. To see where the risk comes from, split the portfolio volatility into one piece per holding.

## Step 2: Euler's decomposition

Portfolio volatility $\sigma_p(w) = \sqrt{w^\top\Sigma w}$ has a useful property: doubling every weight doubles the volatility (it is **homogeneous of degree one**). Euler's theorem then says it equals the sum of each weight times its partial derivative:

$$ \sigma_p = \sum_{i=1}^{n} w_i\,\frac{\partial \sigma_p}{\partial w_i} \qquad \frac{\partial \sigma_p}{\partial w} = \frac{\Sigma w}{\sigma_p} $$

The **risk contribution** of holding $i$ is

$$ \text{RC}_i = w_i\,\frac{(\Sigma w)_i}{\sigma_p} \qquad \sum_i \text{RC}_i = \sigma_p $$

and $\text{RC}_i/\sigma_p$ is its percentage share. The **marginal** contribution $(\Sigma w)_i/\sigma_p$ says how much portfolio volatility rises per small increase in weight $i$. A holding with a **negative** marginal contribution reduces risk when you add more of it: a hedge.

**Worked example.** Two assets, 60 % and 40 %, volatilities 80 % and 10 %, correlation 0.1.

- $\Sigma w = (0.64 \times 0.6 + 0.008 \times 0.4,\; 0.008 \times 0.6 + 0.01 \times 0.4) = (0.3872,\; 0.0088)$
- $\sigma_p^2 = 0.6 \times 0.3872 + 0.4 \times 0.0088 = 0.23584$, $\sigma_p = 48.6\%$
- Shares: $0.6 \times 0.3872/0.23584 = 98.5\%$ and $1.5\%$.

60 % of the capital, 98.5 % of the risk.

> [!example] Exercise: Risk contributions
> Write `risk_contributions(w, cov)`: return the array of percentage risk contributions $w_i(\Sigma w)_i / (w^\top\Sigma w)$, which sum to 1.
>
> Start from:
> ```python
> import numpy as np
>
> def risk_contributions(w, cov):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def risk_contributions(w, cov):
>     w, cov = np.asarray(w, float), np.asarray(cov, float)
>     m = cov @ w
>     return w * m / (w @ m)
> ```

## Step 3: Inverse volatility

The simplest risk-aware weighting gives each holding a weight proportional to $1/\sigma_i$:

$$ w_i = \frac{1/\sigma_i}{\sum_j 1/\sigma_j} $$

If all correlations are equal, this gives every holding exactly the same risk contribution. It needs only volatilities, which are much easier to estimate than returns (lesson [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]]). This is the `inverse_vol` option of the Portfolio window, computed there from each leg's daily profit and loss.

> [!question] Practice: Inverse-volatility weight
> In the app this gives a new task with new numbers each time.

## Step 4: Equal risk contribution

When correlations differ, inverse volatility no longer balances risk. The **equal-risk-contribution** (ERC) portfolio, often called **risk parity**, solves

$$ w_i\,(\Sigma w)_i = w_j\,(\Sigma w)_j \quad \text{for all } i, j $$

There is no closed form for more than two assets, but a simple iteration works well for long-only portfolios. Compute each contribution $c_i = w_i(\Sigma w)_i$ and their average $\bar{c}$, update $w_i \leftarrow w_i\sqrt{\bar{c}/c_i}$, renormalise, and repeat. Holdings that contribute too much risk are cut, those that contribute too little are raised, until all contributions match.

ERC sits between minimum variance and equal weights: it uses risks and correlations, never expected returns, and every holding is guaranteed a positive weight.

> [!example] Exercise: Equal risk contribution
> Write `erc_weights(cov, iters=500)`: start from inverse-volatility weights, and repeat: compute $c = w \odot (\Sigma w)$, multiply each $w_i$ by $\sqrt{\bar{c}/c_i}$ (the square root damps the steps), and renormalise to sum to 1. Return the weights.
>
> Start from:
> ```python
> import numpy as np
>
> def erc_weights(cov, iters=500):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def erc_weights(cov, iters=500):
>     cov = np.asarray(cov, float)
>     w = 1 / np.sqrt(np.diag(cov))
>     w = w / w.sum()
>     for _ in range(iters):
>         c = w * (cov @ w)
>         w = w * np.sqrt(c.mean() / c)
>         w = w / w.sum()
>     return w
> ```

## Step 5: Leverage and risk parity

A risk-parity portfolio of stocks, bonds and commodities has low volatility because bonds get a large weight. To reach a useful return, risk-parity funds **lever** the whole portfolio, for example to 10 % volatility. The argument: if leverage is available, the highest-Sharpe portfolio levered to the desired risk beats an unlevered portfolio concentrated in risky assets (separation again, lesson [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]]).

The costs are the ones of lesson [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]]: borrowing costs, margin calls, and losses in episodes where correlations between the holdings jump (2022, when stocks and bonds fell together). For a portfolio of trading strategies, the same logic suggests sizing each strategy by risk, not by capital, and levering the whole only as far as drawdown limits allow (lesson [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]]).

## Step 6: Work it by hand

1. Two uncorrelated strategies with 30 % and 10 % volatility. What are the inverse-volatility weights, and what share of risk does each contribute?
2. With the weights of question 1, what is the portfolio volatility?
3. Portfolio volatility is 20 %. Holding A has weight 0.5 and marginal contribution $(\Sigma w)_A/\sigma_p = 0.3$. What is A's percentage risk contribution?
4. A strategy has a negative correlation with the rest of the portfolio. What can its risk contribution be?

> [!info] Solutions
> 1. $1/0.3 = 3.33$, $1/0.1 = 10$. Weights 25 % and 75 %. Risk contributions with zero correlation: $w_i^2\sigma_i^2$: $0.0625 \times 0.09 = 0.005625$ and $0.5625 \times 0.01 = 0.005625$. Equal: 50 % each.
> 2. $\sqrt{0.005625 + 0.005625} = \sqrt{0.01125} = 10.6\%$.
> 3. $\text{RC}_A = 0.5 \times 0.3 = 0.15$; share $0.15/0.20 = 75\%$.
> 4. Negative: increasing it reduces the portfolio's volatility. Its percentage contribution is below zero and the others' shares add up to more than 100 %.

## Check yourself

**1. A holding has 60 % of the capital. Does it have 60 % of the risk?**

- A. Always
- B. Not necessarily; volatile holdings can dominate the risk
- C. Never

> [!success]- Answer
> **B. Not necessarily; volatile holdings can dominate the risk** Risk contributions depend on volatility and correlation.

**2. What do the risk contributions add up to?**

- A. The portfolio volatility
- B. The number of holdings
- C. 1 for each holding

> [!success]- Answer
> **A. The portfolio volatility** Euler's theorem for a function homogeneous of degree one.

**3. A holding has a negative marginal risk contribution. What happens if you add a little more?**

- A. Portfolio risk rises
- B. Portfolio risk falls
- C. Nothing changes

> [!success]- Answer
> **B. Portfolio risk falls** It acts as a hedge.

**4. When does inverse-volatility weighting give exactly equal risk contributions?**

- A. Always
- B. When all pairwise correlations are equal
- C. Only with two assets

> [!success]- Answer
> **B. When all pairwise correlations are equal** Different correlations need the full ERC solution.

**5. What does a risk-parity portfolio need as inputs?**

- A. Expected returns and covariances
- B. Only volatilities and correlations
- C. Only expected returns

> [!success]- Answer
> **B. Only volatilities and correlations** No expected returns, which is the source of its robustness.

---

Up: [[Academy Index]] · Previous: [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]] · Next: [[AC Q5.4 Factor models and hedging|Factor models and hedging]]
