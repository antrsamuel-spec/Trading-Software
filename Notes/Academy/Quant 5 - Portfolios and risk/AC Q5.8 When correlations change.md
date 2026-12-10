---
tags: [academy, lesson]
lesson: q-correlation-regimes
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q5-08-correlation-regimes.lesson
---

# Q5.8 When correlations change

> **In plain words:** Correlations that rise in sell-offs, tracking them with exponentially weighted covariance, the statistical trap that makes correlations look higher in volatile periods even when they are not, tail dependence, and stress-testing a portfolio.

Up: [[Academy Index]] · Previous: [[AC Q5.7 Leverage, growth and the Kelly portfolio|Leverage, growth and the Kelly portfolio]] · Next: [[AC Q5.9 Measuring performance honestly|Measuring performance honestly]]

| | |
|---|---|
| Path | Quant 5 · Portfolios and risk · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q5.8 · about the Portfolio and Robustness tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q5.4 Factor models and hedging|Factor models and hedging]] and [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Diversification that disappears
2. Exponentially weighted covariance
3. The conditioning trap
4. Tail dependence
5. Stress testing
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Diversification that disappears

A portfolio's risk depends on correlations (lesson [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]]), and correlations are not constant. In calm markets, coins and strategies drift partly independently. In a crash, forced selling and liquidations hit everything at once, and correlations jump towards 1. Diversification is weakest exactly when it is needed.

Three tools help: tracking correlations as they change, understanding which apparent changes are real, and stress-testing for the moments when they all go to 1.

## Step 2: Exponentially weighted covariance

The EWMA variance of lesson [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]] extends directly to covariances. For a vector of returns $r_t$:

$$ \Sigma_t = \lambda\,\Sigma_{t-1} + (1 - \lambda)\,r_{t-1}r_{t-1}^\top $$

The correlation at each time follows from $\Sigma_t$: $\rho_t = \Sigma_{t,12}/\sqrt{\Sigma_{t,11}\Sigma_{t,22}}$. With $\lambda = 0.94$ it reacts within a few weeks. Multivariate GARCH models (such as DCC) refine this, but EWMA is the common workhorse.

> [!example] Exercise: An exponentially weighted correlation
> Write `ewma_corr(x, y, lam, start_cov)`: track the 2×2 covariance with the recursion above (the estimate for day `t` uses returns up to `t - 1`), starting from the 2×2 matrix `start_cov`, and return the array of correlations, one per day.
>
> Start from:
> ```python
> import numpy as np
>
> def ewma_corr(x, y, lam, start_cov):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def ewma_corr(x, y, lam, start_cov):
>     S = np.array(start_cov, float)
>     out = np.empty(len(x))
>     for t in range(len(x)):
>         out[t] = S[0, 1] / np.sqrt(S[0, 0] * S[1, 1])
>         r = np.array([x[t], y[t]])
>         S = lam * S + (1 - lam) * np.outer(r, r)
>     return out
> ```

## Step 3: The conditioning trap

You split history into calm and volatile days and find that correlations are much higher on volatile days. Is that proof that correlations rise in crises? Not by itself.

Boyer, Gibson and Loretan (1997) showed that **selecting** observations by the size of returns biases the correlation, even when the true correlation never changes. With a constant correlation $\rho$, choosing the days when asset 1 moves a lot inflates the conditional correlation towards 1; choosing quiet days pushes it towards 0. The same selection effect appears in lesson [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]] in another form.

So a correlation that "rises in sell-offs" may be partly real and partly an artefact of how the days were chosen. Real tests compare the observed conditional correlation with what a constant-correlation model would produce under the same selection, or use models such as DCC that estimate time variation directly.

> [!example] Exercise: Correlation conditional on big moves
> Write `conditional_corr(x, y, q)`: the correlation of `x` and `y` computed only on the days where `abs(x)` is above its `q` quantile. The check uses data with a **constant** true correlation of 0.5.
>
> Start from:
> ```python
> import numpy as np
>
> def conditional_corr(x, y, q):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def conditional_corr(x, y, q):
>     x, y = np.asarray(x, float), np.asarray(y, float)
>     keep = np.abs(x) > np.quantile(np.abs(x), q)
>     return float(np.corrcoef(x[keep], y[keep])[0, 1])
> ```

## Step 4: Tail dependence

Even with a correct correlation, the **shape** of the joint distribution matters. Two series can have the same correlation and very different chances of crashing **together**. The **tail dependence** asks: given that one asset has its worst 1 % day, how likely is the other to have its worst 1 % day too?

For jointly normal returns this probability falls towards zero as the threshold gets more extreme. Real crypto returns show strong joint crashes, which normal models with the same correlation miss. A Student t model with the same correlation has positive tail dependence: joint extremes stay likely however far into the tail you look.

> [!example] Exercise: Joint crashes
> Write `joint_tail(x, y, q)`: among the days when `x` is at or below its `q` quantile, the share of days when `y` is also at or below its own `q` quantile.
>
> Start from:
> ```python
> import numpy as np
>
> def joint_tail(x, y, q):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def joint_tail(x, y, q):
>     x, y = np.asarray(x, float), np.asarray(y, float)
>     bx, by = x <= np.quantile(x, q), y <= np.quantile(y, q)
>     return float((bx & by).sum() / bx.sum())
> ```

## Step 5: Stress testing

Because correlations and tails are unstable, risk managers also ask scenario questions that statistics cannot answer:

- **Historical scenarios**: what would today's portfolio have lost on the worst days of the past (March 2020, May 2021, the FTX collapse in November 2022)?
- **Hypothetical scenarios**: bitcoin −40 %, all correlations 1, funding rates flip, one exchange halts withdrawals.
- **Reverse stress test**: which scenario would cause a loss you cannot survive, and how plausible is it?

The Robustness tab's tests (resampling, cost shocks, parameter changes) are stress tests of a strategy; this lesson adds the portfolio view: assume diversification fails and check that the result is survivable.

## Step 6: Work it by hand

1. Two strategies with 20 % volatility each. At correlation 0.2, what is the volatility of a 50/50 mix? At correlation 0.9?
2. An EWMA covariance has $\lambda = 0.9$. Yesterday the covariance estimate was 0.0002 and the returns were +3 % and +2 %. What is today's estimate?
3. You find correlation 0.8 on the 5 % most volatile days and 0.4 overall. What must you check before concluding that correlations rise in stress?
4. A portfolio is 50 % bitcoin and 50 % in three altcoins with beta 1.5. Bitcoin falls 30 % in a day and the altcoins follow their beta. What is the portfolio loss?

> [!info] Solutions
> 1. $\sqrt{0.25 \times 0.04 \times 2 + 2 \times 0.25 \times 0.2 \times 0.04} = \sqrt{0.024} = 15.5\%$. At 0.9: $\sqrt{0.02 + 0.018} = \sqrt{0.038} = 19.5\%$: almost no diversification left.
> 2. $0.9 \times 0.0002 + 0.1 \times 0.03 \times 0.02 = 0.00018 + 0.00006 = 0.00024$.
> 3. Whether a constant correlation of 0.4 would also look like 0.8 when only the most volatile days are selected (the conditioning bias).
> 4. $0.5 \times 30\% + 0.5 \times 45\% = 37.5\%$.

## Check yourself

**1. Why is diversification weakest in a crash?**

- A. Forced selling and liquidations push correlations towards 1
- B. Because volatility falls
- C. Because returns become normal

> [!success]- Answer
> **A. Forced selling and liquidations push correlations towards 1** Everything is sold at once.

**2. Correlation on high-volatility days is higher than overall. Does that prove correlations change?**

- A. Yes
- B. Not alone: selecting days by size inflates correlation even when it is constant
- C. No, correlations never change

> [!success]- Answer
> **B. Not alone: selecting days by size inflates correlation even when it is constant** The conditioning bias.

**3. What does tail dependence measure?**

- A. The average correlation
- B. How likely joint extreme moves are, given an extreme move in one asset
- C. The volatility of the tails

> [!success]- Answer
> **B. How likely joint extreme moves are, given an extreme move in one asset** Normal distributions have none; fat-tailed ones can have a lot.

**4. What does an EWMA covariance with λ = 0.94 do after a sudden change in correlation?**

- A. It adapts within a few weeks
- B. It never changes
- C. It changes instantly

> [!success]- Answer
> **A. It adapts within a few weeks** Its memory is about 17 days.

**5. What is a reverse stress test?**

- A. Running a stress test backwards in time
- B. Finding which scenario would cause an unsurvivable loss and judging its plausibility
- C. Testing only profitable scenarios

> [!success]- Answer
> **B. Finding which scenario would cause an unsurvivable loss and judging its plausibility** Start from the outcome you cannot accept.

---

Up: [[Academy Index]] · Previous: [[AC Q5.7 Leverage, growth and the Kelly portfolio|Leverage, growth and the Kelly portfolio]] · Next: [[AC Q5.9 Measuring performance honestly|Measuring performance honestly]]
