---
tags: [academy, lesson]
lesson: q-hypothesis
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q2-03-hypothesis.lesson
---

# Q2.3 Hypothesis tests, p-values and power

> **In plain words:** Null and alternative hypotheses, test statistics and p-values, the two kinds of error, statistical power, and what a p-value does not tell you.

Up: [[Academy Index]] · Previous: [[AC Q2.2 Maximum likelihood|Maximum likelihood]] · Next: [[AC Q2.4 The bootstrap and permutation tests|The bootstrap and permutation tests]]

| | |
|---|---|
| Path | Quant 2 · Statistics and inference · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q2.3 · about the Backtest and Research tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **t-statistic**: How large a result is compared with what luck produces.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The logic of a test
2. The t-test
3. The p-value
4. Two kinds of error
5. Power
6. Significant is not the same as important
7. Putting it together
8. Work it by hand
9. Check yourself (5 questions)

## Step 1: The logic of a test

A hypothesis test asks whether the data are surprising if nothing interesting is going on.

- The **null hypothesis** $H_0$ is the boring explanation: "this strategy's true average trade is zero".
- The **alternative** $H_1$ is what you hope for: "the true average is above zero".

You compute a **test statistic** whose distribution you know if $H_0$ is true, then ask how extreme the observed value is. The test never proves the alternative. At best it shows that the null explains the data badly.

## Step 2: The t-test

For an average of $n$ independent returns with sample standard deviation $s$, the statistic is

$$ t = \frac{\bar{x} - \mu_0}{s/\sqrt{n}} $$

Under $H_0: \mu = \mu_0$ it follows a Student t distribution with $n - 1$ degrees of freedom, which is very close to $N(0, 1)$ once $n$ is above about 30. So $|t| > 1.96$ happens by chance only 5 % of the time.

## Step 3: The p-value

The **p-value** is the probability, assuming $H_0$ is true, of a statistic at least as extreme as the one observed. For a two-sided test with a normal statistic,

$$ p = 2\big(1 - \Phi(|t|)\big) $$

where $\Phi$ is the standard normal distribution function (in Python: `statistics.NormalDist().cdf`). A one-sided test ("is the average above zero?") uses $1 - \Phi(t)$, half as large. Decide which one you use **before** looking at the data.

> [!question] Practice: Two-sided p-value of a t-statistic
> In the app this gives a new task with new numbers each time.

> [!warning] Careful
> A p-value is **not** the probability that the null is true, and $1 - p$ is not the probability that your strategy works. That second probability depends on how many of the ideas you test are real (the prior), which is why most ideas that pass a 5 % test are still false (lesson [[AC Q1.2 Probability and Bayes' rule|Probability and Bayes' rule]]).

> [!example] Exercise: Computing p-values
> Write `t_stat(x)`: the t-statistic of the average of the numpy array `x` against zero, using `ddof=1`. Then write `p_two_sided(t)`: the two-sided p-value using the normal approximation. `statistics.NormalDist()` is already imported for you.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def t_stat(x):
>     raise NotImplementedError("Replace this line with your code")
>
> def p_two_sided(t):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def t_stat(x):
>     x = np.asarray(x, dtype=float)
>     return float(x.mean() / (x.std(ddof=1) / np.sqrt(len(x))))
>
> def p_two_sided(t):
>     return 2 * (1 - NormalDist().cdf(abs(t)))
> ```

## Step 4: Two kinds of error

| | $H_0$ true (no edge) | $H_1$ true (real edge) |
|---|---|---|
| Reject $H_0$ | **Type I error**, false positive, rate $\alpha$ | Correct, rate = power |
| Keep $H_0$ | Correct | **Type II error**, false negative, rate $\beta$ |

The **significance level** $\alpha$ (usually 5 %) is the false-positive rate you accept. Lowering it makes false negatives more common. There is no free lunch: only more data reduces both.

## Step 5: Power

**Power** $1 - \beta$ is the probability of detecting an edge that really exists. For a true mean $\mu$, volatility $\sigma$, $n$ observations and a two-sided test at 5 %, approximately

$$ \text{power} \approx 1 - \Phi\!\left(1.96 - \frac{\mu\sqrt{n}}{\sigma}\right) $$

(ignoring the tiny chance of rejecting in the wrong direction). The term $\mu\sqrt{n}/\sigma$ is the expected t-statistic. When it equals 1.96, power is only 50 %: a coin flip whether a real edge shows up.

Low power is the hidden problem of most trading research. A strategy with a real but small edge tested on too little data will usually "fail", and the researcher moves on to the next idea, which is likely tested just as badly.

> [!example] Exercise: Power of a test
> Write `power(mu, sigma, n)`: the approximate power of a two-sided 5 % test, using the formula above with 1.96. The check also simulates it.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def power(mu, sigma, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> from statistics import NormalDist
>
> def power(mu, sigma, n):
>     return 1 - NormalDist().cdf(1.96 - mu * math.sqrt(n) / sigma)
> ```

## Step 6: Significant is not the same as important

With enough data, a tiny effect becomes statistically significant: 0.01 % per trade over a million trades can give a large t-statistic, yet disappear completely after costs. With little data, a large effect can be insignificant.

Always report the **size** of the effect with its confidence interval, not only the p-value. "The average trade is 0.15 % ± 0.12 %" says much more than "p = 0.02".

## Step 7: Putting it together

**Worked example.** 250 trades average +0.1 R with a standard deviation of 1.2 R.

- Standard error $1.2/\sqrt{250} = 0.076$; $t = 0.1/0.076 = 1.32$; two-sided $p \approx 0.19$. Not significant.
- But suppose the edge really is 0.1 R. The power of this test is about $\Phi(1.32 - 1.96) = \Phi(-0.64) = 26\%$. Three times in four, a real edge of this size would fail the test.

"Not significant" therefore says little here: the test was too weak to find the effect. Before reading a failed test as evidence against an idea, check its power.

> [!example] Exercise: Power by simulation
> Write `sim_power(rng, effect, sd, n, reps)`: simulate `reps` samples of `n` normal trades with mean `effect` and standard deviation `sd`, compute each sample's t-statistic (`ddof=1`) and return the share with $|t| > 1.96$. Then write `power_formula(effect, sd, n)`: $\Phi(\text{effect}\sqrt{n}/\text{sd} - 1.96)$.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def sim_power(rng, effect, sd, n, reps):
>     raise NotImplementedError("Replace this line with your code")
>
> def power_formula(effect, sd, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def sim_power(rng, effect, sd, n, reps):
>     x = rng.normal(effect, sd, (reps, n))
>     t = x.mean(axis=1) / (x.std(axis=1, ddof=1) / np.sqrt(n))
>     return float((np.abs(t) > 1.96).mean())
>
> def power_formula(effect, sd, n):
>     return NormalDist().cdf(effect * np.sqrt(n) / sd - 1.96)
> ```

## Step 8: Work it by hand

1. 100 trades average 0.2 R with a standard deviation of 2 R. What is the t-statistic?
2. A test gives $p = 0.03$. Is the probability that the strategy has no edge 3 %?
3. You test 20 useless strategies at the 5 % level. How many false positives do you expect, and how likely is at least one?
4. With $t = 1.32$ from 250 trades, how many trades with the same mean and spread would give $t \approx 2$?

> [!info] Solutions
> 1. SE $= 2/10 = 0.2$, $t = 1$.
> 2. No. It is the probability of a result at least this extreme **if** there were no edge. The probability of no edge needs a prior (Bayes, Quant 1).
> 3. One expected. $1 - 0.95^{20} = 64\%$.
> 4. $t$ grows with $\sqrt{n}$: $250 \times (2/1.32)^2 \approx 575$.

## Check yourself

**1. A backtest gives p = 0.03. What does that mean?**

- A. There is a 97 % chance the strategy works
- B. If the strategy had no edge, results this extreme would appear 3 % of the time
- C. The strategy will lose 3 % of the time

> [!success]- Answer
> **B. If the strategy had no edge, results this extreme would appear 3 % of the time** The p-value is computed assuming the null is true.

**2. You lower the significance level from 5 % to 1 % without changing the data. What happens?**

- A. Fewer false positives, more false negatives
- B. Fewer errors of both kinds
- C. More power

> [!success]- Answer
> **A. Fewer false positives, more false negatives** Only more data (or a bigger effect) reduces both errors.

**3. A real edge has an expected t-statistic of 1.96. What is the power of a two-sided 5 % test?**

- A. 95 %
- B. About 50 %
- C. 5 %

> [!success]- Answer
> **B. About 50 %** Half the time noise pushes the observed t below the line.

**4. What is a type II error?**

- A. Rejecting a true null
- B. Failing to detect an edge that exists
- C. Using the wrong test

> [!success]- Answer
> **B. Failing to detect an edge that exists** Type I is the false positive; type II is the false negative.

**5. An effect is highly significant with a million trades but tiny in size. What should you check first?**

- A. Nothing, significance proves it is useful
- B. Whether it survives trading costs
- C. Whether the p-value is one-sided

> [!success]- Answer
> **B. Whether it survives trading costs** Statistical significance says nothing about economic size.

---

Up: [[Academy Index]] · Previous: [[AC Q2.2 Maximum likelihood|Maximum likelihood]] · Next: [[AC Q2.4 The bootstrap and permutation tests|The bootstrap and permutation tests]]
