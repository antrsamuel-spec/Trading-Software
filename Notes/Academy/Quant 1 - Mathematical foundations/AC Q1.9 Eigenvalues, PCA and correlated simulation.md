---
tags: [academy, lesson]
lesson: q-matrices
path: quant track
minutes: 24
source: frontend/src/academy/lessons/q1-09-matrices.lesson
---

# Q1.9 Eigenvalues, PCA and correlated simulation

> **In plain words:** Eigenvalues and eigenvectors of a covariance matrix, principal component analysis of crypto returns, the Cholesky decomposition for simulating correlated returns, and the minimum-variance portfolio in matrix form.

Up: [[Academy Index]] · Previous: [[AC Q1.8 Vectors, matrices and portfolio risk|Vectors, matrices and portfolio risk]] · Next: [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]]

| | |
|---|---|
| Path | Quant 1 · Mathematical foundations · quant track, in order |
| Kind | General trading knowledge |
| Time | about 24 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q1.9 · about the Portfolio tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.8 Vectors, matrices and portfolio risk|Vectors, matrices and portfolio risk]]

> [!abstract]- Words used here
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Eigenvalues and eigenvectors
2. What the eigenvectors mean
3. Principal component analysis
4. Cholesky: simulating correlated returns
5. The minimum-variance portfolio in matrix form
6. Check yourself (5 questions)

## Step 1: Eigenvalues and eigenvectors

For a square matrix $A$, an **eigenvector** $v$ is a direction that $A$ only stretches, without turning:

$$ A v = \lambda v $$

The number $\lambda$ is its **eigenvalue**, the stretch factor. In numpy, `np.linalg.eigh(A)` finds them for symmetric matrices (use `eigh`, not `eig`: it is made for symmetric matrices, faster, and returns real numbers sorted in increasing order).

A covariance matrix $\Sigma$ is symmetric, and its eigenvalues are never negative (it is **positive semi-definite**: $w^\top\Sigma w \ge 0$ for every $w$, since a variance cannot be negative). It can be written as

$$ \Sigma = Q \Lambda Q^\top $$

where the columns of $Q$ are orthogonal eigenvectors of length 1 and $\Lambda$ is the diagonal matrix of eigenvalues.

## Step 2: What the eigenvectors mean

Each eigenvector is a **portfolio** (a set of weights), and its eigenvalue is that portfolio's **variance**:

$$ v^\top \Sigma v = v^\top \lambda v = \lambda $$

The eigenvectors are uncorrelated with each other, and together they explain all the variance: the eigenvalues add up to the sum of the variances (the **trace** of $\Sigma$).

- The eigenvector with the **largest** eigenvalue is the single direction in which the market moves most. In crypto it has positive weights on almost every coin: the "market factor".
- The one with the **smallest** eigenvalue is the least risky combination, often a long-short pair of near-identical assets.

## Step 3: Principal component analysis

**Principal component analysis** (PCA) is exactly this decomposition applied to returns (usually to their correlation matrix, so that volatile coins do not dominate). The share of variance explained by component $k$ is

$$ \frac{\lambda_k}{\sum_j \lambda_j} $$

For a basket of large crypto coins, the first component typically explains 50 % to 75 % of daily variance. Two consequences:

- Most of what looks like a diversified crypto portfolio is one bet on the market factor.
- A "market-neutral" strategy should be neutral to this first component, not just have equal long and short dollar amounts.

> [!example] Exercise: How much is one factor?
> Write `explained_share(X)`: the share of total variance explained by the first principal component of the **correlation** matrix of the returns matrix `X` (rows are days). Use `np.corrcoef(X, rowvar=False)` and `np.linalg.eigh`. Then write `first_component(X)`: its eigenvector, with the sign chosen so that its entries sum to a positive number.
>
> Start from:
> ```python
> import numpy as np
>
> def explained_share(X):
>     raise NotImplementedError("Replace this line with your code")
>
> def first_component(X):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def explained_share(X):
>     vals, _ = np.linalg.eigh(np.corrcoef(X, rowvar=False))
>     return float(vals[-1] / vals.sum())
>
> def first_component(X):
>     vals, vecs = np.linalg.eigh(np.corrcoef(X, rowvar=False))
>     v = vecs[:, -1]
>     return v if v.sum() > 0 else -v
> ```

## Step 4: Cholesky: simulating correlated returns

To simulate returns with a given covariance matrix (for risk tests and Monte Carlo, lesson [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]]), start from independent standard normals $z$ and give them the right correlation with the **Cholesky decomposition**

$$ \Sigma = L L^\top $$

where $L$ is lower triangular. Then $x = L z$ has covariance $E[xx^\top] = L\,E[zz^\top]\,L^\top = L I L^\top = \Sigma$. For many draws at once, with $Z$ a matrix whose rows are draws, compute `Z @ L.T`.

Cholesky works only for positive definite matrices. If it fails (`LinAlgError`), the matrix has a zero or negative eigenvalue, usually because it was assembled from inconsistent pieces (correlations estimated on different periods). The eigenvalues tell you how far off it is.

> [!example] Exercise: Correlated normal draws
> Write `correlated_normals(rng, cov, n)`: `n` draws (rows) of a normal vector with mean zero and covariance `cov`, using `np.linalg.cholesky` and `rng.standard_normal`. Do not use `rng.multivariate_normal`.
>
> Start from:
> ```python
> import numpy as np
>
> def correlated_normals(rng, cov, n):
>     cov = np.asarray(cov, float)
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def correlated_normals(rng, cov, n):
>     cov = np.asarray(cov, float)
>     L = np.linalg.cholesky(cov)
>     Z = rng.standard_normal((n, len(cov)))
>     return Z @ L.T
> ```

## Step 5: The minimum-variance portfolio in matrix form

Minimise $w^\top\Sigma w$ subject to the weights adding up to 1 ($\mathbf{1}^\top w = 1$). With a Lagrange multiplier (lesson [[AC Q1.7 Optimisation and the Kelly criterion|Optimisation and the Kelly criterion]]):

$$ \frac{\partial}{\partial w}\left(w^\top\Sigma w - \lambda(\mathbf{1}^\top w - 1)\right) = 2\Sigma w - \lambda\mathbf{1} = 0 \quad\Longrightarrow\quad w^* = \frac{\Sigma^{-1}\mathbf{1}}{\mathbf{1}^\top\Sigma^{-1}\mathbf{1}} $$

In code: `x = np.linalg.solve(cov, np.ones(n)); w = x / x.sum()`.

> [!warning] Careful
> This portfolio depends only on the covariance matrix, which is estimated far better than expected returns are, so it is a popular starting point. But $\Sigma^{-1}$ amplifies estimation errors along the eigenvectors with small eigenvalues, exactly the directions estimated worst. With many assets and short histories, the result can be extreme. Quant 5 covers the remedies (shrinkage, factor models).

> [!info] Random matrix theory in one paragraph
> Even for completely independent assets, a sample correlation matrix has eigenvalues spread out by chance. For $n$ assets and $T$ days, pure noise produces eigenvalues between roughly $(1 - \sqrt{n/T})^2$ and $(1 + \sqrt{n/T})^2$ (the Marchenko-Pastur range). Eigenvalues inside that range carry little information. With 50 coins and one year of daily data, $\sqrt{50/365} \approx 0.37$, so the noise range is about 0.40 to 1.88: only components well above 1.9 are reliably real.

## Check yourself

**1. What does the eigenvalue of a covariance matrix's eigenvector represent?**

- A. The variance of the portfolio given by that eigenvector
- B. The expected return of that portfolio
- C. The number of assets in it

> [!success]- Answer
> **A. The variance of the portfolio given by that eigenvector** v⊤Σv = λ for an eigenvector of length 1.

**2. The first principal component of 20 coins explains 70 % of their variance. What does that suggest?**

- A. The portfolio is well diversified
- B. Most of the risk is one common market factor
- C. One coin has 70 % of the weight

> [!success]- Answer
> **B. Most of the risk is one common market factor** A dominant first component means the coins mostly move together.

**3. Why use np.linalg.eigh instead of np.linalg.eig for a covariance matrix?**

- A. It is designed for symmetric matrices: faster, real results, sorted eigenvalues
- B. eig does not work on square matrices
- C. eigh gives the Cholesky factor

> [!success]- Answer
> **A. It is designed for symmetric matrices: faster, real results, sorted eigenvalues** Covariance matrices are symmetric, which eigh exploits.

**4. Independent standard normals z and Σ = LL⊤. What is the covariance of Lz?**

- A. L
- B. The identity
- C. Σ

> [!success]- Answer
> **C. Σ** Cov(Lz) = L I L⊤ = Σ.

**5. np.linalg.cholesky fails on a covariance matrix you built by hand. What is the most likely reason?**

- A. The matrix is too small
- B. It is not positive definite, for example because its correlations were estimated on different periods
- C. Cholesky only works on correlation matrices

> [!success]- Answer
> **B. It is not positive definite, for example because its correlations were estimated on different periods** Inconsistent pieces can produce negative eigenvalues, which no real covariance matrix has.

---

Up: [[Academy Index]] · Previous: [[AC Q1.8 Vectors, matrices and portfolio risk|Vectors, matrices and portfolio risk]] · Next: [[AC Q1.10 Simulation and numerical methods|Simulation and numerical methods]]
