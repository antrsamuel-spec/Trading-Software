---
tags: [academy, lesson]
lesson: q-robust
path: quant track
minutes: 45
source: frontend/src/academy/lessons/q2-09-robust.lesson
---

# Q2.9 Robust statistics and tail estimation

> **In plain words:** Means and standard deviations against medians and the MAD, the breakdown point, winsorising and trimming, and measuring how fat a tail is with the Hill estimator.

Up: [[Academy Index]] · Previous: [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]] · Next: [[AC Q2.10 Designing an honest test|Designing an honest test]]

| | |
|---|---|
| Path | Quant 2 · Statistics and inference · quant track, in order |
| Kind | General trading knowledge |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q2.9 · about the Research window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.1 Estimators, bias and efficiency|Estimators, bias and efficiency]] and [[AC Q1.3 Random variables and distributions|Random variables and distributions]]

> [!abstract]- Words used here
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Tick**: The smallest step a price can move.

## What you will learn

1. One bad point can ruin a mean
2. Robust scale: the MAD
3. Winsorising and trimming
4. How fat is the tail?
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: One bad point can ruin a mean

The mean and the standard deviation give every observation a say in proportion to its size. One wrong tick at 10 times the price, one flash crash, one liquidation cascade, and both numbers change completely.

The **breakdown point** of an estimator is the share of observations that can be made arbitrarily bad before the estimate becomes arbitrarily bad.

- The mean has breakdown point 0: a single point is enough.
- The **median** has breakdown point 50 %: half the data must be corrupted.

## Step 2: Robust scale: the MAD

The **median absolute deviation** is the median distance from the median:

$$ \operatorname{MAD} = \operatorname{median}\big(|x_i - \operatorname{median}(x)|\big) \qquad \hat{\sigma}_{\text{MAD}} = 1.4826 \cdot \operatorname{MAD} $$

The factor 1.4826 makes it estimate $\sigma$ for normal data. With fat-tailed data, the MAD and the standard deviation disagree, and the disagreement itself is informative: a standard deviation far above $1.48 \times$ MAD means a few extreme points carry much of the variance.

Data-cleaning rules in this app's spirit use the MAD: flag a bar whose return is more than, say, 10 robust standard deviations from the median, and check it before trusting it.

> [!example] Exercise: Robust scale
> Write `mad_sigma(x)`: $1.4826 \times$ the median absolute deviation of `x`. Then write `flag_outliers(x, k)`: a boolean array marking values more than `k` robust standard deviations from the median.
>
> Start from:
> ```python
> import numpy as np
>
> def mad_sigma(x):
>     raise NotImplementedError("Replace this line with your code")
>
> def flag_outliers(x, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def mad_sigma(x):
>     x = np.asarray(x, dtype=float)
>     return float(1.4826 * np.median(np.abs(x - np.median(x))))
>
> def flag_outliers(x, k):
>     x = np.asarray(x, dtype=float)
>     return np.abs(x - np.median(x)) > k * mad_sigma(x)
> ```

## Step 3: Winsorising and trimming

Two gentler fixes keep the mean but limit the damage of extremes:

- **Trimming** drops the most extreme $p \%$ at each end before averaging.
- **Winsorising** replaces them with the value at the $p \%$ and $(100-p) \%$ quantile.

Both introduce bias when the extremes are real, and in trading they often are: a trend strategy may earn its whole profit from a handful of huge days. Use robust statistics to **detect** that dependence, not to hide it. If the strategy is only profitable with the top 1 % of days included, you need to know.

> [!example] Exercise: Winsorising returns
> Write `winsorize(x, p)`: clip the array at its `p` and `1 - p` quantiles (`np.quantile`, then `np.clip`). Then write `top_share(x, p)`: the share of the **total** profit (sum of `x`) that comes from the best `p` fraction of observations.
>
> Start from:
> ```python
> import numpy as np
>
> def winsorize(x, p):
>     raise NotImplementedError("Replace this line with your code")
>
> def top_share(x, p):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def winsorize(x, p):
>     x = np.asarray(x, dtype=float)
>     lo, hi = np.quantile(x, [p, 1 - p])
>     return np.clip(x, lo, hi)
>
> def top_share(x, p):
>     x = np.sort(np.asarray(x, dtype=float))[::-1]
>     k = max(1, int(round(p * len(x))))
>     return float(x[:k].sum() / x.sum())
> ```

## Step 4: How fat is the tail?

For many financial series the tail of losses behaves like a **power law**: the chance of a loss larger than $x$ falls like $x^{-\alpha}$ for large $x$. The **tail index** $\alpha$ measures the fatness: smaller is fatter. Moments of order $\alpha$ and above do not exist; with $\alpha < 4$, kurtosis is infinite, and with $\alpha < 2$, so is the variance. Daily returns typically show $\alpha$ around 3.

The **Hill estimator** uses the $k$ largest losses $X_{(1)} \ge X_{(2)} \ge \dots \ge X_{(k+1)}$:

$$ \frac{1}{\hat{\alpha}} = \frac{1}{k}\sum_{i=1}^{k}\ln\frac{X_{(i)}}{X_{(k+1)}} $$

The choice of $k$ is a bias-variance trade-off once more: too few points and it is noisy, too many and the body of the distribution, which is not a power law, contaminates it.

> [!example] Exercise: The Hill estimator
> Write `hill(losses, k)`: the Hill estimate of the tail index from the `k` largest values of the positive array `losses`. Sort in descending order with `np.sort(losses)[::-1]`.
>
> Start from:
> ```python
> import numpy as np
>
> def hill(losses, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def hill(losses, k):
>     x = np.sort(np.asarray(losses, dtype=float))[::-1]
>     return float(1 / np.mean(np.log(x[:k] / x[k])))
> ```

## Step 5: Putting it together

**Worked example.** Ten daily returns (in %): 1, −1, 2, 0, 1, −2, 1, 0, 1 and one bad tick of 50.

- Mean: $53/10 = 5.3$. Without the bad tick: $3/9 = 0.33$.
- Median: sorted, the middle two are 1 and 1, so 1. The bad tick does not matter.
- 10 % trimmed mean (drop the lowest and highest value): $(-1 + 0 + 0 + 1 + 1 + 1 + 1 + 2)/8 = 0.625$.

One wrong number moved the mean sixteen-fold. Robust estimators trade a little efficiency on clean data for protection against such points.

> [!example] Exercise: A trimmed mean
> Write `trimmed_mean(x, frac)`: sort the data, drop `int(frac * n)` values from each end, and average the rest.
>
> Start from:
> ```python
> import numpy as np
>
> def trimmed_mean(x, frac):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def trimmed_mean(x, frac):
>     x = np.sort(np.asarray(x, dtype=float))
>     k = int(frac * len(x))
>     return float(x[k:len(x) - k].mean())
> ```

## Step 6: Work it by hand

1. What is the median of 3, 1, 100, 2, 4?
2. What is the MAD of the same data, and the robust standard deviation $1.4826 \times \text{MAD}$?
3. Winsorise the same data by replacing the lowest and highest value with their neighbours. What is the new mean?
4. A Hill estimate of the tail index is 3. Which moments are finite?

> [!info] Solutions
> 1. Sorted: 1, 2, 3, 4, 100; median 3.
> 2. Absolute deviations from 3: 2, 1, 0, 1, 97; median 1. Robust standard deviation 1.48.
> 3. 2, 2, 3, 4, 4: mean 3.
> 4. Moments below the tail index: the mean and the variance. Skewness is a borderline case, kurtosis is infinite, so kurtosis estimates from such data are unreliable.

## Check yourself

**1. What is the breakdown point of the median?**

- A. 0 %
- B. 50 %
- C. 100 %

> [!success]- Answer
> **B. 50 %** Half the data must be corrupted before the median can go anywhere.

**2. A return series has standard deviation 4 % and a robust sigma (1.48 × MAD) of 2 %. What does that suggest?**

- A. A few extreme returns carry much of the variance
- B. The data are normal
- C. The MAD is computed wrongly

> [!success]- Answer
> **A. A few extreme returns carry much of the variance** For normal data the two agree.

**3. A strategy is unprofitable once you winsorise the top 1 % of days. What should you do?**

- A. Report the winsorised result and move on
- B. Understand that its profit depends on rare extreme days, and judge it with that in mind
- C. Delete the extreme days as errors

> [!success]- Answer
> **B. Understand that its profit depends on rare extreme days, and judge it with that in mind** Robust statistics reveal dependence on extremes; they do not make it go away.

**4. A tail index of 2.5 means what for the fourth moment (kurtosis)?**

- A. It is 2.5
- B. It does not exist (is infinite)
- C. It equals the normal value

> [!success]- Answer
> **B. It does not exist (is infinite)** Moments of order α and above are infinite.

**5. Why does the Hill estimate depend on the choice of k?**

- A. Few points make it noisy, many points let the non-power-law body bias it
- B. k sets the sign of the result
- C. It does not depend on k

> [!success]- Answer
> **A. Few points make it noisy, many points let the non-power-law body bias it** Another bias-variance trade-off.

---

Up: [[Academy Index]] · Previous: [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]] · Next: [[AC Q2.10 Designing an honest test|Designing an honest test]]
