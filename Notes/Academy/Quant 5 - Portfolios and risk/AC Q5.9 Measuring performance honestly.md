---
tags: [academy, lesson]
lesson: q-performance
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q5-09-performance.lesson
---

# Q5.9 Measuring performance honestly

> **In plain words:** Sharpe, Sortino and information ratios and what each hides, annualising correctly when returns are autocorrelated, the probabilistic Sharpe ratio that accounts for track length, skew and fat tails, and attributing returns to factors.

Up: [[Academy Index]] · Previous: [[AC Q5.8 When correlations change|When correlations change]] · Next: [[AC Q5.10 Building a portfolio in practice|Building a portfolio in practice]]

| | |
|---|---|
| Path | Quant 5 · Portfolios and risk · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q5.9 · about the Backtest window and Portfolio window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q5.4 Factor models and hedging|Factor models and hedging]] and [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]

> [!abstract]- Words used here
> - **Drawdown**: How far the account has fallen from its highest point.
> - **PSR**: The chance that the true Sharpe ratio is above zero.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **t-statistic**: How large a result is compared with what luck produces.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. One number is never enough
2. Sharpe, Sortino, information ratio
3. Annualising with autocorrelation
4. The probabilistic Sharpe ratio
5. Attribution: where did the return come from?
6. Turnover and capacity
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: One number is never enough

Every performance number compresses a whole history into one figure, and each one hides something. Knowing what each hides is the point of this lesson.

## Step 2: Sharpe, Sortino, information ratio

- **Sharpe ratio**: mean excess return divided by volatility. Treats upside and downside alike.
- **Sortino ratio**: mean excess return divided by **downside deviation**, $\sqrt{E[\min(r - \tau, 0)^2]}$ for a target $\tau$ (often 0). It does not penalise upside volatility, which suits skewed strategies, and can be flattered by strategies that rarely lose but lose big.
- **Information ratio**: mean **active** return (strategy minus benchmark) divided by **tracking error** (volatility of the active return). It measures skill relative to a benchmark, for example alpha against bitcoin (lesson [[AC Q5.4 Factor models and hedging|Factor models and hedging]]).
- **Calmar ratio**: annual return divided by maximum drawdown. Intuitive, but the maximum drawdown is a single noisy draw (lesson [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]]).

> [!example] Exercise: Sharpe, Sortino and information ratio
> Write `sharpe(r, periods)`, `sortino(r, periods)` and `info_ratio(r, bench, periods)`: all annualised with $\sqrt{\text{periods}}$, using population standard deviations (`np.std`), target 0 for Sortino (downside deviation $\sqrt{\operatorname{mean}(\min(r,0)^2)}$).
>
> Start from:
> ```python
> import numpy as np
>
> def sharpe(r, periods):
>     raise NotImplementedError("Replace this line with your code")
>
> def sortino(r, periods):
>     raise NotImplementedError("Replace this line with your code")
>
> def info_ratio(r, bench, periods):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def sharpe(r, periods):
>     r = np.asarray(r, float)
>     return float(r.mean() / r.std() * np.sqrt(periods))
>
> def sortino(r, periods):
>     r = np.asarray(r, float)
>     dd = np.sqrt((np.minimum(r, 0) ** 2).mean())
>     return float(r.mean() / dd * np.sqrt(periods))
>
> def info_ratio(r, bench, periods):
>     a = np.asarray(r, float) - np.asarray(bench, float)
>     return float(a.mean() / a.std() * np.sqrt(periods))
> ```

## Step 3: Annualising with autocorrelation

The $\sqrt{\text{periods}}$ rule assumes independent returns. Lo (2002) showed that with autocorrelation $\rho_k$ at lag $k$, the annual Sharpe ratio from $q$ periods is

$$ SR_{\text{annual}} = SR_{\text{period}} \cdot \frac{q}{\sqrt{q + 2\sum_{k=1}^{q-1}(q-k)\rho_k}} $$

Positive autocorrelation, common in strategies holding illiquid positions or smoothing their marks, makes the naive annualised Sharpe ratio **too high**, sometimes by 50 % or more. It is the same correction as Newey–West (lesson [[AC Q2.6 When regressions lie|When regressions lie]]) and the variance ratio (lesson [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]).

> [!example] Exercise: Annualising with autocorrelation
> Write `lo_annual_sharpe(sr_period, rhos, q)`: Lo's formula above, where `rhos[k - 1]` is the autocorrelation at lag `k` (missing lags count as 0). Then write `autocorr(r, k)`: the lag-`k` autocorrelation of `r` (as in lesson Q3.1).
>
> Start from:
> ```python
> import numpy as np
>
> def lo_annual_sharpe(sr_period, rhos, q):
>     raise NotImplementedError("Replace this line with your code")
>
> def autocorr(r, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def lo_annual_sharpe(sr_period, rhos, q):
>     s = sum((q - k) * (rhos[k - 1] if k - 1 < len(rhos) else 0.0) for k in range(1, q))
>     return sr_period * q / np.sqrt(q + 2 * s)
>
> def autocorr(r, k):
>     d = np.asarray(r, float) - np.mean(r)
>     return float(d[k:] @ d[:-k] / (d @ d))
> ```

## Step 4: The probabilistic Sharpe ratio

A Sharpe ratio of 2 from three months is not the same as 2 from five years. Bailey and López de Prado's **probabilistic Sharpe ratio** (PSR) is the probability that the true Sharpe ratio exceeds a benchmark $SR^*$, given the track length and the shape of returns:

$$ \operatorname{PSR}(SR^*) = \Phi\!\left(\frac{(\widehat{SR} - SR^*)\sqrt{n - 1}}{\sqrt{1 - \gamma_3\widehat{SR} + \frac{\gamma_4 - 1}{4}\widehat{SR}^2}}\right) $$

with $\widehat{SR}$ the **per-period** (not annualised) estimate, $n$ the number of returns, $\gamma_3$ the skewness and $\gamma_4$ the (non-excess) kurtosis of returns. Negative skew and fat tails widen the denominator and lower the PSR: the same Sharpe ratio is less convincing when it comes with crash risk. The deflated Sharpe ratio of lesson [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]] uses this formula with $SR^*$ set to the expected best of $N$ trials.

> [!example] Exercise: The probabilistic Sharpe ratio
> Write `psr(r, sr_star=0.0)`: compute the per-period Sharpe ratio (population standard deviation), the skewness and the kurtosis ($E[z^3]$ and $E[z^4]$ of standardised returns), and return the PSR with `NormalDist().cdf`.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def psr(r, sr_star=0.0):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def psr(r, sr_star=0.0):
>     r = np.asarray(r, float)
>     sr = r.mean() / r.std()
>     z = (r - r.mean()) / r.std()
>     g3, g4 = (z ** 3).mean(), (z ** 4).mean()
>     den = np.sqrt(1 - g3 * sr + (g4 - 1) / 4 * sr ** 2)
>     return NormalDist().cdf((sr - sr_star) * np.sqrt(len(r) - 1) / den)
> ```

## Step 5: Attribution: where did the return come from?

A strategy made 60 % in a year when bitcoin made 100 %. Good or bad? Regress the returns on factors (lesson [[AC Q5.4 Factor models and hedging|Factor models and hedging]]):

$$ r_t = \alpha + \beta_{\text{mkt}}\,r_{\text{mkt},t} + \beta_{\text{mom}}\,r_{\text{mom},t} + \dots + \varepsilon_t $$

Each $\beta \times$ factor return is the part explained by that exposure; $\alpha$ is what remains. Many "great" crypto strategies turn out to be long beta in a bull market. Report alpha with its t-statistic (Newey–West if returns overlap), and the factor exposures, next to the raw return.

## Step 6: Turnover and capacity

Gross performance hides costs that scale with trading:

- **Turnover** (the value traded per year as a multiple of capital) times the cost per trade is the annual cost drag. A strategy turning over its capital 200 times a year at 0.05 % per side loses 20 % a year to costs.
- **Capacity**: market impact grows with size (roughly with the square root of the order relative to volume). A strategy that works with 10,000 may not work with 10 million.

> [!question] Practice: Annualise a daily Sharpe ratio
> In the app this gives a new task with new numbers each time.

## Step 7: Work it by hand

1. Daily mean return 0.1 %, daily volatility 2 %. What is the annualised Sharpe ratio (365 days)?
2. A strategy's monthly returns have lag-1 autocorrelation 0.3 and no other autocorrelation. Using Lo's formula with $q = 12$, by what factor does the naive annual Sharpe ratio overstate the correct one?
3. A strategy has a per-period Sharpe ratio of 0.1 over 400 periods, with normal returns. What is its PSR against $SR^* = 0$?
4. Turnover 50 times a year, cost 0.08 % per round trip. What is the annual cost drag?

> [!info] Solutions
> 1. $0.001/0.02 \times \sqrt{365} = 0.05 \times 19.1 = 0.955$.
> 2. Naive: $SR\sqrt{12} = 3.46\,SR$. Lo: denominator $\sqrt{12 + 2 \times 11 \times 0.3} = \sqrt{18.6} = 4.31$; $SR_{\text{annual}} = 12/4.31\,SR = 2.78\,SR$. Overstated by $3.46/2.78 = 1.25$: 25 %.
> 3. Normal: skew 0, kurtosis 3. Denominator $\sqrt{1 + 0.5 \times 0.01} = 1.0025$. $z = 0.1 \times \sqrt{399}/1.0025 = 1.99$. PSR $= \Phi(1.99) \approx 97.7\%$.
> 4. $50 \times 0.08\% = 4\%$ a year.

## Check yourself

**1. What does the Sortino ratio change compared with the Sharpe ratio?**

- A. It divides by downside deviation, so upside volatility is not penalised
- B. It uses the median return
- C. It ignores losses

> [!success]- Answer
> **A. It divides by downside deviation, so upside volatility is not penalised** Only returns below the target count as risk.

**2. Returns are positively autocorrelated. What does the naive √12 annualisation of a monthly Sharpe ratio do?**

- A. Understates it
- B. Overstates it
- C. Gets it exactly right

> [!success]- Answer
> **B. Overstates it** Positive autocorrelation makes annual volatility larger than √12 times monthly.

**3. Two strategies have the same Sharpe ratio; one has strong negative skew. Which has the higher probabilistic Sharpe ratio?**

- A. The negatively skewed one
- B. The one without negative skew
- C. They are equal

> [!success]- Answer
> **B. The one without negative skew** Negative skew widens the uncertainty of the Sharpe estimate.

**4. A strategy made 60 % while bitcoin made 100 %, with beta 0.8 and no other exposures. What was its alpha, roughly?**

- A. +60 %
- B. −20 %
- C. +20 %

> [!success]- Answer
> **B. −20 %** 60 % − 0.8 × 100 % = −20 %.

**5. Turnover is 100 times a year and costs are 0.1 % per round trip. What is the cost drag?**

- A. 0.1 %
- B. 10 % a year
- C. 1 % a year

> [!success]- Answer
> **B. 10 % a year** 100 × 0.1 %.

---

Up: [[Academy Index]] · Previous: [[AC Q5.8 When correlations change|When correlations change]] · Next: [[AC Q5.10 Building a portfolio in practice|Building a portfolio in practice]]
