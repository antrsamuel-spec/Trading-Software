---
tags: [academy, lesson]
lesson: q-bayesian
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q2-08-bayesian.lesson
---

# Q2.8 Bayesian inference and shrinkage

> **In plain words:** Priors and posteriors, the beta distribution for a win rate, credible intervals, shrinking a noisy estimate towards a sensible prior, and why that usually beats taking the backtest at face value.

Up: [[Academy Index]] · Previous: [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]] · Next: [[AC Q2.9 Robust statistics and tail estimation|Robust statistics and tail estimation]]

| | |
|---|---|
| Path | Quant 2 · Statistics and inference · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q2.8 · about the Backtest tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.2 Maximum likelihood|Maximum likelihood]] and [[AC Q1.2 Probability and Bayes' rule|Probability and Bayes' rule]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Spread**: The gap between the highest bid and the lowest ask.

## What you will learn

1. Parameters with uncertainty
2. A win rate: the beta distribution
3. Credible intervals
4. Shrinkage
5. Where the prior comes from
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Parameters with uncertainty

The tests so far ask: "if there were no edge, how surprising are the data?" **Bayesian inference** asks the question you actually care about: "given the data, what should I believe about the edge?"

It treats the unknown parameter as uncertain and describes that uncertainty with a distribution. Bayes' rule (lesson [[AC Q1.2 Probability and Bayes' rule|Probability and Bayes' rule]]) updates it with data:

$$ \underbrace{p(\theta \mid \text{data})}_{\text{posterior}} \;\propto\; \underbrace{p(\text{data} \mid \theta)}_{\text{likelihood}} \times \underbrace{p(\theta)}_{\text{prior}} $$

The **prior** is what you believed before. The likelihood is the same function as in lesson [[AC Q2.2 Maximum likelihood|Maximum likelihood]]. The **posterior** combines both.

## Step 2: A win rate: the beta distribution

For a win rate $p$, a convenient prior is the **beta distribution** $\operatorname{Beta}(a, b)$, with mean $a/(a+b)$. You can read $a$ and $b$ as "imagined wins and losses" before seeing any data.

After $w$ wins and $l$ losses, the posterior is again a beta distribution, simply

$$ p \mid \text{data} \sim \operatorname{Beta}(a + w,\; b + l) \qquad E[p \mid \text{data}] = \frac{a + w}{a + b + w + l} $$

This is a **conjugate** prior: the posterior has the same form as the prior, and updating means adding counts.

Example. Prior $\operatorname{Beta}(10, 10)$, centred on 50 %. A strategy wins 7 of its first 10 trades. The posterior mean is $17/30 \approx 57\%$, not 70 %: ten trades are not enough to overrule a sensible prior.

> [!example] Exercise: Updating a win rate
> Write `posterior(a, b, wins, losses)` returning the posterior mean of the win rate. Then write `prob_above(rng, a, b, wins, losses, level, draws=200_000)`: the posterior probability that the win rate exceeds `level`, estimated by drawing from the posterior with `rng.beta`.
>
> Start from:
> ```python
> import numpy as np
>
> def posterior(a, b, wins, losses):
>     raise NotImplementedError("Replace this line with your code")
>
> def prob_above(rng, a, b, wins, losses, level, draws=200_000):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def posterior(a, b, wins, losses):
>     return (a + wins) / (a + b + wins + losses)
>
> def prob_above(rng, a, b, wins, losses, level, draws=200_000):
>     return float((rng.beta(a + wins, b + losses, draws) > level).mean())
> ```

## Step 3: Credible intervals

A 95 % **credible interval** contains the parameter with 95 % posterior probability. That is the statement people wrongly read into a confidence interval. With a flat prior and plenty of data the two intervals are nearly the same; with little data and an informative prior they differ, and the credible interval is the one that answers the practical question.

## Step 4: Shrinkage

For a mean with a normal prior $N(m, \tau^2)$ and a normal estimate $\hat{\mu}$ with standard error $s$, the posterior mean is a **precision-weighted average** (precision = 1 / variance):

$$ E[\mu \mid \hat{\mu}] = w\,\hat{\mu} + (1 - w)\,m \qquad w = \frac{1/s^2}{1/s^2 + 1/\tau^2} = \frac{\tau^2}{\tau^2 + s^2} $$

The noisier the estimate (large $s$), the more it is pulled towards the prior. This is **shrinkage**.

Applied to backtests: a 2-year backtest Sharpe of 2.0 has a standard error of about 0.7. If true Sharpe ratios of strategies like it are centred near 0 with a spread of 0.5, then $w = 0.25/(0.25+0.5) = 1/3$, and the best guess for the true Sharpe is about **0.67**. Large shrinkage of backtest results towards zero is usually the realistic expectation.

> [!question] Practice: Shrink a backtest Sharpe ratio
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Shrinking a noisy estimate
> Write `shrink(estimate, se, prior_mean, prior_sd)`: the posterior mean from the formula above. The check also shows that, across many simulated strategies, shrunk estimates are closer to the truth than raw ones.
>
> Start from:
> ```python
> def shrink(estimate, se, prior_mean, prior_sd):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def shrink(estimate, se, prior_mean, prior_sd):
>     w = prior_sd ** 2 / (prior_sd ** 2 + se ** 2)
>     return w * estimate + (1 - w) * prior_mean
> ```

## Step 5: Where the prior comes from

The prior is the controversial part. It should be justified and written down **before** looking at the result, for example:

- From experience: most published trading anomalies lose about half their strength out of sample.
- From the data of many strategies: the spread of true Sharpe ratios across a whole research programme (**empirical Bayes**).
- From economics: a market-neutral strategy cannot plausibly earn a Sharpe of 5 for years with large capital.

The same idea, a bias that lowers variance, appears when covariance matrices are shrunk (Quant 5) and when machine learning models are regularised (Quant 6).

## Step 6: Putting it together

**Worked example.** Before trading, you believe a win rate is probably near 50 %; you encode that as a Beta(10, 10) prior (worth 20 imaginary trades). You then win 30 of 50 real trades.

- Posterior: Beta(10 + 30, 10 + 20) = Beta(40, 30), with mean $40/70 = 57.1\%$, between the prior's 50 % and the data's 60 %.
- Its standard deviation is $\sqrt{ab/((a+b)^2(a+b+1))} = \sqrt{1200/(4900 \times 71)} = 5.9\%$.
- The probability that the true win rate is above 50 % is about $\Phi(0.071/0.059) = \Phi(1.22) \approx 89\%$.

That last number is what a trader actually wants to know, and only the Bayesian view gives it directly.

> [!example] Exercise: The probability of an edge
> Write `prob_above(a, b, wins, losses, threshold, rng, n=200_000)`: update a Beta(`a`, `b`) prior with the trades, draw `n` samples from the posterior with `rng.beta`, and return the share above `threshold`.
>
> Start from:
> ```python
> import numpy as np
>
> def prob_above(a, b, wins, losses, threshold, rng, n=200_000):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def prob_above(a, b, wins, losses, threshold, rng, n=200_000):
>     return float((rng.beta(a + wins, b + losses, n) > threshold).mean())
> ```

## Step 7: Work it by hand

1. Prior Beta(2, 2); 8 wins and 2 losses. What is the posterior and its mean?
2. The raw win rate in question 1 is 80 %. Why is the posterior mean lower?
3. A noisy estimate is 1.5 with standard error 1. The prior is normal with mean 0 and standard deviation 1. What is the posterior mean?
4. After 8 wins in 10 trades, what are the posterior means under a Beta(1, 1) and a Beta(50, 50) prior?

> [!info] Solutions
> 1. Beta(10, 4); mean $10/14 = 71.4\%$.
> 2. The prior acts like two earlier wins and two losses and pulls towards 50 %.
> 3. Equal precision for prior and data, so halfway: $1.5 \times 1/(1 + 1) = 0.75$.
> 4. $9/12 = 75\%$ and $58/110 = 52.7\%$. A strong prior hardly moves on ten trades.

## Check yourself

**1. Prior Beta(5, 5); you observe 8 wins and 2 losses. What is the posterior mean win rate?**

- A. 80 %
- B. 65 %
- C. 50 %

> [!success]- Answer
> **B. 65 %** (5 + 8) / (10 + 10) = 13 / 20.

**2. What makes the beta prior conjugate for a win rate?**

- A. The posterior is again a beta distribution, found by adding wins and losses
- B. It is always flat
- C. It ignores the data

> [!success]- Answer
> **A. The posterior is again a beta distribution, found by adding wins and losses** Conjugacy means the posterior keeps the prior's form.

**3. A noisy estimate is shrunk towards a prior. When is the pull strongest?**

- A. When the estimate has a small standard error
- B. When the estimate has a large standard error compared with the prior's spread
- C. Never, shrinkage is always the same

> [!success]- Answer
> **B. When the estimate has a large standard error compared with the prior's spread** Weight on the data = τ² / (τ² + s²).

**4. Why does shrinking backtest Sharpe ratios towards zero usually improve predictions?**

- A. Because all strategies have zero Sharpe
- B. Because the best backtests owe part of their result to noise, and shrinkage removes part of it
- C. Because it raises the estimate

> [!success]- Answer
> **B. Because the best backtests owe part of their result to noise, and shrinkage removes part of it** It trades a little bias for a large cut in variance.

**5. What does a 95 % credible interval say?**

- A. The parameter lies in it with 95 % probability, given the data and the prior
- B. 95 % of samples would produce this exact interval
- C. The test has 95 % power

> [!success]- Answer
> **A. The parameter lies in it with 95 % probability, given the data and the prior** That direct reading is the Bayesian interval, not the frequentist confidence interval.

---

Up: [[Academy Index]] · Previous: [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]] · Next: [[AC Q2.9 Robust statistics and tail estimation|Robust statistics and tail estimation]]
