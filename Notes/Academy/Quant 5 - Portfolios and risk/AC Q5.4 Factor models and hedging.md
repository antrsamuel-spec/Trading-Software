---
tags: [academy, lesson]
lesson: q-factor-models
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q5-04-factor-models.lesson
---

# Q5.4 Factor models and hedging

> **In plain words:** The CAPM and beta, multi-factor models, building a covariance matrix from a few factors, statistical factors from principal components, splitting risk into factor and specific parts, and hedging out market exposure.

Up: [[Academy Index]] · Previous: [[AC Q5.3 Risk contributions and risk parity|Risk contributions and risk parity]] · Next: [[AC Q5.5 Value at risk and expected shortfall|Value at risk and expected shortfall]]

| | |
|---|---|
| Path | Quant 5 · Portfolios and risk · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q5.4 · about the Portfolio window and Research window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.5 Linear regression|Linear regression]] and [[AC Q5.3 Risk contributions and risk parity|Risk contributions and risk parity]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. A few forces drive many prices
2. The CAPM
3. The factor covariance matrix
4. Statistical factors: principal components
5. Hedging factor exposure
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: A few forces drive many prices

Fifty coins have 1,225 pairwise correlations, but they are not 1,225 independent facts. Most of the co-movement comes from a few common forces: the overall crypto market (essentially bitcoin), risk appetite, sector themes. A **factor model** writes each return as exposure to a few factors plus a part specific to the asset:

$$ r_i = \alpha_i + \beta_{i1}f_1 + \dots + \beta_{ik}f_k + \varepsilon_i $$

with the specific parts $\varepsilon_i$ assumed uncorrelated with the factors and with each other.

## Step 2: The CAPM

The **capital asset pricing model** (Sharpe, 1964) is the one-factor case, derived from the separation theorem of lesson [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]]: if everyone holds the tangency portfolio, it must be the market portfolio, and each asset's expected excess return is proportional to its beta to the market:

$$ E[r_i] - r_f = \beta_i\,\big(E[r_m] - r_f\big) \qquad \beta_i = \frac{\operatorname{Cov}(r_i, r_m)}{\operatorname{Var}(r_m)} $$

Only market risk is rewarded; specific risk can be diversified away and earns nothing. Empirically the CAPM fits poorly (low-beta assets have historically done better than it predicts), but its language is universal: **beta** is exposure to the market, **alpha** (lesson [[AC Q2.5 Linear regression|Linear regression]]) is return not explained by factor exposures.

## Step 3: The factor covariance matrix

If returns follow a factor model with exposure matrix $B$ ($n \times k$), factor covariance $\Sigma_f$ ($k \times k$) and specific variances on a diagonal $D$, then

$$ \Sigma = B\,\Sigma_f\,B^\top + D $$

For 50 assets and 3 factors this needs $50 \times 3 + 6 + 50 = 206$ numbers instead of 1,275. Fewer parameters, less estimation error (lesson [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]]), and the matrix is always invertible because $D$ is positive.

Portfolio risk splits cleanly into a **factor** part and a **specific** part:

$$ \sigma_p^2 = \underbrace{(B^\top w)^\top\Sigma_f\,(B^\top w)}_{\text{factor}} + \underbrace{w^\top D\,w}_{\text{specific}} $$

$B^\top w$ is the portfolio's exposure to each factor. A "diversified" altcoin basket with a combined beta of 1.3 to bitcoin is, to a first approximation, 1.3 bitcoins plus noise.

> [!example] Exercise: A factor covariance matrix
> Write `factor_cov(B, Sf, d)`: $B\Sigma_f B^\top + \operatorname{diag}(d)$. Then write `risk_split(w, B, Sf, d)`: return `(factor_share, specific_share)` of the portfolio variance.
>
> Start from:
> ```python
> import numpy as np
>
> def factor_cov(B, Sf, d):
>     raise NotImplementedError("Replace this line with your code")
>
> def risk_split(w, B, Sf, d):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def factor_cov(B, Sf, d):
>     B, Sf = np.asarray(B, float), np.asarray(Sf, float)
>     return B @ Sf @ B.T + np.diag(np.asarray(d, float))
>
> def risk_split(w, B, Sf, d):
>     w, B, Sf, d = (np.asarray(a, float) for a in (w, B, Sf, d))
>     x = B.T @ w
>     fac = x @ Sf @ x
>     spec = (w ** 2 * d).sum()
>     return float(fac / (fac + spec)), float(spec / (fac + spec))
> ```

## Step 4: Statistical factors: principal components

When you do not know the factors, extract them from the data. The eigenvectors of the correlation matrix (lesson [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]]) are the **principal components**: uncorrelated portfolios ordered by how much variance they explain. In crypto, the first component (roughly "everything moves together") typically explains 50–70 % of the variance of a basket of large coins; in stocks, 30–40 %.

The share of variance explained by the first component is a useful **concentration** gauge: when it jumps, diversification has collapsed (lesson [[AC Q5.8 When correlations change|When correlations change]]).

> [!example] Exercise: The first principal component
> Write `first_pc_share(returns)`: the share of total variance explained by the largest eigenvalue of the **correlation** matrix of the columns of `returns` (`np.corrcoef(returns, rowvar=False)`, `np.linalg.eigvalsh`). The eigenvalues of a correlation matrix add up to the number of assets.
>
> Start from:
> ```python
> import numpy as np
>
> def first_pc_share(returns):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def first_pc_share(returns):
>     c = np.corrcoef(np.asarray(returns, float), rowvar=False)
>     ev = np.linalg.eigvalsh(c)
>     return float(ev[-1] / ev.sum())
> ```

## Step 5: Hedging factor exposure

A strategy that buys "strong" altcoins will mostly carry market beta. To isolate its alpha, **hedge** the beta: short $\beta_p$ units of the factor for each unit of the portfolio. The hedged return is

$$ r_{\text{hedged}} = r_p - \beta_p\,r_m $$

Its variance falls from $\beta_p^2\sigma_m^2 + \sigma_\varepsilon^2$ to roughly $\sigma_\varepsilon^2$, and what remains is the part you claim to forecast. If the hedged returns have no edge left, the strategy was a leveraged bet on the market.

Hedge ratios are estimates too: betas drift (lesson [[AC Q3.9 State-space models and the Kalman filter|State-space models and the Kalman filter]] showed a filter for that), and they rise in sell-offs.

> [!example] Exercise: Hedging market beta
> Write `hedge(r_p, r_m)`: estimate $\beta_p$ by least squares with a constant, and return `(beta, hedged_returns)` with $r_p - \beta_p r_m$.
>
> Start from:
> ```python
> import numpy as np
>
> def hedge(r_p, r_m):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def hedge(r_p, r_m):
>     r_p, r_m = np.asarray(r_p, float), np.asarray(r_m, float)
>     beta = np.cov(r_p, r_m)[0, 1] / r_m.var(ddof=1)
>     return float(beta), r_p - beta * r_m
> ```

> [!question] Practice: Size of a beta hedge
> In the app this gives a new task with new numbers each time.

## Step 6: Work it by hand

1. A coin has beta 1.4 to bitcoin. Bitcoin's volatility is 60 %, the coin's specific volatility 50 %. What is the coin's total volatility?
2. What share of that coin's variance is market risk?
3. You hold a basket with beta 1.2 worth 50,000. How much bitcoin do you short to be market-neutral?
4. The CAPM says the market's expected excess return is 6 % and a coin has beta 1.5. What expected excess return does the CAPM give it? What would its alpha be if it actually earns 12 %?

> [!info] Solutions
> 1. $\sqrt{1.4^2 \times 0.36 + 0.25} = \sqrt{0.7056 + 0.25} = \sqrt{0.9556} = 97.8\%$.
> 2. $0.7056/0.9556 = 73.8\%$.
> 3. $1.2 \times 50{,}000 = 60{,}000$ of bitcoin short.
> 4. $1.5 \times 6\% = 9\%$. Alpha $= 12\% - 9\% = 3\%$.

## Check yourself

**1. What does the CAPM say is rewarded with extra expected return?**

- A. Total volatility
- B. Exposure to the market (beta)
- C. Specific risk

> [!success]- Answer
> **B. Exposure to the market (beta)** Specific risk can be diversified away, so it earns nothing in the CAPM.

**2. Why does a factor model reduce estimation error in the covariance matrix?**

- A. It needs far fewer parameters than the full sample matrix
- B. It ignores correlations
- C. It uses more data

> [!success]- Answer
> **A. It needs far fewer parameters than the full sample matrix** 206 instead of 1,275 numbers for 50 assets and 3 factors.

**3. The first principal component of a coin basket jumps from 55 % to 80 % of variance. What does that mean?**

- A. The coins became less correlated
- B. Diversification within the basket has largely disappeared
- C. One coin became more volatile

> [!success]- Answer
> **B. Diversification within the basket has largely disappeared** Everything is moving together.

**4. A strategy's hedged returns show no edge. What was the strategy?**

- A. A good alpha strategy
- B. Mostly a leveraged bet on the market
- C. Market-neutral already

> [!success]- Answer
> **B. Mostly a leveraged bet on the market** The return came from beta, not alpha.

**5. A basket has beta 0.8 and is worth 100,000. What hedge makes it market-neutral?**

- A. Short 100,000 of the market
- B. Short 80,000 of the market
- C. Long 80,000 of the market

> [!success]- Answer
> **B. Short 80,000 of the market** Short β × value.

---

Up: [[Academy Index]] · Previous: [[AC Q5.3 Risk contributions and risk parity|Risk contributions and risk parity]] · Next: [[AC Q5.5 Value at risk and expected shortfall|Value at risk and expected shortfall]]
