---
tags: [academy, lesson]
lesson: q-optimisation
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q1-07-optimisation.lesson
---

# Q1.7 Optimisation and the Kelly criterion

> **In plain words:** Finding maxima and minima, optimising under a constraint with Lagrange multipliers, the Kelly criterion derived from first principles, and the minimum-variance portfolio.

Up: [[Academy Index]] · Previous: [[AC Q1.6 Calculus for finance|Calculus for finance]] · Next: [[AC Q1.8 Vectors, matrices and portfolio risk|Vectors, matrices and portfolio risk]]

| | |
|---|---|
| Path | Quant 1 · Mathematical foundations · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q1.7 · about the Backtest window and Optimize window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.6 Calculus for finance|Calculus for finance]] and [[AC Q1.4 Expectation, variance and correlation|Expectation, variance and correlation]]

> [!abstract]- Words used here
> - **bp (basis point)**: 0.01 %.
> - **Leverage**: Position size divided by the deposit for it.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Maxima and minima
2. The Kelly criterion
3. Kelly in practice
4. Optimising under a constraint
5. The minimum-variance portfolio
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Maxima and minima

At the top of a smooth hill the ground is flat. So the maxima and minima of a smooth function are found where the derivative is zero:

$$ f'(x^*) = 0 $$

The second derivative tells which it is: $f''(x^*) < 0$ is a maximum (the function curves down), $f''(x^*) > 0$ a minimum. Check the edges of the allowed range too: the best value can sit on a boundary where the derivative is not zero.

Example: $f(x) = 4x - x^2$. Then $f'(x) = 4 - 2x = 0$ at $x^* = 2$, and $f'' = -2 < 0$: a maximum, $f(2) = 4$.

## Step 2: The Kelly criterion

How much of your capital should you risk on a bet with an edge? Too little wastes the edge; too much ruins you through volatility drag (lesson [[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]]). The **Kelly criterion** answers by maximising the expected **log** growth of capital, which is the same as maximising the long-run compound growth rate.

A bet wins $b$ times the stake with probability $p$ and loses the stake with probability $q = 1 - p$. Risking a fraction $f$ of capital, capital is multiplied by $1 + bf$ or $1 - f$. The expected log growth per bet is

$$ g(f) = p\,\ln(1 + bf) + q\,\ln(1 - f) $$

Set the derivative to zero:

$$ g'(f) = \frac{pb}{1 + bf} - \frac{q}{1 - f} = 0 \quad\Longrightarrow\quad f^* = p - \frac{q}{b} = \frac{bp - q}{b} $$

The second derivative $g''(f) = -\frac{pb^2}{(1+bf)^2} - \frac{q}{(1-f)^2}$ is always negative, so this is a maximum.

Example: a bet paying 1:1 ($b = 1$) with $p = 0.55$ gives $f^* = 0.55 - 0.45 = 10\%$. With no edge ($bp = q$), $f^* = 0$: do not bet.

> [!question] Practice: Kelly fraction of a bet
> In the app this gives a new task with new numbers each time.

## Step 3: Kelly in practice

For returns with mean $\mu$ (above cash) and variance $\sigma^2$, the continuous version is

$$ f^* = \frac{\mu}{\sigma^2} $$

which follows from maximising $g(f) \approx f\mu - \tfrac{1}{2}f^2\sigma^2$. This $f^*$ is a **leverage**: an asset with $\mu = 10\%$ and $\sigma = 50\%$ a year has $f^* = 0.4$.

Why practitioners bet **less** than Kelly:

- **The inputs are estimates.** Kelly grows with $\mu$, which is measured with large error (lesson [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]). Overestimating the edge by a factor of 2 means betting twice Kelly, and at twice Kelly the expected growth is **zero**.
- **The ride is rough.** Full Kelly has roughly a 50 % chance of halving your capital at some point. Half Kelly gives about three quarters of the growth with much smaller drawdowns.
- **Tails.** The formulas assume known, stable odds; real returns have fat tails and changing edges.

> [!warning] Careful
> Kelly is a ceiling, not a target. Lesson [[AC 4.4 Position sizing|Position sizing]] gives the practical side: risk per trade and position size from the stop distance. Nothing here says that any strategy has an edge.

> [!example] Exercise: Kelly fraction, checked by brute force
> Write `kelly(p, b)` with the formula $f^* = p - (1-p)/b$, returning 0 when the edge is not positive. Then write `growth(f, p, b)`: the expected log growth $p\ln(1+bf) + (1-p)\ln(1-f)$. The check maximises `growth` on a fine grid and compares.
>
> Start from:
> ```python
> import math
>
> def kelly(p, b):
>     raise NotImplementedError("Replace this line with your code")
>
> def growth(f, p, b):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def kelly(p, b):
>     return max(0.0, p - (1 - p) / b)
>
> def growth(f, p, b):
>     return p * math.log(1 + b * f) + (1 - p) * math.log(1 - f)
> ```

## Step 4: Optimising under a constraint

Often the inputs must satisfy a condition: portfolio weights add up to 1, risk stays under a limit. **Lagrange multipliers** handle this. To optimise $f(x, y)$ subject to $g(x, y) = c$, form the **Lagrangian**

$$ \mathcal{L}(x, y, \lambda) = f(x, y) - \lambda\,\big(g(x, y) - c\big) $$

and set all its partial derivatives to zero. At the optimum, the gradient of $f$ points the same way as the gradient of the constraint; $\lambda$ tells how much the optimum improves if the constraint is relaxed a little.

## Step 5: The minimum-variance portfolio

With two assets and $w_1 + w_2 = 1$, minimise the variance from lesson [[AC Q1.4 Expectation, variance and correlation|Expectation, variance and correlation]]:

$$ \sigma_p^2(w) = w^2\sigma_1^2 + (1-w)^2\sigma_2^2 + 2w(1-w)\sigma_{12} $$

where $\sigma_{12} = \rho\sigma_1\sigma_2$. Setting the derivative to zero gives

$$ w^* = \frac{\sigma_2^2 - \sigma_{12}}{\sigma_1^2 + \sigma_2^2 - 2\sigma_{12}} $$

With many assets the same calculation, done with matrices, gives $w^* \propto \Sigma^{-1}\mathbf{1}$ (lesson [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]]). It is the starting point of modern portfolio theory (Quant 5).

> [!example] Exercise: The minimum-variance weight
> Write `min_var_weight(s1, s2, rho)`: the weight on asset 1 that minimises the variance of a two-asset portfolio (weights add up to 1), using the formula above.
>
> Start from:
> ```python
> def min_var_weight(s1, s2, rho):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def min_var_weight(s1, s2, rho):
>     c = rho * s1 * s2
>     return (s2 ** 2 - c) / (s1 ** 2 + s2 ** 2 - 2 * c)
> ```

## Step 6: Putting it together

**Worked example.** A bet wins the stake with probability 0.6 and loses it otherwise ($b = 1$). Betting a fraction $f$, the growth per bet is

$$ g(f) = 0.6\ln(1 + f) + 0.4\ln(1 - f) $$

Setting $g'(f) = 0.6/(1+f) - 0.4/(1-f) = 0$ gives $f^* = 0.2$, and $g(0.2) = 0.6\ln 1.2 + 0.4\ln 0.8 = 0.1094 - 0.0893 = 0.0201$: about 2 % growth per bet. At $f = 0.4$ the growth is $0.6\ln 1.4 + 0.4\ln 0.6 = 0.2019 - 0.2043 < 0$: betting twice Kelly loses money in the long run even though every bet has a positive expected value.

> [!example] Exercise: Maximising by search
> Write `maximize_1d(fn, lo, hi, tol=1e-8)`: find the maximum of a function with a single peak on `[lo, hi]` by **ternary search**: while the interval is wider than `tol`, compare `fn` at the points one third and two thirds of the way, and drop the third of the interval that cannot contain the peak. Return the midpoint of the final interval.
>
> Start from:
> ```python
> import math
>
> def maximize_1d(fn, lo, hi, tol=1e-8):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def maximize_1d(fn, lo, hi, tol=1e-8):
>     while hi - lo > tol:
>         a = lo + (hi - lo) / 3
>         b = hi - (hi - lo) / 3
>         if fn(a) < fn(b):
>             lo = a
>         else:
>             hi = b
>     return 0.5 * (lo + hi)
> ```

## Step 7: Work it by hand

1. Find the minimum of $f(x) = x^2 - 4x + 7$.
2. Kelly fraction for $p = 0.55$, $b = 1$?
3. Kelly fraction for $p = 0.4$, $b = 2$?
4. Maximise $xy$ subject to $x + y = 10$ with a Lagrange multiplier.

> [!info] Solutions
> 1. $f'(x) = 2x - 4 = 0 \Rightarrow x = 2$, $f(2) = 3$. $f'' = 2 > 0$: a minimum.
> 2. $p - (1-p)/b = 0.55 - 0.45 = 0.1$.
> 3. $0.4 - 0.6/2 = 0.1$. A bet that loses more often than it wins can still have an edge.
> 4. $\mathcal{L} = xy - \lambda(x + y - 10)$: $y = \lambda$, $x = \lambda$, so $x = y = 5$ and $xy = 25$.

## Check yourself

**1. A bet pays 2:1 (b = 2) and wins with probability 0.4. What is the Kelly fraction?**

- A. 10 %
- B. 40 %
- C. 20 %

> [!success]- Answer
> **A. 10 %** f* = p − q/b = 0.4 − 0.6/2 = 0.1.

**2. Why does the Kelly criterion maximise expected log growth rather than expected profit?**

- A. Because logarithms are easier to compute
- B. Because log growth adds up over repeated bets, so maximising it maximises long-run compound growth
- C. Because profits are always negative

> [!success]- Answer
> **B. Because log growth adds up over repeated bets, so maximising it maximises long-run compound growth** Maximising expected profit alone says "bet everything", which ruins you with certainty over many bets.

**3. You estimate an edge twice as large as the real one and bet full Kelly on your estimate. What happens to long-run growth?**

- A. It doubles
- B. It drops to about zero
- C. It is unchanged

> [!success]- Answer
> **B. It drops to about zero** Betting twice the true Kelly fraction gives zero expected growth.

**4. Expected excess return 8 % a year, volatility 40 %. What is the continuous Kelly leverage?**

- A. 20 %
- B. 50 %
- C. 2

> [!success]- Answer
> **B. 50 %** f* = μ/σ² = 0.08 / 0.16 = 0.5.

**5. At a candidate maximum f'(x) = 0. What confirms it is a maximum?**

- A. A negative second derivative
- B. A positive second derivative
- C. A positive first derivative

> [!success]- Answer
> **A. A negative second derivative** f'' < 0 means the function curves downward there.

---

Up: [[Academy Index]] · Previous: [[AC Q1.6 Calculus for finance|Calculus for finance]] · Next: [[AC Q1.8 Vectors, matrices and portfolio risk|Vectors, matrices and portfolio risk]]
