---
tags: [academy, lesson]
lesson: q-mean-variance
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q5-01-mean-variance.lesson
---

# Q5.1 Mean–variance portfolios

> **In plain words:** Portfolio return and risk in matrix form, the diversification effect, the minimum-variance portfolio, the efficient frontier, the tangency portfolio with the highest Sharpe ratio, and the two-fund theorem, derived step by step with worked examples.

Up: [[Academy Index]] · Previous: [[AC Q4.10 Futures, basis and perpetual funding|Futures, basis and perpetual funding]] · Next: [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]]

| | |
|---|---|
| Path | Quant 5 · Portfolios and risk · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q5.1 · about the Portfolio window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]] and [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Leverage**: Position size divided by the deposit for it.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Why combine at all?
2. Portfolio return and risk
3. How far diversification goes
4. The minimum-variance portfolio
5. The efficient frontier
6. Adding cash: the tangency portfolio
7. What the theory leaves out
8. Work it by hand
9. Check yourself (5 questions)

## Step 1: Why combine at all?

The core path's lesson [[AC 6.13 Combining strategies|Combining strategies]] showed in the Portfolio window that two strategies with imperfectly correlated results give a smoother combined equity curve than either alone. This part of the track makes that exact, and turns it into a method for choosing weights.

Harry Markowitz (1952) framed the problem: an investor cares about **expected return** and **risk** (variance) of the whole portfolio, not of each holding alone. The question becomes: which combinations give the most return for a given risk?

We use $n$ assets (or strategies) with:

- weights $w \in \mathbb{R}^n$, summing to 1 ($\mathbf{1}^\top w = 1$),
- expected returns $\mu \in \mathbb{R}^n$,
- covariance matrix $\Sigma$ (lesson [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]]), with $\Sigma_{ij} = \rho_{ij}\sigma_i\sigma_j$.

## Step 2: Portfolio return and risk

Expected return is a weighted average, and variance is a **quadratic form**:

$$ \mu_p = w^\top \mu \qquad \sigma_p^2 = w^\top \Sigma\, w = \sum_{i}\sum_{j} w_i w_j \Sigma_{ij} $$

For two assets this expands to the formula from lesson [[AC Q1.4 Expectation, variance and correlation|Expectation, variance and correlation]]:

$$ \sigma_p^2 = w_1^2\sigma_1^2 + w_2^2\sigma_2^2 + 2w_1w_2\rho\,\sigma_1\sigma_2 $$

**Worked example.** Asset A: $\mu = 10\%$, $\sigma = 20\%$. Asset B: $\mu = 6\%$, $\sigma = 10\%$. Correlation $\rho = 0.2$. Half in each:

- $\mu_p = 0.5 \times 10\% + 0.5 \times 6\% = 8\%$
- $\sigma_p^2 = 0.25 \times 0.04 + 0.25 \times 0.01 + 2 \times 0.25 \times 0.2 \times 0.2 \times 0.1 = 0.01 + 0.0025 + 0.002 = 0.0145$
- $\sigma_p = 12.04\%$

The average of the two volatilities is 15 %, but the portfolio has only 12 %. Return averages linearly; risk does not. That gap is the **diversification benefit**, and it exists whenever $\rho < 1$.

> [!example] Exercise: Portfolio return and volatility
> Write `portfolio_stats(w, mu, cov)`: return `(expected_return, volatility)` of the portfolio with weights `w`, using the matrix formulas above (`w @ mu` and `w @ cov @ w`).
>
> Start from:
> ```python
> import numpy as np
>
> def portfolio_stats(w, mu, cov):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def portfolio_stats(w, mu, cov):
>     w, mu, cov = np.asarray(w, float), np.asarray(mu, float), np.asarray(cov, float)
>     return float(w @ mu), float(np.sqrt(w @ cov @ w))
> ```

## Step 3: How far diversification goes

Take $n$ assets with the same volatility $\sigma$ and the same pairwise correlation $\rho$, equally weighted. The variance is

$$ \sigma_p^2 = \frac{\sigma^2}{n} + \left(1 - \frac{1}{n}\right)\rho\,\sigma^2 \;\xrightarrow{\;n \to \infty\;}\; \rho\,\sigma^2 $$

The first term, the **idiosyncratic** risk, disappears as $n$ grows. The second, the **systematic** risk, does not. With $\rho = 0.5$, even infinitely many assets keep $\sqrt{0.5} \approx 71\%$ of the single-asset volatility.

That matters in crypto, where most coins are highly correlated with bitcoin (often 0.6 to 0.9): holding 30 altcoins diversifies far less than the count suggests. Strategies that trade **different** sources of return (trend, mean reversion, carry) usually have much lower correlations than different coins traded the same way.

> [!question] Practice: Volatility of an equally weighted basket
> In the app this gives a new task with new numbers each time.

## Step 4: The minimum-variance portfolio

Which weights give the lowest possible risk? Minimise $w^\top\Sigma w$ subject to $\mathbf{1}^\top w = 1$. With a Lagrange multiplier $\lambda$ (lesson [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]):

$$ \mathcal{L} = w^\top \Sigma w - \lambda(\mathbf{1}^\top w - 1) \qquad \nabla_w\mathcal{L} = 2\Sigma w - \lambda\mathbf{1} = 0 \;\Rightarrow\; w = \tfrac{\lambda}{2}\Sigma^{-1}\mathbf{1} $$

Choose $\lambda$ so the weights sum to 1:

$$ w_{\text{MV}} = \frac{\Sigma^{-1}\mathbf{1}}{\mathbf{1}^\top\Sigma^{-1}\mathbf{1}} $$

It needs no expected returns at all, only the covariance matrix. That makes it far more robust in practice than portfolios that need $\mu$, because expected returns are much harder to estimate than risks (lesson [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]]).

**Two-asset formula.** For two assets it simplifies to

$$ w_1 = \frac{\sigma_2^2 - \rho\sigma_1\sigma_2}{\sigma_1^2 + \sigma_2^2 - 2\rho\sigma_1\sigma_2} $$

With the worked example: $w_A = (0.01 - 0.004)/(0.04 + 0.01 - 0.008) = 0.006/0.042 = 14.3\%$. The lower-risk asset dominates, but A still gets some weight because its low correlation reduces total risk.

> [!example] Exercise: The minimum-variance portfolio
> Write `min_variance(cov)`: the weights $\Sigma^{-1}\mathbf{1} / (\mathbf{1}^\top\Sigma^{-1}\mathbf{1})$. Use `np.linalg.solve(cov, ones)` rather than an explicit inverse.
>
> Start from:
> ```python
> import numpy as np
>
> def min_variance(cov):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def min_variance(cov):
>     cov = np.asarray(cov, float)
>     x = np.linalg.solve(cov, np.ones(len(cov)))
>     return x / x.sum()
> ```

## Step 5: The efficient frontier

For each target return $m$, find the lowest-variance portfolio with $w^\top\mu = m$. Plotting volatility against return for all $m$ gives a curve: the left edge of everything achievable. Its upper half is the **efficient frontier**: no portfolio offers more return for the same risk.

Two facts make the frontier easy to compute:

- With only the two constraints (weights sum to 1, target return), the solution is linear in $m$: every frontier portfolio is a combination of **any two** frontier portfolios. This is the **two-fund theorem**.
- So computing two of them (for example the minimum-variance portfolio and one other) gives the whole frontier.

## Step 6: Adding cash: the tangency portfolio

Now allow a risk-free asset with return $r_f$. Mixing it with any risky portfolio $P$ gives a straight line from $(0, r_f)$ through $(\sigma_P, \mu_P)$. Its slope is the Sharpe ratio of $P$:

$$ \text{slope} = \frac{\mu_P - r_f}{\sigma_P} $$

The best line touches the frontier at the **tangency portfolio**, the risky portfolio with the highest Sharpe ratio:

$$ w_{\text{T}} = \frac{\Sigma^{-1}(\mu - r_f\mathbf{1})}{\mathbf{1}^\top\Sigma^{-1}(\mu - r_f\mathbf{1})} $$

The line is the **capital market line**. Every investor, whatever their appetite for risk, should hold the **same** risky portfolio and only choose how much cash or leverage to combine it with: **separation**. A cautious investor holds 50 % tangency and 50 % cash; an aggressive one 150 % tangency, borrowing the rest.

> [!info] Deriving the tangency weights
> Maximise $(w^\top\mu - r_f)/\sqrt{w^\top\Sigma w}$. Because the ratio does not change if $w$ is scaled, drop the constraint and set the gradient to zero. Writing $e = \mu - r_f\mathbf{1}$ and using $w^\top\mathbf{1} = 1$: $e\,(w^\top\Sigma w) = \Sigma w\,(w^\top e)$, so $\Sigma w \propto e$ and $w \propto \Sigma^{-1}e$. Normalising to sum 1 gives the formula. If $\mathbf{1}^\top\Sigma^{-1}e < 0$, the formula points to a short portfolio; that happens when $r_f$ is above the minimum-variance portfolio's return.

> [!example] Exercise: The maximum Sharpe portfolio
> Write `tangency(mu, cov, rf)`: the weights above. Then write `sharpe(w, mu, cov, rf)`. The check confirms that no random portfolio beats the tangency Sharpe ratio.
>
> Start from:
> ```python
> import numpy as np
>
> def tangency(mu, cov, rf):
>     raise NotImplementedError("Replace this line with your code")
>
> def sharpe(w, mu, cov, rf):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def tangency(mu, cov, rf):
>     mu, cov = np.asarray(mu, float), np.asarray(cov, float)
>     x = np.linalg.solve(cov, mu - rf)
>     return x / x.sum()
>
> def sharpe(w, mu, cov, rf):
>     w = np.asarray(w, float)
>     return float((w @ mu - rf) / np.sqrt(w @ cov @ w))
> ```

## Step 7: What the theory leaves out

Mean–variance optimisation is the foundation of the field and, used naively, a famous disappointment:

- It needs $\mu$, and expected returns estimated from history are extremely noisy (lesson [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]). The optimiser treats them as exact and bets heavily on the ones that look best, which are often the luckiest. Michaud called it an "error maximiser" (lesson [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]]).
- Variance treats upside and downside alike and ignores fat tails (lessons [[AC Q5.5 Value at risk and expected shortfall|Value at risk and expected shortfall]] and [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]]).
- Correlations rise in crises, exactly when diversification is needed (lesson [[AC Q5.8 When correlations change|When correlations change]]).
- It is a one-period model and ignores costs (lesson [[AC Q5.10 Building a portfolio in practice|Building a portfolio in practice]]).

The rest of this part deals with each of these.

## Step 8: Work it by hand

1. Two strategies each have 20 % volatility and correlation 0. What is the volatility of a 50/50 mix?
2. The same two strategies with correlation −1: which weights give zero risk?
3. Ten coins, each 80 % volatility, pairwise correlation 0.7, equally weighted. What is the portfolio volatility? What is the limit with infinitely many such coins?
4. Asset A has 8 % expected excess return and 16 % volatility, asset B 4 % and 8 %, correlation 0. Find the tangency weights. (Hint: with zero correlation, $w_i \propto (\mu_i - r_f)/\sigma_i^2$.)

> [!info] Solutions
> 1. $\sigma_p = \sqrt{0.25 \times 0.04 + 0.25 \times 0.04} = \sqrt{0.02} = 14.1\%$. Uncorrelated: the volatility falls by $1/\sqrt{2}$.
> 2. 50/50. With $\rho = -1$ and equal volatilities, $\sigma_p = |w_1\sigma_1 - w_2\sigma_2| = 0$ at equal weights.
> 3. $\sigma_p^2 = 0.64/10 + 0.9 \times 0.7 \times 0.64 = 0.064 + 0.4032 = 0.4672$, so $\sigma_p = 68.4\%$. The limit is $\sqrt{0.7 \times 0.64} = 66.9\%$. Ten correlated coins remove very little risk.
> 4. $0.08/0.0256 = 3.125$ and $0.04/0.0064 = 6.25$. Normalised: A $= 3.125/9.375 = 1/3$, B $= 2/3$. Both have a Sharpe ratio of 0.5 alone; together, uncorrelated, $\sqrt{0.5^2 + 0.5^2} = 0.71$.

## Check yourself

**1. A 50/50 portfolio of two assets with 20 % and 10 % volatility and correlation 0.2. Is its volatility 15 %?**

- A. Yes, the average
- B. No, less: about 12 %
- C. No, more

> [!success]- Answer
> **B. No, less: about 12 %** Volatility averages only when the correlation is 1.

**2. With very many equally weighted assets, each with volatility σ and pairwise correlation ρ, what volatility remains?**

- A. √ρ × σ
- B. 0
- C. σ / n

> [!success]- Answer
> **A. √ρ × σ** The idiosyncratic part vanishes; the common part stays.

**3. Why is the minimum-variance portfolio often more robust in practice than the tangency portfolio?**

- A. It has a higher Sharpe ratio
- B. It does not need estimates of expected returns, which are very noisy
- C. It always holds equal weights

> [!success]- Answer
> **B. It does not need estimates of expected returns, which are very noisy** It uses only the covariance matrix.

**4. What does the separation theorem say?**

- A. Every investor should hold only cash
- B. All investors hold the same risky portfolio and differ only in how much cash or leverage they add
- C. Risky and safe assets should never be mixed

> [!success]- Answer
> **B. All investors hold the same risky portfolio and differ only in how much cash or leverage they add** The tangency portfolio is the same for all; risk appetite sets the mix with cash.

**5. What is the slope of the capital market line?**

- A. The portfolio's volatility
- B. The tangency portfolio's Sharpe ratio
- C. The risk-free rate

> [!success]- Answer
> **B. The tangency portfolio's Sharpe ratio** Excess return per unit of volatility.

---

Up: [[Academy Index]] · Previous: [[AC Q4.10 Futures, basis and perpetual funding|Futures, basis and perpetual funding]] · Next: [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]]
