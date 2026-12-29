---
tags: [academy, lesson]
lesson: q-trees
path: quant track
minutes: 52
source: frontend/src/academy/lessons/q6-05-trees.lesson
---

# Q6.5 Trees, forests and boosting

> **In plain words:** How decision trees split data, why deep trees overfit, bagging and random forests and the limit set by correlation between trees, gradient boosting with small steps, and the pitfalls of feature importance.

Up: [[Academy Index]] · Previous: [[AC Q6.4 Classification and probabilities|Classification and probabilities]] · Next: [[AC Q6.6 Features and labels for market data|Features and labels for market data]]

| | |
|---|---|
| Path | Quant 6 · Machine learning · quant track, in order |
| Kind | General trading knowledge |
| Time | about 52 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q6.5 · about the Research window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q6.4 Classification and probabilities|Classification and probabilities]]

> [!abstract]- Words used here
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **In-sample**: The older data used to choose or build something.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. A tree of questions
2. Choosing a split
3. Bagging and random forests
4. Gradient boosting
5. Feature importance, with care
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: A tree of questions

A **decision tree** predicts by asking a sequence of yes/no questions about the features: "is volatility above 3 %? If so, is funding positive?" Each leaf holds a prediction, the average label of the training points that end there.

Trees capture **interactions** (a feature matters only when another is high) and **thresholds** without being told, and they do not care about the units of the features. Their weakness: a deep tree can isolate every training point in its own leaf and memorise the noise.

## Step 2: Choosing a split

A regression tree chooses each split greedily: among all features and all thresholds, the split that most reduces the **sum of squared errors** (SSE) around the two sides' means:

$$ \text{SSE}(\text{split}) = \sum_{\text{left}}(y_i - \bar{y}_L)^2 + \sum_{\text{right}}(y_i - \bar{y}_R)^2 $$

Then it repeats inside each side, until a stopping rule: maximum depth, or minimum number of points per leaf. Those rules are the tree's regularisation and are chosen by validation.

> [!example] Exercise: The best single split
> Write `best_split(x, y)`: try every threshold halfway between consecutive distinct sorted values of `x`, and return `(threshold, sse)` for the split $x \le \text{threshold}$ against $x > \text{threshold}$ with the smallest total SSE.
>
> Start from:
> ```python
> import numpy as np
>
> def best_split(x, y):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def best_split(x, y):
>     x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
>     xs = np.unique(x)
>     best = (None, np.inf)
>     for t in (xs[:-1] + xs[1:]) / 2:
>         l, r = y[x <= t], y[x > t]
>         sse = ((l - l.mean()) ** 2).sum() + ((r - r.mean()) ** 2).sum()
>         if sse < best[1]:
>             best = (float(t), float(sse))
>     return best
> ```

## Step 3: Bagging and random forests

A single deep tree has low bias and high variance. **Bagging** (bootstrap aggregating) trains many trees on bootstrap resamples of the data and averages them. If each tree's prediction has variance $\sigma^2$ and any two have correlation $\rho$, the average of $B$ trees has variance

$$ \operatorname{Var}(\bar{f}) = \rho\sigma^2 + \frac{1 - \rho}{B}\sigma^2 $$

More trees remove the second term, but the first stays: **averaging cannot get below \( \rho\sigma^2 \)**. A **random forest** lowers $\rho$ by letting each split consider only a random subset of the features, so the trees differ more.

In market data, bootstrap resamples share overlapping labels, so the trees are more alike than they look; the effective $\rho$ is high. That is one reason forests overfit financial data more than textbooks suggest.

> [!example] Exercise: The limit of averaging
> Write `bagged_var(sigma2, rho, B)` from the formula above. Then write `sim_bagged_var(rng, sigma2, rho, B, reps)`: simulate `reps` draws of `B` predictions that are normal with variance `sigma2` and pairwise correlation `rho` (a shared normal part with variance $\rho\sigma^2$ plus independent parts with variance $(1-\rho)\sigma^2$), and return the variance of their average.
>
> Start from:
> ```python
> import numpy as np
>
> def bagged_var(sigma2, rho, B):
>     raise NotImplementedError("Replace this line with your code")
>
> def sim_bagged_var(rng, sigma2, rho, B, reps):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def bagged_var(sigma2, rho, B):
>     return rho * sigma2 + (1 - rho) * sigma2 / B
>
> def sim_bagged_var(rng, sigma2, rho, B, reps):
>     common = rng.standard_normal((reps, 1)) * np.sqrt(rho * sigma2)
>     own = rng.standard_normal((reps, B)) * np.sqrt((1 - rho) * sigma2)
>     return float((common + own).mean(axis=1).var())
> ```

## Step 4: Gradient boosting

**Boosting** builds trees in sequence. Each new, small tree is fitted to the **residuals** of the current model, and added with a small weight $\nu$ (the learning rate):

$$ F_m(x) = F_{m-1}(x) + \nu\,h_m(x), \qquad h_m \text{ fitted to } y - F_{m-1}(x) $$

Small steps and many trees generalise better than big steps and few. The number of trees is a hyperparameter: past some point boosting starts fitting noise, so it is chosen on validation data (early stopping). Boosted trees are often the strongest method on tabular data, and in markets often the fastest way to overfit.

> [!example] Exercise: Boosting with stumps
> Write `fit_stump(x, r)`: the best single split of `x` for target `r` (as in `best_split`), returning `(threshold, left_mean, right_mean)`. Write `boost(x, y, rounds, nu)`: start from the mean of `y`, then in each round fit a stump to the residuals and add `nu` times its predictions. Return the final in-sample predictions.
>
> Start from:
> ```python
> import numpy as np
>
> def fit_stump(x, r):
>     raise NotImplementedError("Replace this line with your code")
>
> def boost(x, y, rounds, nu):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def fit_stump(x, r):
>     xs = np.unique(x)
>     best = (None, None, None, np.inf)
>     for t in (xs[:-1] + xs[1:]) / 2:
>         l, rr = r[x <= t], r[x > t]
>         sse = ((l - l.mean()) ** 2).sum() + ((rr - rr.mean()) ** 2).sum()
>         if sse < best[3]:
>             best = (t, l.mean(), rr.mean(), sse)
>     return best[:3]
>
> def boost(x, y, rounds, nu):
>     x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
>     F = np.full(len(y), y.mean())
>     for _ in range(rounds):
>         t, a, b = fit_stump(x, y - F)
>         F += nu * np.where(x <= t, a, b)
>     return F
> ```

## Step 5: Feature importance, with care

Tree libraries report how much each feature reduced the loss ("impurity importance"). Three cautions:

- It is measured **in sample**, so it rewards features the trees used to fit noise; features with many distinct values are favoured.
- **Correlated** features share the credit arbitrarily: two copies of the same signal each look half as important.
- Importance says the model used a feature, not that the feature predicts returns out of sample.

Permutation importance on validation data (shuffle one feature, measure the loss increase) is more honest, but it shares the correlated-feature problem.

## Step 6: Putting it together

**Worked example.** 500 trees, each with prediction variance 1, pairwise correlation 0.5.

- Bagged variance: $0.5 + 0.5/500 = 0.501$. The second tree to the 500th removed almost nothing beyond the first few dozen: with 20 trees it is already 0.525.
- Lowering the correlation to 0.2 (random feature subsets) gives $0.2 + 0.8/500 = 0.202$.

The lever is the correlation, not the number of trees.

## Step 7: Work it by hand

1. Labels 1, 2, 3, 10, 11, 12 at $x = 1 \dots 6$. What is the SSE of the split between 3 and 4?
2. Variance of an average of 100 trees with $\sigma^2 = 1$, $\rho = 0.3$?
3. Boosting with $\nu = 0.1$: the first stump predicts +2 on the left. How much does the model's left prediction change after that round?
4. Two features are copies. The tree reports 30 % importance for each. What is the honest summary?

> [!info] Solutions
> 1. Left mean 2: SSE $1 + 0 + 1 = 2$. Right mean 11: SSE 2. Total 4.
> 2. $0.3 + 0.7/100 = 0.307$.
> 3. By $0.1 \times 2 = 0.2$.
> 4. One underlying signal with about 60 % importance, split arbitrarily, and measured in sample.

## Check yourself

**1. How does a regression tree choose a split?**

- A. The feature and threshold that most reduce the sum of squared errors
- B. At random
- C. At the median of each feature

> [!success]- Answer
> **A. The feature and threshold that most reduce the sum of squared errors** Greedy, one split at a time.

**2. With many trees of correlation ρ, what is the lowest variance bagging can reach?**

- A. Zero
- B. ρσ²
- C. σ² / B

> [!success]- Answer
> **B. ρσ²** The shared part does not average away.

**3. How does a random forest make its trees less correlated?**

- A. By using deeper trees
- B. By letting each split consider only a random subset of features
- C. By training on the same data

> [!success]- Answer
> **B. By letting each split consider only a random subset of features** Lower ρ lowers the floor.

**4. In gradient boosting, what is each new tree fitted to?**

- A. The original labels
- B. The residuals of the current model
- C. Random noise

> [!success]- Answer
> **B. The residuals of the current model** Added with a small learning rate.

**5. What does high in-sample feature importance prove?**

- A. That the feature predicts returns out of sample
- B. Only that the model used the feature, possibly to fit noise
- C. That the feature is causal

> [!success]- Answer
> **B. Only that the model used the feature, possibly to fit noise** Check out of sample, and beware correlated features.

---

Up: [[Academy Index]] · Previous: [[AC Q6.4 Classification and probabilities|Classification and probabilities]] · Next: [[AC Q6.6 Features and labels for market data|Features and labels for market data]]
