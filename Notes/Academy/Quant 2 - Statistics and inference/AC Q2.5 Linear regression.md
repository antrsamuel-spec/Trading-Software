---
tags: [academy, lesson]
lesson: q-regression
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q2-05-regression.lesson
---

# Q2.5 Linear regression

> **In plain words:** Least squares in one and many variables, alpha and beta against a market, the matrix solution, R², and standard errors and t-statistics for every coefficient.

Up: [[Academy Index]] · Previous: [[AC Q2.4 The bootstrap and permutation tests|The bootstrap and permutation tests]] · Next: [[AC Q2.6 When regressions lie|When regressions lie]]

| | |
|---|---|
| Path | Quant 2 · Statistics and inference · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q2.5 · about the Research window and Portfolio window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]] and [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **t-statistic**: How large a result is compared with what luck produces.

## What you will learn

1. Fitting a line
2. Alpha and beta
3. Many variables: the matrix form
4. How good is the fit?
5. Standard errors of the coefficients
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Fitting a line

**Linear regression** explains one variable $y$ with others. With a single explanatory variable $x$:

$$ y_i = \alpha + \beta x_i + \varepsilon_i $$

**Ordinary least squares** (OLS) picks $\alpha$ and $\beta$ to minimise the sum of squared errors $\sum \varepsilon_i^2$. Setting the derivatives to zero gives

$$ \hat{\beta} = \frac{\operatorname{Cov}(x, y)}{\operatorname{Var}(x)} = \rho_{xy}\,\frac{\sigma_y}{\sigma_x} \qquad \hat{\alpha} = \bar{y} - \hat{\beta}\,\bar{x} $$

> [!question] Practice: Regression beta from correlation and volatility
> In the app this gives a new task with new numbers each time.

## Step 2: Alpha and beta

In finance the most common regression is the **market model**: a strategy's or coin's return against the market's return.

- **Beta** measures how much of the market move it carries. A coin with beta 1.5 to bitcoin tends to move 1.5 % for each 1 % bitcoin moves.
- **Alpha** is the average return left over after removing the market part. That is the only part of the return the market itself cannot give you for free.

A strategy that made 40 % while bitcoin made 60 %, with beta 0.8, has negative alpha: holding 0.8 bitcoin would have done better. Hedge fund returns are judged this way.

## Step 3: Many variables: the matrix form

With $k$ explanatory variables (factors), stack them as the columns of a matrix $X$ (with a column of ones for the constant). The model is $y = X\beta + \varepsilon$, and the least-squares solution is

$$ \hat{\beta} = (X^\top X)^{-1} X^\top y $$

In code, never invert the matrix: use `np.linalg.lstsq(X, y, rcond=None)` or solve $(X^\top X)\beta = X^\top y$ with `np.linalg.solve`. Both are faster and more accurate (lesson [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]]).

## Step 4: How good is the fit?

The **coefficient of determination** is the share of the variance of $y$ the model explains:

$$ R^2 = 1 - \frac{\sum_i \hat{\varepsilon}_i^2}{\sum_i (y_i - \bar{y})^2} $$

In return forecasting, an honest $R^2$ is tiny. A daily forecast with $R^2 = 0.5\%$ can be very valuable; a "forecast" with $R^2 = 30\%$ almost certainly contains look-ahead or overfitting.

## Step 5: Standard errors of the coefficients

Each coefficient is an estimate with a standard error. If the errors are independent with constant variance $\sigma^2$,

$$ \operatorname{Var}(\hat{\beta}) = \sigma^2 (X^\top X)^{-1} \qquad \hat{\sigma}^2 = \frac{\sum_i \hat{\varepsilon}_i^2}{n - k} $$

where $k$ counts all columns including the constant. The standard errors are the square roots of the diagonal; each t-statistic is the coefficient divided by its standard error. Testing whether alpha differs from zero is exactly this t-test.

These standard errors rest on assumptions that returns often break. The next lesson shows what goes wrong and how to fix it.

> [!example] Exercise: Least squares with standard errors
> Write `ols(X, y)`: given a matrix `X` (it already contains a column of ones) and a vector `y`, return `(beta, se, r2)`: the coefficients, their standard errors from the formula above (dividing by `n - k`), and $R^2$.
>
> Start from:
> ```python
> import numpy as np
>
> def ols(X, y):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def ols(X, y):
>     X, y = np.asarray(X, dtype=float), np.asarray(y, dtype=float)
>     n, k = X.shape
>     beta = np.linalg.solve(X.T @ X, X.T @ y)
>     resid = y - X @ beta
>     s2 = resid @ resid / (n - k)
>     se = np.sqrt(np.diag(s2 * np.linalg.inv(X.T @ X)))
>     r2 = 1 - resid @ resid / ((y - y.mean()) @ (y - y.mean()))
>     return beta, se, float(r2)
> ```

> [!example] Exercise: Alpha and beta of a coin
> Write `alpha_beta(r, m)`: regress the returns `r` on the market returns `m` with a constant, and return `(alpha, beta, t_alpha)`. You may call your `ols` from the previous exercise only if you paste it in; otherwise write it again.
>
> Start from:
> ```python
> import numpy as np
>
> def alpha_beta(r, m):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def alpha_beta(r, m):
>     r, m = np.asarray(r, dtype=float), np.asarray(m, dtype=float)
>     X = np.column_stack([np.ones(len(m)), m])
>     beta = np.linalg.solve(X.T @ X, X.T @ r)
>     resid = r - X @ beta
>     s2 = resid @ resid / (len(r) - 2)
>     se = np.sqrt(np.diag(s2 * np.linalg.inv(X.T @ X)))
>     return float(beta[0]), float(beta[1]), float(beta[0] / se[0])
> ```

## Step 6: Putting it together

**Worked example.** Daily returns of a coin $y$ and of bitcoin $x$: $\operatorname{Cov}(x, y) = 0.0006$, $\operatorname{Var}(x) = 0.0004$, $\operatorname{Var}(y) = 0.0016$, mean returns 0.1 % (bitcoin) and 0.2 % (coin).

- $\beta = 0.0006/0.0004 = 1.5$.
- $\alpha = 0.2\% - 1.5 \times 0.1\% = 0.05\%$ a day.
- $R^2 = \beta^2\operatorname{Var}(x)/\operatorname{Var}(y) = 2.25 \times 0.0004/0.0016 = 56\%$.

Over half of the coin's daily variance is bitcoin. Its higher average return is mostly beta: leveraged bitcoin exposure, not skill.

> [!example] Exercise: R² and why it always rises
> Write `r2(X, y)`: regress `y` on the columns of `X` plus an intercept with `np.linalg.lstsq` and return $R^2 = 1 - \text{SS}_\text{res}/\text{SS}_\text{tot}$. The check shows that for one regressor $R^2$ equals the squared correlation, and that adding a column of pure noise never lowers it.
>
> Start from:
> ```python
> import numpy as np
>
> def r2(X, y):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def r2(X, y):
>     X = np.asarray(X, dtype=float).reshape(len(y), -1)
>     A = np.column_stack([np.ones(len(y)), X])
>     coef, *_ = np.linalg.lstsq(A, y, rcond=None)
>     res = y - A @ coef
>     return float(1 - (res @ res) / ((y - y.mean()) @ (y - y.mean())))
> ```

## Step 7: Work it by hand

1. $\operatorname{Cov}(x, y) = 0.0008$, $\operatorname{Var}(x) = 0.0004$. What is $\beta$?
2. With that $\beta$, mean $y$ is 0.3 % and mean $x$ 0.1 %. What is $\alpha$?
3. The correlation is 0.6. What is $R^2$?
4. Residual standard deviation 2 %, standard deviation of $x$ 1 %, $n = 100$. What is the standard error of $\beta$, and the t-statistic for $\beta = 1$ against zero?

> [!info] Solutions
> 1. $0.0008/0.0004 = 2$.
> 2. $0.3\% - 2 \times 0.1\% = 0.1\%$.
> 3. $0.36$.
> 4. $0.02/(0.01 \times \sqrt{100}) = 0.2$; $t = 1/0.2 = 5$.

## Check yourself

**1. A coin has beta 1.5 to bitcoin. Bitcoin rises 2 % today. What is the coin's expected move from the market part alone?**

- A. 1.5 %
- B. 3 %
- C. 2 %

> [!success]- Answer
> **B. 3 %** Beta × market move = 1.5 × 2 %.

**2. A strategy returned 40 % while the market returned 60 %, with beta 0.8 and no risk-free rate. What was its alpha, roughly?**

- A. −8 %
- B. +40 %
- C. −20 %

> [!success]- Answer
> **A. −8 %** 40 % − 0.8 × 60 % = −8 %.

**3. Correlation 0.5, σ of y 4 %, σ of x 2 %. What is the regression slope of y on x?**

- A. 0.5
- B. 1
- C. 2

> [!success]- Answer
> **B. 1** β = ρ σy / σx = 0.5 × 4 / 2.

**4. A daily return forecast shows R² = 35 % in a backtest. What is the most likely explanation?**

- A. An excellent model
- B. Look-ahead or overfitting
- C. Too little data

> [!success]- Answer
> **B. Look-ahead or overfitting** Honest return forecasts have R² close to zero.

**5. How do you compute least squares coefficients in code?**

- A. Invert X'X with np.linalg.inv and multiply
- B. Use a solver such as np.linalg.lstsq or np.linalg.solve
- C. Take the correlation of each column with y

> [!success]- Answer
> **B. Use a solver such as np.linalg.lstsq or np.linalg.solve** Solvers are faster and numerically safer than explicit inverses.

---

Up: [[Academy Index]] · Previous: [[AC Q2.4 The bootstrap and permutation tests|The bootstrap and permutation tests]] · Next: [[AC Q2.6 When regressions lie|When regressions lie]]
