---
tags: [academy, lesson]
lesson: q-moments
path: quant track
minutes: 45
source: frontend/src/academy/lessons/q1-04-moments.lesson
---

# Q1.4 Expectation, variance and correlation

> **In plain words:** Expected value and its linearity, variance and standard deviation, covariance and correlation, the variance of a portfolio, and skewness and kurtosis.

Up: [[Academy Index]] · Previous: [[AC Q1.3 Random variables and distributions|Random variables and distributions]] · Next: [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]

| | |
|---|---|
| Path | Quant 1 · Mathematical foundations · quant track, in order |
| Kind | General trading knowledge |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q1.4 · about the Portfolio window and Backtest window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.3 Random variables and distributions|Random variables and distributions]]

> [!abstract]- Words used here
> - **Expectancy**: The average result of one trade after costs.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Expected value
2. Variance and standard deviation
3. Covariance and correlation
4. The variance of a sum
5. Skewness and kurtosis
6. Estimating from data
7. Putting it together
8. Work it by hand
9. Check yourself (5 questions)

## Step 1: Expected value

The **expected value** is the probability-weighted average of the outcomes:

$$ E[X] = \sum_k x_k\, P(X = x_k) \qquad\text{or}\qquad E[X] = \int x\, f(x)\,dx $$

A trade that wins 300 with probability 0.4 and loses 150 with probability 0.6 has $E[X] = 0.4 \times 300 - 0.6 \times 150 = 30$. This is the **expectancy** of lesson [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]], now with its proper name.

Expectation is **linear**, always, whether or not the variables are independent:

$$ E[aX + bY + c] = a\,E[X] + b\,E[Y] + c $$

So the expected profit of 200 such trades is 200 × 30 = 6,000, and the expected return of a portfolio is the weighted average of its assets' expected returns.

## Step 2: Variance and standard deviation

The **variance** is the expected squared distance from the mean, and the **standard deviation** its square root:

$$ \operatorname{Var}(X) = E\big[(X - E[X])^2\big] = E[X^2] - (E[X])^2 \qquad \sigma = \sqrt{\operatorname{Var}(X)} $$

The standard deviation is in the same unit as $X$ (dollars, percent); the variance is in squared units, which makes it convenient for algebra and awkward to read. In finance, the standard deviation of returns is called **volatility**.

Scaling rules:

$$ \operatorname{Var}(aX + c) = a^2 \operatorname{Var}(X) \qquad \sigma_{aX} = |a|\,\sigma_X $$

Doubling a position doubles its volatility and quadruples its variance. Adding a constant (a fixed fee) changes nothing.

> [!question] Practice: Expected value and standard deviation of a trade
> In the app this gives a new task with new numbers each time.

## Step 3: Covariance and correlation

The **covariance** measures how two variables move together:

$$ \operatorname{Cov}(X, Y) = E\big[(X - E[X])(Y - E[Y])\big] $$

Positive when they tend to be above their means at the same time, negative when one tends to be high while the other is low. Its size depends on units, so it is normalised into the **correlation**:

$$ \rho_{XY} = \frac{\operatorname{Cov}(X, Y)}{\sigma_X \sigma_Y} \qquad -1 \le \rho \le 1 $$

Daily returns of BTC and ETH typically have correlations of 0.7 to 0.9: holding both is much less diversification than it looks.

> [!warning] Careful
> Correlation measures only **linear** co-movement, and it changes over time. Coins that look moderately correlated in calm months often move almost as one in a crash, exactly when diversification is needed.

## Step 4: The variance of a sum

For any two variables,

$$ \operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y) + 2\operatorname{Cov}(X, Y) $$

For a portfolio with weights $w_1, w_2$ on two assets:

$$ \sigma_p^2 = w_1^2 \sigma_1^2 + w_2^2 \sigma_2^2 + 2\,w_1 w_2\,\rho\,\sigma_1 \sigma_2 $$

With $\rho = 1$ the volatility is just the weighted average of the two; any $\rho < 1$ gives **less** than that. This is the only free lunch in finance: diversification lowers risk without lowering expected return. With many assets this becomes the matrix formula $w^\top \Sigma w$ of lesson [[AC Q1.8 Vectors, matrices and portfolio risk|Vectors, matrices and portfolio risk]].

> [!question] Practice: Volatility of a two-asset portfolio
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Volatility of two assets
> Write `portfolio_vol(w1, s1, s2, rho)`: the volatility of a portfolio with weight `w1` on asset 1 and `1 - w1` on asset 2, where `s1`, `s2` are the volatilities and `rho` the correlation.
>
> Start from:
> ```python
> import math
>
> def portfolio_vol(w1, s1, s2, rho):
>     w2 = 1 - w1
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def portfolio_vol(w1, s1, s2, rho):
>     w2 = 1 - w1
>     return math.sqrt(w1**2 * s1**2 + w2**2 * s2**2 + 2 * w1 * w2 * rho * s1 * s2)
> ```

## Step 5: Skewness and kurtosis

Mean and variance describe the centre and the width. Two more **moments** describe the shape:

$$ \text{skewness} = E\!\left[\left(\frac{X - \mu}{\sigma}\right)^3\right] \qquad \text{excess kurtosis} = E\!\left[\left(\frac{X - \mu}{\sigma}\right)^4\right] - 3 $$

- **Skewness** is zero for symmetric distributions. Negative skew means rare large losses and frequent small gains: the profile of selling insurance or options, and of many "high win rate" strategies.
- **Excess kurtosis** is zero for the normal distribution. Positive values mean fat tails. Daily crypto returns often show excess kurtosis between 5 and 20.

Two strategies with the same mean and volatility can be very different businesses if their skew differs.

## Step 6: Estimating from data

With a sample $x_1, \dots, x_n$, the **sample mean** is $\bar{x} = \frac{1}{n}\sum x_i$, and the usual estimate of the variance divides by $n - 1$:

$$ s^2 = \frac{1}{n-1}\sum_{i=1}^{n} (x_i - \bar{x})^2 $$

The $n-1$ (Bessel's correction) compensates for measuring distances from $\bar{x}$, which is itself fitted to the same data and so sits a little closer to the points than the true mean does. In numpy: `np.std(x, ddof=1)`. Every estimate has its own error; lesson [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]] measures it.

> [!example] Exercise: Moments of a sample
> Write `moments(x)` returning a tuple `(mean, std, skew, excess_kurtosis)`. Use `ddof=1` for the standard deviation; for skewness and kurtosis use the simple versions: the mean of $z^3$ and the mean of $z^4$ minus 3, where $z = (x - \bar{x}) / \sigma$ with the **population** standard deviation (`ddof=0`).
>
> Start from:
> ```python
> import numpy as np
>
> def moments(x):
>     x = np.asarray(x, dtype=float)
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def moments(x):
>     x = np.asarray(x, dtype=float)
>     m = x.mean()
>     z = (x - m) / x.std(ddof=0)
>     return float(m), float(x.std(ddof=1)), float((z ** 3).mean()), float((z ** 4).mean() - 3)
> ```

## Step 7: Putting it together

**Worked example.** A trade wins 2 R with probability 0.4 and loses 1 R with probability 0.6.

- Expected value: $0.4 \times 2 + 0.6 \times (-1) = 0.2$ R.
- $E[X^2] = 0.4 \times 4 + 0.6 \times 1 = 2.2$, so $\operatorname{Var}(X) = 2.2 - 0.2^2 = 2.16$ and the standard deviation is 1.47 R.

Over 100 independent trades the total has mean $100 \times 0.2 = 20$ R and standard deviation $\sqrt{100} \times 1.47 = 14.7$ R. A total below zero is still about 9 % likely ($20/14.7 = 1.36$ standard deviations). The mean grows with $n$, the spread only with $\sqrt{n}$, which is why edges show up over many trades and hide over few.

> [!example] Exercise: Mean and spread of many bets
> Write `ev_var(outcomes, probs)`: the expected value and variance of a discrete random variable. Then write `total_stats(ev, sd, n)`: the mean and standard deviation of the sum of `n` independent copies. The check simulates the worked example.
>
> Start from:
> ```python
> import numpy as np
>
> def ev_var(outcomes, probs):
>     raise NotImplementedError("Replace this line with your code")
>
> def total_stats(ev, sd, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def ev_var(outcomes, probs):
>     x, p = np.asarray(outcomes, dtype=float), np.asarray(probs, dtype=float)
>     m = float((x * p).sum())
>     return m, float((x * x * p).sum() - m * m)
>
> def total_stats(ev, sd, n):
>     return n * ev, sd * np.sqrt(n)
> ```

## Step 8: Work it by hand

1. $E[X] = 1$ and $\operatorname{Var}(X) = 4$. What are $E[2X + 3]$ and $\operatorname{Var}(2X + 3)$?
2. The covariance of two returns is 0.0006; their volatilities are 2 % and 5 %. What is the correlation?
3. Two returns each have 10 % volatility and correlation 0.5. What is the volatility of their difference $X - Y$?
4. A distribution has a long left tail: a few very large losses and many small gains. What sign does its skewness have?

> [!info] Solutions
> 1. $2 \times 1 + 3 = 5$; $2^2 \times 4 = 16$. Adding a constant does not change the variance.
> 2. $0.0006/(0.02 \times 0.05) = 0.6$.
> 3. $\operatorname{Var} = 0.01 + 0.01 - 2 \times 0.5 \times 0.01 = 0.01$, so 10 %. A spread between correlated assets can be as volatile as each leg.
> 4. Negative. Short-option and carry strategies often look like this.

## Check yourself

**1. A trade wins 200 with probability 0.3 and loses 100 with probability 0.7. What is its expected value?**

- A. −10
- B. +50
- C. +100

> [!success]- Answer
> **A. −10** 0.3 × 200 − 0.7 × 100 = 60 − 70 = −10.

**2. You triple a position. What happens to the variance of its profit?**

- A. It triples
- B. It grows nine-fold
- C. It stays the same

> [!success]- Answer
> **B. It grows nine-fold** Var(aX) = a² Var(X): 3² = 9. The volatility triples.

**3. Two assets have volatility 50 % each and correlation 0.8. What is the volatility of a 50/50 portfolio?**

- A. 50 %
- B. About 47 %
- C. 25 %

> [!success]- Answer
> **B. About 47 %** σ² = 0.25·0.25 + 0.25·0.25 + 2·0.25·0.8·0.25 = 0.225; √0.225 ≈ 0.474.

**4. A strategy wins small amounts 90 % of the time and has rare large losses. What is its skewness?**

- A. Positive
- B. Zero
- C. Negative

> [!success]- Answer
> **C. Negative** Rare large losses form a long left tail: negative skew.

**5. Why does the sample variance divide by n − 1 instead of n?**

- A. Distances are measured from the sample mean, which is fitted to the data and makes them slightly too small
- B. To make the number larger for safety
- C. Because one observation is always wrong

> [!success]- Answer
> **A. Distances are measured from the sample mean, which is fitted to the data and makes them slightly too small** Bessel's correction removes the bias from using the sample mean.

---

Up: [[Academy Index]] · Previous: [[AC Q1.3 Random variables and distributions|Random variables and distributions]] · Next: [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]
