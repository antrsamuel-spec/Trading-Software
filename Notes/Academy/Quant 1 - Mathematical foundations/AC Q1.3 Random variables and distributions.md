---
tags: [academy, lesson]
lesson: q-distributions
path: quant track
minutes: 45
source: frontend/src/academy/lessons/q1-03-distributions.lesson
---

# Q1.3 Random variables and distributions

> **In plain words:** Random variables, PMF, PDF, CDF and quantiles; the binomial, normal, lognormal and Student-t distributions, and why crypto returns have fat tails.

Up: [[Academy Index]] · Previous: [[AC Q1.2 Probability and Bayes' rule|Probability and Bayes' rule]] · Next: [[AC Q1.4 Expectation, variance and correlation|Expectation, variance and correlation]]

| | |
|---|---|
| Path | Quant 1 · Mathematical foundations · quant track, in order |
| Kind | General trading knowledge |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q1.3 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.2 Probability and Bayes' rule|Probability and Bayes' rule]]

> [!abstract]- Words used here
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.
> - **z-score**: How unusual a value is compared with its own recent past.

## What you will learn

1. Random variables
2. Bernoulli and binomial
3. The normal distribution
4. Lognormal prices
5. Fat tails
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Random variables

A **random variable** is a number whose value depends on chance: tomorrow's return, the number of winning trades this month, the time until the next large order.

- A **discrete** variable takes separate values (0, 1, 2 … wins). Its **probability mass function** (PMF) gives $P(X = k)$ for each value.
- A **continuous** variable can take any value in a range (a return of 0.0137…). The chance of any one exact value is zero; instead a **probability density function** (PDF) $f(x)$ gives probabilities as areas:

$$ P(a \le X \le b) = \int_a^b f(x)\,dx $$

Both kinds have a **cumulative distribution function** (CDF), the probability of being at or below a value:

$$ F(x) = P(X \le x) $$

The CDF rises from 0 to 1. Its inverse gives **quantiles**: the 5 % quantile is the value $q$ with $F(q) = 0.05$, the level that results fall below one time in twenty. Value at Risk (Quant 5) is exactly such a quantile.

## Step 2: Bernoulli and binomial

A **Bernoulli** variable is a single yes/no: 1 with probability $p$, 0 otherwise. One trade winning or not.

Count the wins in $n$ independent trades, each winning with probability $p$, and you get the **binomial** distribution:

$$ P(K = k) = \binom{n}{k} p^k (1-p)^{n-k} \qquad \binom{n}{k} = \frac{n!}{k!\,(n-k)!} $$

$\binom{n}{k}$ counts the different orders in which $k$ wins can fall among $n$ trades. Its mean is $np$ and its standard deviation $\sqrt{np(1-p)}$.

With 100 trades and a true win rate of 50 %, the standard deviation of the number of wins is 5. Seeing 58 wins (a 58 % win rate) is only 1.6 standard deviations from 50: unremarkable. A win rate measured on 100 trades says little.

> [!example] Exercise: Binomial probabilities
> Write `binom_pmf(k, n, p)` using `math.comb`, and `prob_at_least(k, n, p)`: the probability of **at least** `k` wins in `n` trades.
>
> Start from:
> ```python
> import math
>
> def binom_pmf(k, n, p):
>     raise NotImplementedError("Replace this line with your code")
>
> def prob_at_least(k, n, p):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def binom_pmf(k, n, p):
>     return math.comb(n, k) * p ** k * (1 - p) ** (n - k)
>
> def prob_at_least(k, n, p):
>     return sum(binom_pmf(j, n, p) for j in range(k, n + 1))
> ```

## Step 3: The normal distribution

The **normal** (Gaussian) distribution with mean $\mu$ and standard deviation $\sigma$ has the bell-shaped density

$$ f(x) = \frac{1}{\sigma\sqrt{2\pi}} \exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right) $$

Its importance comes from the central limit theorem (lesson [[AC Q1.5 The laws of averages and the standard error|The laws of averages and the standard error]]): sums of many small independent effects are close to normal.

The **z-score** $z = (x - \mu)/\sigma$ measures distance from the mean in standard deviations. For a normal variable:

| Within | Probability |
|---|---|
| ±1 σ | 68.3 % |
| ±2 σ | 95.4 % |
| ±3 σ | 99.7 % |

The standard normal CDF has no simple formula, but it can be written with the **error function**, which Python's `math.erf` provides:

$$ \Phi(z) = \tfrac{1}{2}\left(1 + \operatorname{erf}\!\left(z/\sqrt{2}\right)\right) $$

> [!question] Practice: How many standard deviations was the move?
> In the app this gives a new task with new numbers each time.

## Step 4: Lognormal prices

If log returns are normal, the price itself is **lognormal**: $P_T = P_0\,e^{r}$ with normal $r$. Lognormal prices can never go below zero and are skewed to the right: a doubling and a halving are equally likely, but the doubling adds more in dollars. The Black-Scholes model (Quant 4) assumes exactly this.

## Step 5: Fat tails

Real returns are not normal. Daily crypto returns have **fat tails**: very large moves happen far more often than the normal distribution allows.

Under a normal distribution a 5 σ day should happen about once in 4,800 years of daily data. BTC has had several. Days beyond 3 σ, which should be 0.27 % of days, are typically two to four times as common in crypto data.

A standard model with fat tails is **Student's t-distribution** with $\nu$ degrees of freedom. Small $\nu$ (3 to 5) gives heavy tails; as $\nu$ grows it approaches the normal. Its variance is $\nu/(\nu-2)$ for $\nu > 2$, so it must be rescaled before comparing it with a normal of the same volatility.

> [!warning] Careful
> Any risk number computed from a normal distribution (a "3-sigma stop", a 99 % loss limit) understates how often extreme losses happen in crypto. Measure tails from data, and size positions for moves larger than you have seen.

> [!example] Exercise: Normal tail probabilities
> Write `norm_cdf(z)` with `math.erf`, then `prob_beyond(k)`: the probability that a normal variable lands more than `k` standard deviations from its mean, **in either direction**.
>
> Start from:
> ```python
> import math
>
> def norm_cdf(z):
>     raise NotImplementedError("Replace this line with your code")
>
> def prob_beyond(k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def norm_cdf(z):
>     return 0.5 * (1 + math.erf(z / math.sqrt(2)))
>
> def prob_beyond(k):
>     return 2 * (1 - norm_cdf(k))
> ```

## Step 6: Putting it together

**Worked example.** A coin has daily volatility of 4 % and mean zero. Under a normal model, how often should it fall more than 10 % in a day?

$10\%/4\% = 2.5$ standard deviations. $\Phi(-2.5) = 0.62\%$: about once every 160 days, a little more than twice a year. Check that against real history: crypto has had many more such days, and moves of 5 or more standard deviations that a normal model says should happen once in thousands of years. The normal model is a convenient centre, not a description of the tails.

> [!example] Exercise: Counting tail events
> Write `empirical_tail(x, k)`: the share of values whose absolute deviation from the mean is more than `k` standard deviations (`np.std`). Then write `normal_tail(k)`: the same share for a normal distribution, $2(1 - \Phi(k))$, using `NormalDist`. The check compares fat-tailed data with the normal model.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def empirical_tail(x, k):
>     raise NotImplementedError("Replace this line with your code")
>
> def normal_tail(k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def empirical_tail(x, k):
>     x = np.asarray(x, dtype=float)
>     return float((np.abs(x - x.mean()) > k * x.std()).mean())
>
> def normal_tail(k):
>     return 2 * (1 - NormalDist().cdf(k))
> ```

## Step 7: Work it by hand

1. 10 independent trades, each winning with probability 0.5. What is the probability of exactly 7 wins?
2. Daily returns are normal with mean 0 and volatility 2 %. What is the probability of a move larger than 4 % in either direction?
3. The log of a price is normal with mean $\ln 100$ and standard deviation 0.5. What are the median and the mean price?
4. Under a normal model, how often should a move of more than 5 standard deviations (either direction) happen with daily data?

> [!info] Solutions
> 1. $\binom{10}{7}/2^{10} = 120/1024 = 11.7\%$.
> 2. Two standard deviations: $2(1 - \Phi(2)) = 4.55\%$, about once a month.
> 3. Median $100$; mean $100\,e^{0.5^2/2} = 100\,e^{0.125} = 113.3$.
> 4. $P(|Z| > 5) \approx 5.7 \times 10^{-7}$: about once in 4,800 years of daily data. Markets have shown several such moves per decade, which is the clearest evidence of fat tails.

## Check yourself

**1. What does the CDF value F(−0.03) = 0.04 mean for a daily return?**

- A. A daily return of −3 % or worse happens with probability 4 %
- B. 4 % of returns are exactly −3 %
- C. The average return is −3 %

> [!success]- Answer
> **A. A daily return of −3 % or worse happens with probability 4 %** The CDF is the probability of being at or below a value.

**2. A strategy really wins 50 % of the time. Over 100 trades, what is the standard deviation of the number of wins?**

- A. 50
- B. 5
- C. 0.5

> [!success]- Answer
> **B. 5** √(n p (1−p)) = √(100 × 0.5 × 0.5) = 5.

**3. Why are prices often modelled as lognormal rather than normal?**

- A. Because prices are always rising
- B. Because normal log returns give positive, right-skewed prices
- C. Because the normal distribution has no mean

> [!success]- Answer
> **B. Because normal log returns give positive, right-skewed prices** P = P₀ e^r is always positive, and a lognormal is skewed to the right.

**4. A model assumes normal returns with 4 % daily volatility. How should you treat its estimate that a −12 % day happens 0.13 % of the time?**

- A. Trust it: the normal distribution is exact
- B. As an underestimate: crypto returns have fat tails
- C. As an overestimate: such days never happen

> [!success]- Answer
> **B. As an underestimate: crypto returns have fat tails** Moves beyond 3 σ happen several times more often in crypto than a normal distribution predicts.

**5. Which distribution counts wins in a fixed number of independent trades?**

- A. Normal
- B. Lognormal
- C. Binomial

> [!success]- Answer
> **C. Binomial** The binomial counts successes in n independent tries with the same probability.

---

Up: [[Academy Index]] · Previous: [[AC Q1.2 Probability and Bayes' rule|Probability and Bayes' rule]] · Next: [[AC Q1.4 Expectation, variance and correlation|Expectation, variance and correlation]]
