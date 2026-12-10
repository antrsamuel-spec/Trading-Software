---
tags: [academy, lesson]
lesson: q-leverage-growth
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q5-07-leverage-growth.lesson
---

# Q5.7 Leverage, growth and the Kelly portfolio

> **In plain words:** The long-run growth rate of a levered portfolio, the continuous Kelly fraction μ/σ², the growth-optimal portfolio for several assets, why full Kelly is too aggressive in practice, and fractional Kelly as a trade-off between growth and drawdowns.

Up: [[Academy Index]] · Previous: [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]] · Next: [[AC Q5.8 When correlations change|When correlations change]]

| | |
|---|---|
| Path | Quant 5 · Portfolios and risk · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q5.7 · about the Portfolio and Backtest tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]] and [[AC Q4.2 Itô's lemma and geometric Brownian motion|Itô's lemma and geometric Brownian motion]]

> [!abstract]- Words used here
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Leverage**: Position size divided by the deposit for it.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Growth, not average return
2. The continuous Kelly fraction
3. Several assets: the growth-optimal portfolio
4. Why nobody sensible uses full Kelly
5. Work it by hand
6. Check yourself (5 questions)

## Step 1: Growth, not average return

Lesson [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]] derived the Kelly fraction for a single bet. For continuously traded assets, the same question is: what fraction $f$ of capital should be exposed to a strategy with expected excess return $\mu$ and volatility $\sigma$ (per year) to make wealth grow fastest over the long run?

From Itô's lemma (lesson [[AC Q4.2 Itô's lemma and geometric Brownian motion|Itô's lemma and geometric Brownian motion]]), the log of wealth grows at

$$ g(f) = r + f\mu - \tfrac{1}{2}f^2\sigma^2 $$

The first term is the risk-free rate, the second the extra return, the third the volatility drag, which grows with the **square** of the leverage. Doubling leverage doubles the average return but quadruples the drag.

## Step 2: The continuous Kelly fraction

Set $g'(f) = \mu - f\sigma^2 = 0$:

$$ f^* = \frac{\mu}{\sigma^2} \qquad g(f^*) = r + \frac{\mu^2}{2\sigma^2} = r + \tfrac{1}{2}SR^2 $$

The maximum growth rate depends only on the Sharpe ratio. Some numbers:

- Sharpe 0.5, volatility 20 %: $\mu = 10\%$, $f^* = 0.1/0.04 = 2.5$. Leverage 2.5.
- Sharpe 1, volatility 80 % (a coin trend strategy): $\mu = 80\%$, $f^* = 0.8/0.64 = 1.25$.

Beyond $f^*$, more leverage **lowers** long-run growth; at $2f^*$ growth falls back to the risk-free rate, and beyond that wealth shrinks in the long run despite a positive expected return.

> [!question] Practice: Continuous Kelly leverage
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: The growth curve
> Write `growth_rate(f, mu, sigma, r=0.0)` with the formula above. Then write `simulate_growth(rng, f, mu, sigma, years, steps_per_year=365, paths=2000)`: simulate daily log-wealth increments $(r + f\mu - \tfrac{1}{2}f^2\sigma^2)\Delta t + f\sigma\sqrt{\Delta t}Z$ with `r = 0`, and return the median annual growth rate across paths (final log wealth divided by `years`).
>
> Start from:
> ```python
> import numpy as np
>
> def growth_rate(f, mu, sigma, r=0.0):
>     raise NotImplementedError("Replace this line with your code")
>
> def simulate_growth(rng, f, mu, sigma, years, steps_per_year=365, paths=2000):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def growth_rate(f, mu, sigma, r=0.0):
>     return r + f * mu - 0.5 * f * f * sigma * sigma
>
> def simulate_growth(rng, f, mu, sigma, years, steps_per_year=365, paths=2000):
>     dt = 1 / steps_per_year
>     n = int(years * steps_per_year)
>     total = (f * mu - 0.5 * f * f * sigma ** 2) * dt * n + f * sigma * np.sqrt(dt) * rng.standard_normal((paths, n)).sum(axis=1)
>     return float(np.median(total / years))
> ```

## Step 3: Several assets: the growth-optimal portfolio

With several assets or strategies, maximise $g(w) = r + w^\top\mu - \tfrac{1}{2}w^\top\Sigma w$ over the vector of exposures $w$ (no budget constraint; the rest is cash or borrowing):

$$ w^* = \Sigma^{-1}\mu $$

That is the tangency portfolio of lesson [[AC Q5.1 Mean–variance portfolios|Mean–variance portfolios]], scaled to a particular leverage. Kelly does not pick a different risky mix; it picks **how much** of the tangency portfolio to hold. The same estimation problems apply, with the leverage on top.

> [!example] Exercise: The Kelly portfolio
> Write `kelly_weights(mu, cov)`: $\Sigma^{-1}\mu$. Then write `kelly_growth(w, mu, cov)`: $w^\top\mu - \tfrac{1}{2}w^\top\Sigma w$. The check confirms that the Kelly weights point in the same direction as the tangency portfolio and maximise growth.
>
> Start from:
> ```python
> import numpy as np
>
> def kelly_weights(mu, cov):
>     raise NotImplementedError("Replace this line with your code")
>
> def kelly_growth(w, mu, cov):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def kelly_weights(mu, cov):
>     return np.linalg.solve(np.asarray(cov, float), np.asarray(mu, float))
>
> def kelly_growth(w, mu, cov):
>     w = np.asarray(w, float)
>     return float(w @ mu - 0.5 * w @ cov @ w)
> ```

## Step 4: Why nobody sensible uses full Kelly

Full Kelly maximises long-run growth and is still a poor choice in practice:

- **The path is brutal.** At full Kelly, the probability that wealth ever falls to half of the **starting** capital is 50 %, and to a fraction $x$ of it, $x$ (for continuous processes). At a fraction $c$ of Kelly the probability is $x^{2/c - 1}$: half Kelly cuts the chance of ever halving from 50 % to 12.5 %. Drawdowns from a running **peak** are worse still: over a long enough time, a 50 % fall from some peak becomes almost certain at full Kelly. Few people or investors tolerate that.
- **Your \( \mu \) is wrong.** Kelly needs the true edge. If the real edge is half of what you estimated, "full Kelly" is in fact twice Kelly, and growth is zero. Backtested edges are usually overestimated (lessons [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]] and [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]]).
- **Real returns have fat tails and jumps** (lesson [[AC Q5.5 Value at risk and expected shortfall|Value at risk and expected shortfall]]), which the formula ignores; leverage near Kelly can be wiped out by one gap.

**Fractional Kelly** uses $f = c\,f^*$ with $c$ around 0.25 to 0.5. Growth at half Kelly is $75\%$ of the maximum ($g(f^*/2) = \tfrac{3}{4}g(f^*)$ when $r = 0$), while volatility and drawdowns roughly halve. That is a very good trade.

> [!example] Exercise: Fractional Kelly
> Write `growth_share(c)`: the growth at $c$ times Kelly as a share of the maximum, $2c - c^2$ (derive it from $g$ with $r = 0$). Then write `prob_halving(rng, c, mu, sigma, years, paths=2000)`: simulate daily log wealth (starting at 0) at leverage $c\mu/\sigma^2$ and return the share of paths whose wealth ever falls to half of the **starting** capital (log wealth at or below $-\ln 2$).
>
> Start from:
> ```python
> import numpy as np
>
> def growth_share(c):
>     raise NotImplementedError("Replace this line with your code")
>
> def prob_halving(rng, c, mu, sigma, years, paths=2000):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def growth_share(c):
>     return 2 * c - c * c
>
> def prob_halving(rng, c, mu, sigma, years, paths=2000):
>     f = c * mu / sigma ** 2
>     dt = 1 / 365
>     n = int(years * 365)
>     steps = (f * mu - 0.5 * f * f * sigma ** 2) * dt + f * sigma * np.sqrt(dt) * rng.standard_normal((paths, n))
>     log_w = np.cumsum(steps, axis=1)
>     return float((log_w.min(axis=1) <= -np.log(2)).mean())
> ```

## Step 5: Work it by hand

1. A strategy has 15 % expected excess return and 30 % volatility. What is the Kelly leverage and the growth rate at Kelly? At half Kelly?
2. You estimated $\mu = 20\%$ but the truth is $\mu = 10\%$, $\sigma = 30\%$. You use "full Kelly" on your estimate. What leverage is that, and what growth do you get?
3. Show that $g(cf^*) = (2c - c^2)\,g(f^*)$ when $r = 0$.
4. Why does doubling the leverage quadruple the volatility drag?

> [!info] Solutions
> 1. $f^* = 0.15/0.09 = 1.67$. $g = 0.15^2/(2 \times 0.09) = 12.5\%$. Half Kelly: $0.75 \times 12.5\% = 9.4\%$.
> 2. $f = 0.2/0.09 = 2.22$. True growth: $2.22 \times 0.1 - 0.5 \times 2.22^2 \times 0.09 = 0.222 - 0.222 = 0$. Twice the true Kelly: no growth at all.
> 3. $g(cf^*) = cf^*\mu - \tfrac{1}{2}c^2f^{*2}\sigma^2$. With $f^* = \mu/\sigma^2$: $= c\mu^2/\sigma^2 - \tfrac{1}{2}c^2\mu^2/\sigma^2 = (2c - c^2)\cdot\mu^2/(2\sigma^2)$.
> 4. The drag is $\tfrac{1}{2}f^2\sigma^2$: quadratic in $f$, because variance scales with the square of the exposure.

## Check yourself

**1. A strategy has μ = 20 % and σ = 40 %. What is the continuous Kelly leverage?**

- A. 0.5
- B. 1.25
- C. 2

> [!success]- Answer
> **B. 1.25** f* = μ / σ² = 0.2 / 0.16.

**2. What happens to long-run growth at twice the Kelly leverage?**

- A. It falls to the risk-free rate
- B. It doubles
- C. It is maximal

> [!success]- Answer
> **A. It falls to the risk-free rate** g(2f*) = r.

**3. Half Kelly keeps what share of the maximum growth rate?**

- A. 50 %
- B. 75 %
- C. 25 %

> [!success]- Answer
> **B. 75 %** 2c − c² with c = 0.5.

**4. You overestimated your edge by a factor of two and use full Kelly on the estimate. What is your true leverage?**

- A. Half Kelly
- B. Twice Kelly, with roughly zero growth
- C. Exactly Kelly

> [!success]- Answer
> **B. Twice Kelly, with roughly zero growth** Leverage scales with the estimated μ.

**5. How does the Kelly portfolio of several assets relate to the tangency portfolio?**

- A. It holds the same risky mix, levered
- B. It is the minimum-variance portfolio
- C. It holds equal weights

> [!success]- Answer
> **A. It holds the same risky mix, levered** Σ⁻¹μ is proportional to the tangency weights.

---

Up: [[Academy Index]] · Previous: [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]] · Next: [[AC Q5.8 When correlations change|When correlations change]]
