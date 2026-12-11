---
tags: [academy, lesson]
lesson: q-calculus
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q1-06-calculus.lesson
---

# Q1.6 Calculus for finance

> **In plain words:** Derivatives as sensitivities, the rules you need, partial derivatives, Taylor expansions (delta and gamma), integrals as expectations, and derivatives computed numerically.

Up: [[Academy Index]] · Previous: [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]] · Next: [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]

| | |
|---|---|
| Path | Quant 1 · Mathematical foundations · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q1.6 · about the Chart tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]]

> [!abstract]- Words used here
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The derivative is a sensitivity
2. The rules you need
3. Partial derivatives
4. Taylor expansion
5. Integrals: areas and expectations
6. Derivatives by computer
7. Putting it together
8. Work it by hand
9. Check yourself (5 questions)

## Step 1: The derivative is a sensitivity

The **derivative** of a function $f$ at $x$ is the rate at which $f$ changes when $x$ changes a little:

$$ f'(x) = \frac{df}{dx} = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h} $$

In finance almost every derivative has a name. How much does a position's value change per dollar of price move? That is its **delta**. How much does delta itself change? **Gamma**. How much does a bond price change per unit of yield? **Duration**. Calculus is the language of risk sensitivities.

## Step 2: The rules you need

| Function | Derivative |
|---|---|
| $x^n$ | $n\,x^{n-1}$ |
| $e^x$ | $e^x$ |
| $e^{ax}$ | $a\,e^{ax}$ |
| $\ln x$ | $1/x$ |
| $f(x) + g(x)$ | $f'(x) + g'(x)$ |
| $f(x)\,g(x)$ | $f'(x)\,g(x) + f(x)\,g'(x)$ |
| $f(g(x))$ | $f'(g(x))\,g'(x)$ (chain rule) |

The **chain rule** is the most used: to differentiate $e^{-x^2/2}$, the outer function $e^u$ gives $e^u$, the inner $u = -x^2/2$ gives $-x$, so the derivative is $-x\,e^{-x^2/2}$.

The **second derivative** $f''(x)$ is the derivative of the derivative: it measures **curvature**. Where $f'' > 0$ the function curves upward (convex), where $f'' < 0$ downward (concave). The logarithm is concave, which is the mathematical reason for volatility drag.

## Step 3: Partial derivatives

When a value depends on several inputs, a **partial derivative** changes one and holds the others fixed. An option's value $V(S, \sigma, t)$ depends on the price $S$, the volatility $\sigma$ and time $t$:

$$ \Delta = \frac{\partial V}{\partial S} \qquad \Gamma = \frac{\partial^2 V}{\partial S^2} \qquad \text{vega} = \frac{\partial V}{\partial \sigma} \qquad \theta = \frac{\partial V}{\partial t} $$

These "Greeks" are the subject of Quant 4. The app's gamma estimates (lesson [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]]) are sums of the second one over many options.

## Step 4: Taylor expansion

Near a point $x$, a smooth function is approximated by its derivatives:

$$ f(x + h) \approx f(x) + f'(x)\,h + \tfrac{1}{2} f''(x)\,h^2 + \tfrac{1}{6} f'''(x)\,h^3 + \cdots $$

Two uses that you will meet again and again:

- **Delta-gamma approximation.** For a position with value $V(S)$, a price move $\Delta S$ changes its value by about $\Delta \cdot \Delta S + \tfrac{1}{2}\Gamma\,(\Delta S)^2$. The first term is linear exposure; the second is why option sellers lose on large moves in either direction.
- **The logarithm.** With $f(R) = \ln(1+R)$ around 0: $f' = 1/(1+R)$, $f'' = -1/(1+R)^2$, so

$$ \ln(1 + R) \approx R - \frac{R^2}{2} + \frac{R^3}{3} - \cdots $$

Take expectations of the first two terms and you get $E[\ln(1+R)] \approx \mu - \tfrac{1}{2}(\sigma^2 + \mu^2) \approx \mu - \tfrac{1}{2}\sigma^2$: the volatility drag of lesson [[AC Q1.1 Returns, compounding and volatility drag|Returns, compounding and volatility drag]], now derived.

> [!example] Exercise: Taylor series of the logarithm
> Write `taylor_log(r, order)`: the sum of the first `order` terms of $r - r^2/2 + r^3/3 - r^4/4 + \cdots$ (term $k$ is $(-1)^{k+1} r^k / k$). The check compares it with the exact `math.log(1 + r)`.
>
> Start from:
> ```python
> def taylor_log(r, order):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def taylor_log(r, order):
>     return sum((-1) ** (k + 1) * r ** k / k for k in range(1, order + 1))
> ```

## Step 5: Integrals: areas and expectations

The **integral** $\int_a^b f(x)\,dx$ is the area under $f$ between $a$ and $b$. Integration undoes differentiation (the **fundamental theorem of calculus**): if $F' = f$, then

$$ \int_a^b f(x)\,dx = F(b) - F(a) $$

In probability, integrals are how continuous distributions work: probabilities are areas under the density, and expectations are integrals,

$$ E[g(X)] = \int g(x)\,f(x)\,dx $$

The price of an option is exactly such an integral of its payoff against a probability density (Quant 4). When an integral has no formula, it is computed numerically, by adding up thin rectangles or by simulation (lesson [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]]).

## Step 6: Derivatives by computer

When a function is only available as code (a backtest, a pricing model), its derivative can be estimated with a **finite difference**. The **central difference** is much more accurate than the one-sided version:

$$ f'(x) \approx \frac{f(x + h) - f(x - h)}{2h} \qquad f''(x) \approx \frac{f(x + h) - 2f(x) + f(x - h)}{h^2} $$

Its error shrinks like $h^2$ rather than $h$. But $h$ cannot be made arbitrarily small: below about $10^{-6}$ for the first derivative, rounding errors of floating-point numbers take over. A step around $10^{-5}$ times the size of $x$ is a good default.

> [!example] Exercise: Numerical derivatives
> Write `deriv(f, x, h=1e-5)` (central difference for the first derivative) and `deriv2(f, x, h=1e-4)` (the second derivative).
>
> Start from:
> ```python
> def deriv(f, x, h=1e-5):
>     raise NotImplementedError("Replace this line with your code")
>
> def deriv2(f, x, h=1e-4):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def deriv(f, x, h=1e-5):
>     return (f(x + h) - f(x - h)) / (2 * h)
>
> def deriv2(f, x, h=1e-4):
>     return (f(x + h) - 2 * f(x) + f(x - h)) / h ** 2
> ```

## Step 7: Putting it together

**Worked example.** Take $f(S) = S^2$ at $S = 10$: $f' = 2S = 20$ (the "delta") and $f'' = 2$ (the "gamma"). If $S$ moves to 10.5:

- First order: $100 + 20 \times 0.5 = 110$.
- Second order: $110 + \tfrac{1}{2} \times 2 \times 0.5^2 = 110.25$, which is exact here because $f$ is quadratic.

For a convex position, the first-order estimate always undershoots, and the gap is the gamma term $\tfrac{1}{2}f''\,\Delta S^2$. That term is why options gain from big moves either way (Quant 4).

> [!example] Exercise: A second-order approximation by computer
> Write `taylor2(f, x, h, eps=1e-4)`: approximate $f(x + h)$ by $f(x) + f'(x)h + \tfrac{1}{2}f''(x)h^2$, computing $f'$ and $f''$ with central differences of step `eps`: $(f(x+\epsilon) - f(x-\epsilon))/(2\epsilon)$ and $(f(x+\epsilon) - 2f(x) + f(x-\epsilon))/\epsilon^2$.
>
> Start from:
> ```python
> import math
>
> def taylor2(f, x, h, eps=1e-4):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def taylor2(f, x, h, eps=1e-4):
>     d1 = (f(x + eps) - f(x - eps)) / (2 * eps)
>     d2 = (f(x + eps) - 2 * f(x) + f(x - eps)) / eps ** 2
>     return f(x) + d1 * h + 0.5 * d2 * h * h
> ```

## Step 8: Work it by hand

1. What is the derivative of $\ln x$ at $x = 2$? Of $e^{3x}$ at $x = 0$?
2. $f(x, y) = x^2 y$. What are $\partial f/\partial x$ and $\partial f/\partial y$ at $(1, 2)$?
3. Approximate $\ln(1.05)$ to first and to second order around 1.
4. $X$ is uniform on $[0, 2]$, with density $1/2$. Compute $E[X] = \int_0^2 x \cdot \tfrac{1}{2}\,dx$.

> [!info] Solutions
> 1. $1/x = 0.5$; $3e^{0} = 3$.
> 2. $2xy = 4$; $x^2 = 1$.
> 3. First order: $0.05$. Second: $0.05 - 0.05^2/2 = 0.04875$. True value 0.04879.
> 4. $\tfrac{1}{2}\left[\tfrac{x^2}{2}\right]_0^2 = \tfrac{1}{2} \times 2 = 1$.

## Check yourself

**1. What is the derivative of e^(0.05 t) with respect to t?**

- A. 0.05 e^(0.05 t)
- B. e^(0.05 t)
- C. 0.05 t e^(0.05 t − 1)

> [!success]- Answer
> **A. 0.05 e^(0.05 t)** Chain rule: the inner function 0.05 t has derivative 0.05.

**2. A position has delta 2 and gamma 0.5. The price rises by 4. Roughly how much does the position's value change?**

- A. 8
- B. 12
- C. 4

> [!success]- Answer
> **B. 12** Δ·ΔS + ½Γ(ΔS)² = 2·4 + 0.5·0.5·16 = 8 + 4 = 12.

**3. Why does a concave function such as ln(1 + R) explain volatility drag?**

- A. Its second derivative is negative, so swings in R lower its average value
- B. Because the logarithm of a negative number does not exist
- C. Because concave functions grow faster

> [!success]- Answer
> **A. Its second derivative is negative, so swings in R lower its average value** E[ln(1+R)] ≈ μ − σ²/2: the curvature term subtracts half the variance.

**4. Why is the central difference (f(x+h) − f(x−h)) / 2h better than (f(x+h) − f(x)) / h?**

- A. It needs fewer function calls
- B. Its error shrinks like h² instead of h
- C. It works for negative x only

> [!success]- Answer
> **B. Its error shrinks like h² instead of h** The errors of the two one-sided steps cancel to first order.

**5. How is the expected value of a continuous random variable defined?**

- A. As the most likely value
- B. As the integral of x times its density
- C. As the middle of its range

> [!success]- Answer
> **B. As the integral of x times its density** E[X] = ∫ x f(x) dx.

---

Up: [[Academy Index]] · Previous: [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]] · Next: [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]
