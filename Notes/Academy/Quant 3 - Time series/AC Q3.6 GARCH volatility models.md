---
tags: [academy, lesson]
lesson: q-garch
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q3-06-garch.lesson
---

# Q3.6 GARCH volatility models

> **In plain words:** The GARCH(1,1) model, persistence and the long-run variance, forecasting volatility over several days, fitting by maximum likelihood, and the leverage effect.

Up: [[Academy Index]] · Previous: [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]] · Next: [[AC Q3.7 Structural breaks and regimes|Structural breaks and regimes]]

| | |
|---|---|
| Path | Quant 3 · Time series · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q3.6 · about the Research window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]] and [[AC Q2.2 Maximum likelihood|Maximum likelihood]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Squeeze**: A very quiet stretch, or traders forced to buy back (the lesson says which).
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. From EWMA to GARCH
2. The long-run variance
3. Forecasting several days ahead
4. Fitting GARCH by maximum likelihood
5. The leverage effect
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: From EWMA to GARCH

EWMA (lesson [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]]) has one weakness: its forecasts never return to a normal level. After a crash, it predicts high volatility forever, until new calm data arrive. Real volatility mean-reverts.

**GARCH(1,1)** (Bollerslev, 1986) adds a constant that pulls the variance towards a long-run level:

$$ \sigma_t^2 = \omega + \alpha\,r_{t-1}^2 + \beta\,\sigma_{t-1}^2 \qquad \omega > 0,\; \alpha, \beta \ge 0,\; \alpha + \beta < 1 $$

- $\alpha$: how strongly a new shock moves the variance.
- $\beta$: how much of yesterday's variance carries over.
- $\alpha + \beta$: the **persistence**. Daily data typically give 0.95 to 0.99: shocks to volatility fade slowly.

EWMA is the special case $\omega = 0$, $\alpha = 1 - \lambda$, $\beta = \lambda$, persistence exactly 1.

## Step 2: The long-run variance

Take expectations in a stationary state, where $E[\sigma_t^2] = E[r_t^2] = \bar{\sigma}^2$:

$$ \bar{\sigma}^2 = \omega + (\alpha + \beta)\,\bar{\sigma}^2 \quad\Longrightarrow\quad \bar{\sigma}^2 = \frac{\omega}{1 - \alpha - \beta} $$

That is the level the model's forecasts return to, and it exists only when $\alpha + \beta < 1$.

> [!question] Practice: Long-run volatility of a GARCH model
> In the app this gives a new task with new numbers each time.

## Step 3: Forecasting several days ahead

Because the expected squared return equals the variance, the $k$-step forecast decays geometrically to the long-run level, just like the AR(1) forecast of lesson [[AC Q3.3 AR, MA and ARMA models|AR, MA and ARMA models]]:

$$ E[\sigma_{t+k}^2] = \bar{\sigma}^2 + (\alpha + \beta)^{k-1}\left(\sigma_{t+1}^2 - \bar{\sigma}^2\right) $$

The variance of a $K$-day return is the sum of the daily forecasts. After a shock, it is larger than $K$ times today's long-run variance, and the square-root-of-time rule understates the risk. In calm periods it overstates it.

The half-life of a volatility shock is $\ln 0.5 / \ln(\alpha + \beta)$: about 14 days for a persistence of 0.95, 69 days for 0.99.

> [!example] Exercise: The GARCH(1,1) variance and its forecast
> Write `garch_var(r, omega, alpha, beta)`: an array whose element $t$ is $\sigma_t^2$, the variance known before return $t$. Start at the long-run variance and update with the formula. Then write `garch_forecast(next_var, omega, alpha, beta, k)`: the array of forecasts $E[\sigma_{t+1}^2], \dots, E[\sigma_{t+k}^2]$, where `next_var` is $\sigma_{t+1}^2$.
>
> Start from:
> ```python
> import numpy as np
>
> def garch_var(r, omega, alpha, beta):
>     raise NotImplementedError("Replace this line with your code")
>
> def garch_forecast(next_var, omega, alpha, beta, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def garch_var(r, omega, alpha, beta):
>     r = np.asarray(r, dtype=float)
>     v = np.empty(len(r))
>     v[0] = omega / (1 - alpha - beta)
>     for t in range(1, len(r)):
>         v[t] = omega + alpha * r[t - 1] ** 2 + beta * v[t - 1]
>     return v
>
> def garch_forecast(next_var, omega, alpha, beta, k):
>     lr = omega / (1 - alpha - beta)
>     p = alpha + beta
>     return lr + p ** np.arange(k) * (next_var - lr)
> ```

## Step 4: Fitting GARCH by maximum likelihood

If $r_t = \sigma_t z_t$ with $z_t \sim N(0,1)$, each return has a normal density with its own variance, and the log-likelihood (lesson [[AC Q2.2 Maximum likelihood|Maximum likelihood]]) is

$$ \ell(\omega, \alpha, \beta) = -\frac{1}{2}\sum_{t}\left(\ln(2\pi) + \ln\sigma_t^2 + \frac{r_t^2}{\sigma_t^2}\right) $$

There is no closed form: compute $\sigma_t^2$ with the recursion for candidate parameters and maximise numerically. A common trick is **variance targeting**: fix $\bar{\sigma}^2$ at the sample variance, set $\omega = \bar{\sigma}^2(1 - \alpha - \beta)$, and search only over $\alpha$ and $\beta$.

Standardised residuals $r_t / \sigma_t$ of a good fit look much closer to normal than the raw returns, but usually still have fat tails; a Student t for $z_t$ fits better.

> [!example] Exercise: Fitting GARCH on a grid
> Write `garch_loglik(r, alpha, beta)` using variance targeting (long-run variance = `r.var()`), the recursion starting at the long-run variance, and the normal log-likelihood above. Then write `fit_garch(r)`: search `alpha` in `np.arange(0.02, 0.21, 0.02)` and `beta` in `np.arange(0.70, 0.99, 0.02)`, skipping pairs with `alpha + beta >= 0.999`, and return the best `(alpha, beta)`.
>
> Start from:
> ```python
> import numpy as np
>
> def garch_loglik(r, alpha, beta):
>     raise NotImplementedError("Replace this line with your code")
>
> def fit_garch(r):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def garch_loglik(r, alpha, beta):
>     r = np.asarray(r, dtype=float)
>     lr = r.var()
>     omega = lr * (1 - alpha - beta)
>     v = np.empty(len(r))
>     v[0] = lr
>     for t in range(1, len(r)):
>         v[t] = omega + alpha * r[t - 1] ** 2 + beta * v[t - 1]
>     return float(-0.5 * np.sum(np.log(2 * np.pi) + np.log(v) + r ** 2 / v))
>
> def fit_garch(r):
>     best, best_ll = None, -np.inf
>     for a in np.arange(0.02, 0.21, 0.02):
>         for b in np.arange(0.70, 0.99, 0.02):
>             if a + b >= 0.999:
>                 continue
>             ll = garch_loglik(r, a, b)
>             if ll > best_ll:
>                 best, best_ll = (float(a), float(b)), ll
>     return best
> ```

## Step 5: The leverage effect

In stock markets, falling prices raise volatility more than rising prices do: the **leverage effect**. **GJR-GARCH** adds a term $\gamma\,r_{t-1}^2\,\mathbf{1}[r_{t-1} < 0]$ for it. In crypto the asymmetry is weaker and sometimes reversed: sharp rallies with short squeezes can be as volatile as sell-offs. Fit, do not assume.

## Step 6: Putting it together

**Worked example.** A GARCH(1,1) with $\omega = 0.000002$, $\alpha = 0.08$, $\beta = 0.90$.

- Persistence $\alpha + \beta = 0.98$. Long-run variance $\omega/(1 - 0.98) = 0.0001$: 1 % a day.
- Today's variance is 0.0004 (2 %). The $h$-day-ahead forecast is $0.0001 + 0.98^{h-1}(0.0004 - 0.0001)$. Ten days ahead: $0.0001 + 0.98^9 \times 0.0003 = 0.000350$, so 1.87 %.
- A shock fades by half in $\ln 0.5/\ln 0.98 = 34$ days.

For the risk of the **next ten days together**, add the ten daily variance forecasts. That is less than ten times today's variance and more than ten times the long-run one.

> [!example] Exercise: Volatility over a horizon
> Write `horizon_vol(var1, omega, alpha, beta, H)`: the standard deviation of the sum of the next `H` daily returns, $\sqrt{\sum_{k=0}^{H-1} \left[\bar\sigma^2 + (\alpha+\beta)^k(\text{var1} - \bar\sigma^2)\right]}$, where `var1` is the forecast for tomorrow and $\bar\sigma^2 = \omega/(1-\alpha-\beta)$.
>
> Start from:
> ```python
> import numpy as np
>
> def horizon_vol(var1, omega, alpha, beta, H):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def horizon_vol(var1, omega, alpha, beta, H):
>     p = alpha + beta
>     lr = omega / (1 - p)
>     k = np.arange(H)
>     return float(np.sqrt(np.sum(lr + p ** k * (var1 - lr))))
> ```

## Step 7: Work it by hand

1. $\omega = 0.000002$, $\alpha = 0.08$, $\beta = 0.90$: what is the long-run daily volatility?
2. What is the half-life of a volatility shock in that model?
3. Today's variance is 0.0004. What is the variance forecast ten days ahead?
4. What happens when $\alpha + \beta = 1$?

> [!info] Solutions
> 1. $\sqrt{0.000002/0.02} = \sqrt{0.0001} = 1\%$.
> 2. $\ln 0.5/\ln 0.98 = 34$ days.
> 3. $0.0001 + 0.98^9 \times 0.0003 = 0.000350$.
> 4. There is no long-run variance and shocks never fade (integrated GARCH). EWMA is this case with $\omega = 0$.

## Check yourself

**1. A GARCH(1,1) has α = 0.05 and β = 0.93. What is the persistence?**

- A. 0.05
- B. 0.98
- C. 0.88

> [!success]- Answer
> **B. 0.98** Persistence is α + β.

**2. ω = 0.00002, α = 0.1, β = 0.88. What is the long-run daily variance?**

- A. 0.001 (about 3.2 % daily volatility)
- B. 0.00002
- C. 0.02

> [!success]- Answer
> **A. 0.001 (about 3.2 % daily volatility)** 0.00002 / (1 − 0.98) = 0.001.

**3. Why does EWMA's forecast never return to a normal level?**

- A. Because λ is too small
- B. Because it has persistence exactly 1 and no long-run constant
- C. Because it uses squared returns

> [!success]- Answer
> **B. Because it has persistence exactly 1 and no long-run constant** GARCH's ω and α + β < 1 make forecasts mean-revert.

**4. Just after a market shock, how does the square-root-of-time rule compare with a GARCH forecast of 10-day risk?**

- A. It overstates the risk
- B. It understates the risk, because it ignores that volatility stays high for a while
- C. They agree

> [!success]- Answer
> **B. It understates the risk, because it ignores that volatility stays high for a while** The daily forecasts are above the long-run level and decay slowly.

**5. Persistence is 0.99. What is the half-life of a volatility shock?**

- A. 1 day
- B. 7 days
- C. About 69 days

> [!success]- Answer
> **C. About 69 days** ln 0.5 / ln 0.99 ≈ 69.

---

Up: [[Academy Index]] · Previous: [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]] · Next: [[AC Q3.7 Structural breaks and regimes|Structural breaks and regimes]]
