---
tags: [academy, lesson]
lesson: q-vectors
path: quant track
minutes: 45
source: frontend/src/academy/lessons/q1-08-vectors.lesson
---

# Q1.8 Vectors, matrices and portfolio risk

> **In plain words:** Vectors and the dot product, matrices and matrix multiplication, the covariance matrix, portfolio variance as w-transpose-Sigma-w, and solving linear systems in numpy.

Up: [[Academy Index]] · Previous: [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]] · Next: [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]]

| | |
|---|---|
| Path | Quant 1 · Mathematical foundations · quant track, in order |
| Kind | General trading knowledge |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q1.8 · about the Portfolio window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.4 Expectation, variance and correlation|Expectation, variance and correlation]]

> [!abstract]- Words used here
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Vectors
2. Matrices
3. The covariance matrix
4. Portfolio risk in one line
5. Solving linear systems
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Vectors

A **vector** is an ordered list of numbers. Portfolio weights are a vector, and so are the returns of several coins on one day:

$$ w = \begin{pmatrix} 0.5 \\ 0.3 \\ 0.2 \end{pmatrix} \qquad r = \begin{pmatrix} 0.02 \\ -0.01 \\ 0.04 \end{pmatrix} $$

The **dot product** multiplies matching entries and adds them up:

$$ w^\top r = \sum_{i} w_i r_i = 0.5 \cdot 0.02 + 0.3 \cdot (-0.01) + 0.2 \cdot 0.04 = 0.015 $$

That is the portfolio's return: a dot product. The $\top$ (transpose) turns the column of weights into a row so the shapes fit.

The **length** (norm) of a vector is $\|x\| = \sqrt{x^\top x}$. Two vectors are **orthogonal** when their dot product is zero. For demeaned return series, the dot product divided by the product of lengths is exactly the correlation: correlation is the cosine of the angle between the two series.

## Step 2: Matrices

A **matrix** is a table of numbers with $m$ rows and $n$ columns. A return history with 1,000 days and 5 coins is a $1000 \times 5$ matrix $X$: row $t$ is day $t$, column $j$ is coin $j$.

**Matrix multiplication** $C = AB$ takes dot products of the rows of $A$ with the columns of $B$:

$$ C_{ij} = \sum_k A_{ik} B_{kj} $$

It needs the inner sizes to match: an $m \times k$ matrix times a $k \times n$ matrix gives $m \times n$. The order matters: in general $AB \ne BA$.

Useful at once: $Xw$ is the vector of the portfolio's daily returns over the whole history, one dot product per day. In numpy, `X @ w`.

| Object | numpy | Shape |
|---|---|---|
| returns, days × coins | `X` | (T, n) |
| weights | `w` | (n,) |
| portfolio returns | `X @ w` | (T,) |
| transpose | `X.T` | (n, T) |

## Step 3: The covariance matrix

For $n$ assets, all variances and covariances fit in the $n \times n$ **covariance matrix** $\Sigma$: variances on the diagonal, covariances off it.

$$ \Sigma = \begin{pmatrix} \sigma_1^2 & \sigma_{12} & \sigma_{13} \\ \sigma_{12} & \sigma_2^2 & \sigma_{23} \\ \sigma_{13} & \sigma_{23} & \sigma_3^2 \end{pmatrix} $$

It is **symmetric** ($\sigma_{12} = \sigma_{21}$). From data: subtract each column's mean to get $\tilde{X}$, then

$$ \hat{\Sigma} = \frac{1}{T - 1}\,\tilde{X}^\top \tilde{X} $$

The **correlation matrix** divides each entry by the two volatilities: $\rho_{ij} = \sigma_{ij}/(\sigma_i\sigma_j)$, with ones on the diagonal.

## Step 4: Portfolio risk in one line

The two-asset formula of lesson [[AC Q1.4 Expectation, variance and correlation|Expectation, variance and correlation]] becomes, for any number of assets,

$$ \sigma_p^2 = w^\top \Sigma\, w = \sum_i \sum_j w_i w_j \sigma_{ij} $$

and the expected return is $\mu_p = w^\top \mu$. Every risk model in Quant 5 builds on these two expressions. With 50 assets, $\Sigma$ has 1,275 different entries to estimate, which is why estimation error in covariance matrices is a serious problem (lesson [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]]).

> [!example] Exercise: Portfolio return and risk
> Write `portfolio_stats(w, mu, cov)` returning `(expected_return, volatility)` for weights `w`, expected returns `mu` and covariance matrix `cov`. Use `@`.
>
> Start from:
> ```python
> import numpy as np
>
> def portfolio_stats(w, mu, cov):
>     w, mu, cov = np.asarray(w, float), np.asarray(mu, float), np.asarray(cov, float)
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def portfolio_stats(w, mu, cov):
>     w, mu, cov = np.asarray(w, float), np.asarray(mu, float), np.asarray(cov, float)
>     return float(w @ mu), float(np.sqrt(w @ cov @ w))
> ```

> [!example] Exercise: Covariance matrix by hand
> Write `cov_matrix(X)` for a returns matrix `X` with one row per day and one column per asset: subtract the column means and compute $\tilde{X}^\top\tilde{X}/(T-1)$. Do **not** call `np.cov`; the check compares your result with it. Then write `corr_matrix(X)` from your covariance matrix.
>
> Start from:
> ```python
> import numpy as np
>
> def cov_matrix(X):
>     X = np.asarray(X, float)
>     raise NotImplementedError("Replace this line with your code")
>
> def corr_matrix(X):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def cov_matrix(X):
>     X = np.asarray(X, float)
>     D = X - X.mean(axis=0)
>     return D.T @ D / (len(X) - 1)
>
> def corr_matrix(X):
>     C = cov_matrix(X)
>     s = np.sqrt(np.diag(C))
>     return C / np.outer(s, s)
> ```

## Step 5: Solving linear systems

Many quant problems end in a set of linear equations $A x = b$. The **inverse** $A^{-1}$ undoes $A$: $A^{-1}A = I$, the identity matrix (ones on the diagonal). Then $x = A^{-1} b$.

In code, do not compute the inverse: `np.linalg.solve(A, b)` is faster and more accurate. A matrix without an inverse is **singular**; this happens with a covariance matrix when one asset is an exact combination of others (for example the same coin listed twice), and nearly happens with highly correlated assets, which makes optimised portfolios unstable.

> [!tip] Tip
> If your optimiser puts +300 % in one coin and −280 % in a near-copy of it, the covariance matrix is close to singular. The fix is a better-conditioned estimate, not a better optimiser (Quant 5 covers shrinkage).

## Step 6: Putting it together

**Worked example.** Three assets with expected returns $\mu = (10\%, 6\%, 8\%)$ and weights $w = (0.5, 0.3, 0.2)$. The portfolio's expected return is the dot product $w^\top\mu = 5 + 1.8 + 1.6 = 8.4\%$.

Two assets must reach a **target** return of 8 % and be fully invested. That is a linear system:

$$ \begin{pmatrix} 1 & 1 \\ 10 & 6 \end{pmatrix}\begin{pmatrix} w_1 \\ w_2 \end{pmatrix} = \begin{pmatrix} 1 \\ 8 \end{pmatrix} \quad\Rightarrow\quad w = (0.5,\; 0.5) $$

Constraints written as matrix equations are the starting point of every portfolio optimiser (Quant 5).

> [!example] Exercise: Weights for a target return
> Write `target_weights(mu1, mu2, target)`: solve the 2×2 system above with `np.linalg.solve` and return the two weights as a numpy array.
>
> Start from:
> ```python
> import numpy as np
>
> def target_weights(mu1, mu2, target):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def target_weights(mu1, mu2, target):
>     A = np.array([[1.0, 1.0], [mu1, mu2]])
>     return np.linalg.solve(A, np.array([1.0, target]))
> ```

## Step 7: Work it by hand

1. Compute $(1, 2, 3) \cdot (4, -1, 2)$.
2. Compute $\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\begin{pmatrix} 1 \\ 1 \end{pmatrix}$.
3. $w = (0.5, 0.5)$, $\Sigma = \begin{pmatrix} 0.04 & 0.01 \\ 0.01 & 0.09 \end{pmatrix}$. What is the portfolio volatility?
4. Solve $2x + y = 5$, $x - y = 1$.

> [!info] Solutions
> 1. $4 - 2 + 6 = 8$.
> 2. $(3, 7)$.
> 3. $0.25 \times 0.04 + 0.25 \times 0.09 + 2 \times 0.25 \times 0.01 = 0.0375$; volatility $19.4\%$.
> 4. Adding the equations: $3x = 6$, $x = 2$, $y = 1$.

## Check yourself

**1. Weights (0.6, 0.4), returns (0.05, −0.02). What is the portfolio return?**

- A. 0.022
- B. 0.03
- C. 0.015

> [!success]- Answer
> **A. 0.022** 0.6 × 0.05 + 0.4 × (−0.02) = 0.030 − 0.008 = 0.022.

**2. A returns matrix has 365 rows (days) and 10 columns (coins). What is the shape of its covariance matrix?**

- A. 365 × 365
- B. 10 × 10
- C. 365 × 10

> [!success]- Answer
> **B. 10 × 10** One row and one column per asset.

**3. What does w⊤Σw give?**

- A. The expected return of the portfolio
- B. The variance of the portfolio's return
- C. The number of assets

> [!success]- Answer
> **B. The variance of the portfolio's return** σp² = w⊤Σw; its square root is the volatility.

**4. Why should you use np.linalg.solve(A, b) rather than np.linalg.inv(A) @ b?**

- A. It is faster and numerically more accurate
- B. inv does not exist in numpy
- C. solve gives a different answer

> [!success]- Answer
> **A. It is faster and numerically more accurate** Both solve the same system; solving directly avoids the extra rounding of forming the inverse.

**5. An optimiser puts huge opposite positions in two coins that move almost identically. What is the likely cause?**

- A. A bug in numpy
- B. A covariance matrix that is nearly singular
- C. Too few assets

> [!success]- Answer
> **B. A covariance matrix that is nearly singular** Near-duplicate assets make Σ nearly singular, and tiny estimation errors produce wild weights.

---

Up: [[Academy Index]] · Previous: [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]] · Next: [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]]
