---
tags: [academy, lesson]
lesson: q-regularisation
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q6-02-regularisation.lesson
---

# Q6.2 Regularisation: ridge and lasso

> **In plain words:** Why least squares overfits with many features, ridge regression and its closed form, the lasso and soft thresholding, coordinate descent, standardising features, and choosing the penalty on validation data.

Up: [[Academy Index]] · Previous: [[AC Q6.1 The learning problem in markets|The learning problem in markets]] · Next: [[AC Q6.3 Cross-validation for time series|Cross-validation for time series]]

| | |
|---|---|
| Path | Quant 6 · Machine learning · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q6.2 · about the Research window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q6.1 The learning problem in markets|The learning problem in markets]] and [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]]

> [!abstract]- Words used here
> - **bp (basis point)**: 0.01 %.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Too many coefficients
2. Ridge regression
3. The lasso
4. Choosing the penalty
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Too many coefficients

With many features and noisy labels, least squares chases noise: coefficients come out large, with opposite signs on correlated features, and swing from one sample to the next. **Regularisation** adds a penalty for large coefficients, accepting a little bias for a big cut in variance. It is the shrinkage idea of [[AC Q2.8 Bayesian inference and shrinkage|Bayesian inference and shrinkage]] applied to regression.

Before penalising, **standardise** every feature (subtract its mean, divide by its standard deviation, using training data only). Otherwise the penalty depends on units: a feature measured in basis points would be penalised far less than the same feature in percent.

## Step 2: Ridge regression

Ridge minimises squared error plus $\lambda$ times the sum of squared coefficients:

$$ \hat\beta_\text{ridge} = \arg\min_\beta \|y - X\beta\|^2 + \lambda\|\beta\|^2 = (X^\top X + \lambda I)^{-1}X^\top y $$

- $\lambda = 0$ is least squares; large $\lambda$ pulls all coefficients towards zero, never exactly to zero.
- Adding $\lambda I$ also makes $X^\top X$ invertible when features are highly correlated, which stabilises the solution.
- With one feature (no intercept): $\hat\beta = \sum xy/(\sum x^2 + \lambda)$.
- Ridge is the Bayesian posterior mean with a normal prior centred on zero: $\lambda$ is the noise variance divided by the prior variance.

> [!question] Practice: A one-feature ridge coefficient
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Ridge regression
> Write `ridge(X, y, lam)`: the ridge coefficients $(X^\top X + \lambda I)^{-1}X^\top y$, using `np.linalg.solve` (no intercept: assume `X` and `y` are already centred).
>
> Start from:
> ```python
> import numpy as np
>
> def ridge(X, y, lam):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def ridge(X, y, lam):
>     X = np.asarray(X, dtype=float)
>     return np.linalg.solve(X.T @ X + lam * np.eye(X.shape[1]), X.T @ y)
> ```

## Step 3: The lasso

The lasso penalises the sum of **absolute** coefficients:

$$ \hat\beta_\text{lasso} = \arg\min_\beta \frac{1}{2n}\|y - X\beta\|^2 + \lambda\sum_j|\beta_j| $$

Its key property: it sets many coefficients **exactly to zero**, so it selects features. The building block is the **soft-threshold** function

$$ S(z, \lambda) = \operatorname{sign}(z)\max(|z| - \lambda, 0) $$

which moves $z$ towards zero by $\lambda$ and stops at zero. There is no closed form for the lasso in general; **coordinate descent** solves it by updating one coefficient at a time, holding the others fixed:

$$ \beta_j \leftarrow \frac{S\left(\tfrac{1}{n}x_j^\top r_j,\ \lambda\right)}{\tfrac{1}{n}x_j^\top x_j}, \qquad r_j = y - \sum_{k \ne j}x_k\beta_k $$

With correlated features, ridge spreads the weight across them; the lasso tends to keep one and drop the rest, and which one can change from sample to sample.

> [!example] Exercise: The lasso by coordinate descent
> Write `soft(z, lam)`, then `lasso(X, y, lam, sweeps=200)`: start from zero coefficients and apply the coordinate-descent update above to each coefficient in turn, `sweeps` times (assume `X` and `y` are centred).
>
> Start from:
> ```python
> import numpy as np
>
> def soft(z, lam):
>     raise NotImplementedError("Replace this line with your code")
>
> def lasso(X, y, lam, sweeps=200):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def soft(z, lam):
>     return np.sign(z) * max(abs(z) - lam, 0.0)
>
> def lasso(X, y, lam, sweeps=200):
>     X = np.asarray(X, dtype=float); n, p = X.shape
>     b = np.zeros(p)
>     for _ in range(sweeps):
>         for j in range(p):
>             r = y - X @ b + X[:, j] * b[j]
>             b[j] = soft(X[:, j] @ r / n, lam) / (X[:, j] @ X[:, j] / n)
>     return b
> ```

## Step 4: Choosing the penalty

The penalty $\lambda$ is a hyperparameter: choose it on **validation** data, never on the training data (where $\lambda = 0$ always wins). Try a grid, often spaced by factors of 10 or 3, and keep the value with the lowest validation error. A common, more conservative rule takes the **largest** $\lambda$ whose validation error is within one standard error of the best.

## Step 5: Putting it together

**Worked example.** One standardised feature, $\sum x_i y_i = 50$ and $\sum x_i^2 = 100$.

- Least squares: $50/100 = 0.5$.
- Ridge with $\lambda = 100$: $50/(100 + 100) = 0.25$. Half the coefficient is gone.
- In terms of the prior: $\lambda = 100$ with 100 observations says "I believe a coefficient of size 0.5 is as unlikely as the data are noisy". For return prediction, where true coefficients are tiny, strong shrinkage is usually right.

> [!example] Exercise: Choosing lambda on validation data
> Write `best_lambda(X_tr, y_tr, X_va, y_va, grid)`: for each $\lambda$ in `grid`, fit ridge on the training data (closed form, no intercept) and compute the mean squared error on the validation data; return the $\lambda$ with the lowest error. The check uses 40 features with weak true coefficients and only 120 training rows.
>
> Start from:
> ```python
> import numpy as np
>
> def best_lambda(X_tr, y_tr, X_va, y_va, grid):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def best_lambda(X_tr, y_tr, X_va, y_va, grid):
>     errs = []
>     for lam in grid:
>         b = np.linalg.solve(X_tr.T @ X_tr + lam * np.eye(X_tr.shape[1]), X_tr.T @ y_tr)
>         errs.append(np.mean((X_va @ b - y_va) ** 2))
>     return grid[int(np.argmin(errs))]
> ```

## Step 6: Work it by hand

1. One feature, $\sum xy = 30$, $\sum x^2 = 60$. What are the least-squares and the ridge ($\lambda = 40$) coefficients?
2. What are $S(0.3, 0.1)$, $S(-0.25, 0.1)$ and $S(0.05, 0.1)$?
3. Why must features be standardised before ridge or lasso?
4. Two features are almost identical copies. How do ridge and the lasso treat them?

> [!info] Solutions
> 1. $30/60 = 0.5$; $30/100 = 0.3$.
> 2. 0.2; −0.15; 0.
> 3. The penalty treats all coefficients alike. A coefficient's size depends on its feature's units, so without standardising, the penalty would depend on an arbitrary choice of units.
> 4. Ridge gives each about half the weight; the lasso tends to keep one and set the other to zero, and which one it keeps can flip between samples.

## Check yourself

**1. What does regularisation trade?**

- A. A little bias for a large reduction in variance
- B. Variance for less noise
- C. Accuracy for speed

> [!success]- Answer
> **A. A little bias for a large reduction in variance** Shrunk coefficients swing much less between samples.

**2. Which method can set coefficients exactly to zero?**

- A. Ridge
- B. The lasso
- C. Least squares

> [!success]- Answer
> **B. The lasso** The soft threshold stops at zero.

**3. On which data should the penalty λ be chosen?**

- A. The training data
- B. Validation data
- C. The final test data

> [!success]- Answer
> **B. Validation data** On the training data, λ = 0 always looks best.

**4. Ridge regression corresponds to which Bayesian prior on the coefficients?**

- A. A normal prior centred on zero
- B. A flat prior
- C. A prior centred on the least-squares estimate

> [!success]- Answer
> **A. A normal prior centred on zero** λ is the noise variance divided by the prior variance.

**5. Why standardise features before regularising?**

- A. To make the model faster
- B. So that the penalty does not depend on the units of each feature
- C. To remove outliers

> [!success]- Answer
> **B. So that the penalty does not depend on the units of each feature** Coefficients scale with units.

---

Up: [[Academy Index]] · Previous: [[AC Q6.1 The learning problem in markets|The learning problem in markets]] · Next: [[AC Q6.3 Cross-validation for time series|Cross-validation for time series]]
