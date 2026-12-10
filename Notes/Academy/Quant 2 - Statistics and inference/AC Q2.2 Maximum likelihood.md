---
tags: [academy, lesson]
lesson: q-likelihood
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q2-02-likelihood.lesson
---

# Q2.2 Maximum likelihood

> **In plain words:** The likelihood function, why we maximise its logarithm, the normal distribution's estimates in closed form, fitting fat tails with a Student t distribution, and comparing models with AIC.

Up: [[Academy Index]] · Previous: [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]] · Next: [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]]

| | |
|---|---|
| Path | Quant 2 · Statistics and inference · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q2.2 · about the Research tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]] and [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Which parameters explain the data best?
2. The log-likelihood
3. The normal distribution in closed form
4. Fat tails: the Student t distribution
5. Comparing models
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Which parameters explain the data best?

Suppose you believe daily returns follow some distribution with unknown parameters, for example a normal distribution with mean $\mu$ and volatility $\sigma$. Which values should you pick?

**Maximum likelihood** answers: pick the parameters under which the data you actually saw were most probable. For independent observations with density $f(x \mid \theta)$, the **likelihood** is

$$ L(\theta) = \prod_{i=1}^{n} f(x_i \mid \theta) $$

The likelihood is not a probability of $\theta$. It is the probability (density) of the data, read as a function of the parameters.

## Step 2: The log-likelihood

A product of thousands of small densities underflows to zero on a computer. The logarithm turns it into a sum, and because the logarithm is increasing, it has its maximum in the same place:

$$ \ell(\theta) = \ln L(\theta) = \sum_{i=1}^{n} \ln f(x_i \mid \theta) $$

Maximising $\ell$ is an optimisation problem (lesson [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]): set the derivative to zero where you can, search numerically where you cannot.

## Step 3: The normal distribution in closed form

For the normal density the log-likelihood is

$$ \ell(\mu, \sigma) = -\frac{n}{2}\ln(2\pi) - n\ln\sigma - \frac{1}{2\sigma^2}\sum_{i=1}^{n}(x_i - \mu)^2 $$

Setting both derivatives to zero gives

$$ \hat{\mu} = \bar{x} \qquad \hat{\sigma}^2 = \frac{1}{n}\sum_{i=1}^{n}(x_i - \bar{x})^2 $$

The familiar sample mean, and the variance dividing by $n$: maximum likelihood estimates can be biased in small samples (lesson [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]]). They are consistent, and for large samples they are as efficient as any estimator can be, which is why they are the default in statistics.

> [!example] Exercise: The normal log-likelihood
> Write `normal_loglik(x, mu, sigma)`: the log-likelihood of the numpy array `x` under a normal distribution, using the formula above. Then write `normal_mle(x)` returning `(mu_hat, sigma_hat)` from the closed-form solution.
>
> Start from:
> ```python
> import numpy as np
>
> def normal_loglik(x, mu, sigma):
>     raise NotImplementedError("Replace this line with your code")
>
> def normal_mle(x):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def normal_loglik(x, mu, sigma):
>     x = np.asarray(x, dtype=float)
>     n = len(x)
>     return float(-n / 2 * np.log(2 * np.pi) - n * np.log(sigma) - ((x - mu) ** 2).sum() / (2 * sigma ** 2))
>
> def normal_mle(x):
>     x = np.asarray(x, dtype=float)
>     return float(x.mean()), float(x.std(ddof=0))
> ```

## Step 4: Fat tails: the Student t distribution

Daily returns have fatter tails than a normal distribution (lesson [[AC Q1.3 Random variables and distributions|Random variables and distributions]]). A common replacement is the **Student t** distribution with $\nu$ degrees of freedom. Small $\nu$ means fat tails; as $\nu \to \infty$ it becomes normal. Its variance exists only for $\nu > 2$, and its kurtosis only for $\nu > 4$.

The density of a t variable with location $\mu$ and scale $s$ is

$$ f(x) = \frac{\Gamma\!\left(\frac{\nu+1}{2}\right)}{\Gamma\!\left(\frac{\nu}{2}\right)\sqrt{\nu\pi}\,s}\left(1 + \frac{1}{\nu}\left(\frac{x-\mu}{s}\right)^2\right)^{-\frac{\nu+1}{2}} $$

There is no closed-form maximum, so you search numerically. Fitted to daily crypto or stock returns, $\nu$ usually comes out between 3 and 5: tails far heavier than normal. In Python, `math.lgamma` gives $\ln\Gamma$ without overflow.

> [!example] Exercise: Fitting the tails
> Write `t_loglik(x, mu, s, nu)` with the density above, summed in logs. Then write `fit_nu(x)`: set `mu` to the sample mean, and for each `nu` in `np.arange(2.5, 30.01, 0.5)` choose the scale that matches the sample standard deviation, $s = \operatorname{sd}(x)\sqrt{(\nu-2)/\nu}$. Return the `nu` with the highest log-likelihood.
>
> Start from:
> ```python
> import math
> import numpy as np
>
> def t_loglik(x, mu, s, nu):
>     raise NotImplementedError("Replace this line with your code")
>
> def fit_nu(x):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> import numpy as np
>
> def t_loglik(x, mu, s, nu):
>     z = (np.asarray(x, dtype=float) - mu) / s
>     const = math.lgamma((nu + 1) / 2) - math.lgamma(nu / 2) - 0.5 * math.log(nu * math.pi) - math.log(s)
>     return float(len(z) * const - (nu + 1) / 2 * np.log1p(z * z / nu).sum())
>
> def fit_nu(x):
>     x = np.asarray(x, dtype=float)
>     mu, sd = x.mean(), x.std(ddof=1)
>     grid = np.arange(2.5, 30.01, 0.5)
>     scores = [t_loglik(x, mu, sd * math.sqrt((nu - 2) / nu), nu) for nu in grid]
>     return float(grid[int(np.argmax(scores))])
> ```

## Step 5: Comparing models

A model with more parameters always fits the data at least as well, so a higher likelihood alone does not prove it is better. The **Akaike information criterion** charges for every parameter $k$:

$$ \operatorname{AIC} = 2k - 2\ell(\hat{\theta}) $$

Lower is better. The Student t has one parameter more than the normal ($\nu$), so it must raise the log-likelihood by more than 1 to be preferred. For daily returns it usually wins by hundreds.

The **likelihood ratio test** asks the same question as a hypothesis test: when the simpler model is a special case of the larger one, $2(\ell_{\text{large}} - \ell_{\text{small}})$ is approximately chi-squared, with as many degrees of freedom as extra parameters.

> [!warning] Careful
> Maximum likelihood gives the best parameters **for the model you chose**. If the model is wrong (returns are not independent, volatility changes over time), the estimates can be precise and still misleading. Quant 3 models changing volatility directly.

## Step 6: Putting it together

**Worked example.** A strategy wins 7 of 10 trades. The Bernoulli log-likelihood of a win rate $p$ is

$$ \ell(p) = 7\ln p + 3\ln(1-p) $$

It is highest at $\hat p = 0.7$, where $\ell = 7\ln 0.7 + 3\ln 0.3 = -6.109$. At $p = 0.5$ it is $10\ln 0.5 = -6.931$. The **likelihood-ratio statistic** is twice the difference, $2 \times 0.823 = 1.65$. Under "no edge" it follows a chi-squared distribution with one degree of freedom, whose 5 % critical value is 3.84 ($= 1.96^2$). So 7 of 10 is no evidence at all against a coin flip.

> [!example] Exercise: A likelihood-ratio test
> Write `bern_loglik(p, wins, n)`: the Bernoulli log-likelihood. Then write `lr_stat(wins, n, p0)`: twice the gap between the log-likelihood at $\hat p =$ `wins / n` and at `p0`. Finally write `lr_pvalue(stat)`: for one degree of freedom, $2(1 - \Phi(\sqrt{\text{stat}}))$.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def bern_loglik(p, wins, n):
>     raise NotImplementedError("Replace this line with your code")
>
> def lr_stat(wins, n, p0):
>     raise NotImplementedError("Replace this line with your code")
>
> def lr_pvalue(stat):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> from statistics import NormalDist
>
> def bern_loglik(p, wins, n):
>     return wins * math.log(p) + (n - wins) * math.log(1 - p)
>
> def lr_stat(wins, n, p0):
>     return 2 * (bern_loglik(wins / n, wins, n) - bern_loglik(p0, wins, n))
>
> def lr_pvalue(stat):
>     return 2 * (1 - NormalDist().cdf(math.sqrt(stat)))
> ```

## Step 7: Work it by hand

1. A strategy wins 30 of 50 trades. What is the maximum-likelihood win rate?
2. Data 1, 3, 5 from a normal distribution. What are the maximum-likelihood estimates of the mean and the variance?
3. Model A: log-likelihood −100 with 2 parameters. Model B: −99 with 4. Which has the lower AIC $= 2k - 2\ell$?
4. Adding one parameter raises the log-likelihood by 2.6. Is the improvement significant at 5 %?

> [!info] Solutions
> 1. $30/50 = 0.6$.
> 2. Mean 3. Variance $(4 + 0 + 4)/3 = 2.67$: maximum likelihood divides by $n$, not $n - 1$.
> 3. A: $4 + 200 = 204$. B: $8 + 198 = 206$. A is preferred: one point of likelihood does not pay for two extra parameters.
> 4. LR statistic $2 \times 2.6 = 5.2 > 3.84$: yes.

## Check yourself

**1. What does the likelihood measure?**

- A. The probability that the parameters are right
- B. How probable the observed data are under given parameters
- C. The average error of the model

> [!success]- Answer
> **B. How probable the observed data are under given parameters** It is the density of the data, read as a function of the parameters.

**2. Why maximise the log-likelihood instead of the likelihood?**

- A. It has a different maximum that is easier to interpret
- B. The maximum is in the same place, and a sum of logs avoids numbers too small for the computer
- C. The logarithm removes the need for data

> [!success]- Answer
> **B. The maximum is in the same place, and a sum of logs avoids numbers too small for the computer** The logarithm is increasing, so the argmax does not change.

**3. The maximum likelihood estimate of the normal variance divides by what?**

- A. n
- B. n − 1
- C. n + 1

> [!success]- Answer
> **A. n** It is the biased estimator from lesson Q2.1; the bias vanishes as n grows.

**4. A Student t fit to daily returns gives ν = 3.5. What does that tell you?**

- A. Returns are close to normal
- B. Tails are much fatter than normal
- C. The volatility is 3.5 %

> [!success]- Answer
> **B. Tails are much fatter than normal** Small degrees of freedom mean heavy tails.

**5. Model B has two parameters more than model A and a log-likelihood higher by 1.5. Which does AIC prefer?**

- A. A
- B. B
- C. Neither, they tie

> [!success]- Answer
> **A. A** AIC change for B: +2 × 2 − 2 × 1.5 = +1, so B scores worse.

---

Up: [[Academy Index]] · Previous: [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]] · Next: [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]]
