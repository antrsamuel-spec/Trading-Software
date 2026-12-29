---
tags: [academy, lesson]
lesson: q-var-es
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q5-05-var-es.lesson
---

# Q5.5 Value at risk and expected shortfall

> **In plain words:** Measuring tail risk with value at risk and expected shortfall, the historical, parametric and Monte Carlo methods, why normal assumptions understate crypto tails, scaling over time, and backtesting a risk model by counting exceptions.

Up: [[Academy Index]] · Previous: [[AC Q5.4 Factor models and hedging|Factor models and hedging]] · Next: [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]]

| | |
|---|---|
| Path | Quant 5 · Portfolios and risk · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q5.5 · about the Portfolio window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.3 Random variables and distributions|Random variables and distributions]] and [[AC Q3.6 GARCH volatility models|GARCH volatility models]]

> [!abstract]- Words used here
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Beyond volatility
2. Historical simulation
3. Parametric VaR and ES
4. Time scaling
5. Is the risk model right? Backtesting VaR
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Beyond volatility

Volatility treats a 10 % gain and a 10 % loss alike and says little about rare extremes. Risk managers want to know about the **left tail**: how bad can a bad day get?

**Value at risk** (VaR) at confidence level $1 - \alpha$ is the loss that is exceeded only with probability $\alpha$ over a given horizon:

$$ P\big(L > \operatorname{VaR}_\alpha\big) = \alpha $$

A one-day 99 % VaR of 5 % says: on 99 days out of 100, the loss is below 5 %. It does **not** say how bad the remaining day is.

**Expected shortfall** (ES, also called CVaR) answers that: the average loss **given** that VaR is exceeded:

$$ \operatorname{ES}_\alpha = E\big[L \mid L \ge \operatorname{VaR}_\alpha\big] $$

ES is always at least VaR. Since 2016, bank regulators use 97.5 % ES instead of 99 % VaR, because ES sees the size of tail losses and VaR does not.

## Step 2: Historical simulation

The simplest method takes the last $N$ returns as the distribution of tomorrow's return. The 99 % VaR is (minus) the 1 % quantile of the returns; ES is the average of the returns at or below it.

**Worked example.** With 500 daily returns, the 1 % tail has 5 observations. If the five worst returns are −9 %, −7.5 %, −7 %, −6.2 % and −6 %, then VaR is about 6 % (the boundary of the tail) and ES is the average, 7.1 %.

Strengths: no distributional assumption, fat tails and skew included. Weaknesses: the tail rests on a handful of points, and the window decides everything. A window without a crash shows no crash risk (lesson [[AC Q2.4 The bootstrap and permutation tests|The bootstrap and permutation tests]]).

> [!example] Exercise: Historical VaR and ES
> Write `hist_var_es(returns, alpha=0.01)`: return `(var, es)` as **positive** loss numbers. VaR is minus the `alpha` quantile of the returns (`np.quantile`); ES is minus the average of the returns less than or equal to that quantile.
>
> Start from:
> ```python
> import numpy as np
>
> def hist_var_es(returns, alpha=0.01):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def hist_var_es(returns, alpha=0.01):
>     r = np.asarray(returns, float)
>     q = np.quantile(r, alpha)
>     return float(-q), float(-r[r <= q].mean())
> ```

## Step 3: Parametric VaR and ES

Assume returns are normal with mean $\mu$ and volatility $\sigma$. With $z_\alpha = \Phi^{-1}(1-\alpha)$ and $\varphi$ the normal density:

$$ \operatorname{VaR}_\alpha = z_\alpha\,\sigma - \mu \qquad \operatorname{ES}_\alpha = \sigma\,\frac{\varphi(z_\alpha)}{\alpha} - \mu $$

For 99 %, $z = 2.326$ and $\varphi(z)/\alpha = 2.665$. With daily $\mu \approx 0$: VaR is $2.33\sigma$, ES is $2.67\sigma$. Combined with a GARCH volatility forecast (lesson [[AC Q3.6 GARCH volatility models|GARCH volatility models]]), this gives a VaR that reacts to the current regime.

> [!question] Practice: Normal 99 % value at risk
> In the app this gives a new task with new numbers each time.

The normal assumption is the weak point. For a Student t with 3 to 4 degrees of freedom (lesson [[AC Q2.2 Maximum likelihood|Maximum likelihood]]), scaled to the same volatility, the 99 % VaR is similar, but the 99.9 % VaR and the ES are much larger. Normal models are most wrong exactly where risk management matters most.

> [!example] Exercise: Normal against fat-tailed tails
> Write `normal_var_es(sigma, alpha)`: the parametric VaR and ES with $\mu = 0$, using `NormalDist`. Then write `tail_ratio(rng, nu, alpha, n=400_000)`: draw `n` Student t values with `nu` degrees of freedom, scaled to unit variance (multiply by $\sqrt{(\nu-2)/\nu}$), and return the historical ES divided by the normal ES for $\sigma = 1$.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def normal_var_es(sigma, alpha):
>     raise NotImplementedError("Replace this line with your code")
>
> def tail_ratio(rng, nu, alpha, n=400_000):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def normal_var_es(sigma, alpha):
>     nd = NormalDist()
>     z = nd.inv_cdf(1 - alpha)
>     return z * sigma, sigma * nd.pdf(z) / alpha
>
> def tail_ratio(rng, nu, alpha, n=400_000):
>     x = rng.standard_t(nu, n) * np.sqrt((nu - 2) / nu)
>     q = np.quantile(x, alpha)
>     return float(-x[x <= q].mean() / normal_var_es(1.0, alpha)[1])
> ```

## Step 4: Time scaling

A 10-day VaR is often computed as $\sqrt{10}$ times the 1-day VaR. That needs independent, identically distributed returns, the same assumption as for volatility scaling (lesson [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]). With volatility clustering, a 10-day horizon starting in a storm is riskier than $\sqrt{10}$ suggests (lesson [[AC Q3.6 GARCH volatility models|GARCH volatility models]]); with fat tails, sums become more normal as the horizon grows, so the square-root rule overstates the shape of the tail. Simulating paths with a fitted volatility model (**Monte Carlo VaR**) handles both.

## Step 5: Is the risk model right? Backtesting VaR

A 99 % VaR should be exceeded on about 1 % of days. Count the **exceptions** $x$ over $T$ days. Kupiec's **proportion-of-failures** test compares the observed rate $\hat{p} = x/T$ with $p = \alpha$ using a likelihood ratio (lesson [[AC Q2.2 Maximum likelihood|Maximum likelihood]]):

$$ \text{LR} = -2\ln\frac{(1-p)^{T-x}p^{x}}{(1-\hat{p})^{T-x}\hat{p}^{x}} $$

Under a correct model, LR is approximately chi-squared with 1 degree of freedom: reject above 3.84 at 5 %. Exceptions should also not **cluster**; a model with the right count but all exceptions in one month is still wrong (Christoffersen's test checks this).

> [!example] Exercise: Counting VaR exceptions
> Write `kupiec_lr(x, T, p)`: the likelihood ratio above for `x` exceptions in `T` days at exception probability `p`. Handle `x = 0` (the $\hat{p}^x$ terms become 1). Return the statistic.
>
> Start from:
> ```python
> import math
>
> def kupiec_lr(x, T, p):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def kupiec_lr(x, T, p):
>     ph = x / T
>     ll0 = (T - x) * math.log(1 - p) + (x * math.log(p) if x else 0.0)
>     ll1 = ((T - x) * math.log(1 - ph) if x < T else 0.0) + (x * math.log(ph) if x else 0.0)
>     return -2 * (ll0 - ll1)
> ```

> [!warning] Careful
> VaR is not a worst case. It says nothing about the size of losses beyond it, and portfolios can be built (for example by selling far out-of-the-money options) that have a low VaR and a catastrophic ES. Always look at ES and at stress scenarios: what happens to the portfolio if bitcoin falls 40 % in a day and correlations go to 1?

## Step 6: Work it by hand

1. Daily volatility is 3 %, mean zero. What are the normal 99 % VaR and ES?
2. Over 250 days, a 99 % VaR model has 7 exceptions. How many were expected? Is 7 suspicious? (Compute the Kupiec statistic using $\ln$.)
3. A portfolio of 200,000 has a one-day 99 % VaR of 4 %. What is the loss threshold in money? Under the square-root rule, what is the 10-day VaR?
4. Why is the sum of two portfolios' VaRs not always at least the VaR of the combined portfolio, while for ES it always is?

> [!info] Solutions
> 1. VaR $= 2.326 \times 3\% = 6.98\%$; ES $= 2.665 \times 3\% = 8.00\%$.
> 2. Expected 2.5. $\hat{p} = 0.028$. LR $= -2[(243)\ln 0.99 + 7\ln 0.01 - 243\ln 0.972 - 7\ln 0.028] \approx -2[-2.442 - 32.236 + 6.901 + 25.028] = 5.50 > 3.84$. Yes: the model likely understates risk.
> 3. $0.04 \times 200{,}000 = 8{,}000$. 10-day: $8{,}000 \times \sqrt{10} \approx 25{,}300$, assuming independent days.
> 4. VaR is not **subadditive**: combining two positions can produce a VaR larger than the sum (typical with concentrated, option-like tail risks), which punishes diversification. ES is a **coherent** risk measure: the ES of a combination never exceeds the sum of the ESs.

## Check yourself

**1. A one-day 99 % VaR is 5 %. What does that mean?**

- A. On about 99 days out of 100, the loss is below 5 %
- B. The loss will never exceed 5 %
- C. The average loss is 5 %

> [!success]- Answer
> **A. On about 99 days out of 100, the loss is below 5 %** It is a quantile, not a worst case.

**2. What does expected shortfall add over VaR?**

- A. Nothing, they are the same
- B. The average size of the losses beyond VaR
- C. The probability of a loss

> [!success]- Answer
> **B. The average size of the losses beyond VaR** It looks inside the tail.

**3. For fat-tailed returns with the same volatility, how does the normal model's 99.9 % ES compare with reality?**

- A. It is too high
- B. It is too low, often by a large margin
- C. It is exact

> [!success]- Answer
> **B. It is too low, often by a large margin** Normal tails are far too thin.

**4. A 99 % VaR model has 13 exceptions in 500 days. What do you conclude?**

- A. The model is correct
- B. The model understates risk (Kupiec LR above 3.84)
- C. The model is too conservative

> [!success]- Answer
> **B. The model understates risk (Kupiec LR above 3.84)** About 5 exceptions were expected.

**5. Why did regulators switch from VaR to expected shortfall?**

- A. ES is easier to compute
- B. ES accounts for the size of tail losses and rewards diversification
- C. VaR needs more data

> [!success]- Answer
> **B. ES accounts for the size of tail losses and rewards diversification** ES is coherent; VaR is not.

---

Up: [[Academy Index]] · Previous: [[AC Q5.4 Factor models and hedging|Factor models and hedging]] · Next: [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]]
