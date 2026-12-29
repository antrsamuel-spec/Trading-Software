---
tags: [academy, lesson]
lesson: q-unsupervised
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q6-09-unsupervised.lesson
---

# Q6.9 Unsupervised learning: clusters and regimes

> **In plain words:** Learning without labels, k-means clustering, turning correlations into distances, hierarchical clustering of assets, clustering market regimes, and why clusters always appear even in noise.

Up: [[Academy Index]] · Previous: [[AC Q6.8 Overfitting the search|Overfitting the search]] · Next: [[AC Q6.10 Neural networks, honestly|Neural networks, honestly]]

| | |
|---|---|
| Path | Quant 6 · Machine learning · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q6.9 · about the Portfolio window and Research window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]] and [[AC Q5.8 When correlations change|When correlations change]]

> [!abstract]- Words used here
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Learning without labels
2. k-means
3. From correlation to distance
4. Clustering regimes
5. Clusters in noise
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Learning without labels

**Unsupervised** methods look for structure in the features alone, with no label to predict. In trading they are used to:

- **reduce dimensions**: principal components (lesson [[AC Q1.9 Eigenvalues, PCA and correlated simulation|Eigenvalues, PCA and correlated simulation]]) summarise many correlated assets in a few factors;
- **group assets**: which coins move together, for diversification and risk limits;
- **describe regimes**: calm against turbulent markets, trending against ranging.

There is no test score, which makes unsupervised results easy to over-interpret: a clustering method **always** returns clusters, whether or not real groups exist.

## Step 2: k-means

**k-means** splits points into $k$ groups so that each point is close to its group's centre. Lloyd's algorithm alternates two steps until nothing changes:

1. **Assign** each point to the nearest centre.
2. **Update** each centre to the mean of its points.

Each step lowers the total squared distance, so it converges, but possibly to a poor local solution: run it from several starting points and keep the best. Features must be on comparable scales first (standardise), and $k$ is a choice: the total distance always falls as $k$ grows.

> [!example] Exercise: k-means by Lloyd's algorithm
> Write `kmeans(X, centres, iters=50)`: starting from the given initial `centres` (a `k × d` array), alternate assignment and update for `iters` rounds (keep a centre unchanged if it has no points). Return `(labels, centres)`.
>
> Start from:
> ```python
> import numpy as np
>
> def kmeans(X, centres, iters=50):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def kmeans(X, centres, iters=50):
>     X = np.asarray(X, dtype=float); C = np.array(centres, dtype=float)
>     for _ in range(iters):
>         d = ((X[:, None, :] - C[None, :, :]) ** 2).sum(axis=2)
>         labels = d.argmin(axis=1)
>         for j in range(len(C)):
>             if np.any(labels == j):
>                 C[j] = X[labels == j].mean(axis=0)
>     return labels, C
> ```

## Step 3: From correlation to distance

Clustering assets needs a **distance** between them. Correlation is a similarity, not a distance, but it converts into one:

$$ d_{ij} = \sqrt{2(1 - \rho_{ij})} $$

This is the Euclidean distance between the two assets' standardised return series (scaled by $\sqrt{n}$), so it obeys the triangle inequality. $\rho = 1$ gives 0, $\rho = 0$ gives $\sqrt{2}$, $\rho = -1$ gives 2.

**Hierarchical clustering** then merges the two closest assets (or groups) step by step, building a tree (dendrogram). Cutting the tree at some height gives clusters. López de Prado's **hierarchical risk parity** uses this tree to allocate risk within and between clusters, avoiding the matrix inversion that makes mean–variance unstable (lesson [[AC Q5.2 Estimation error and shrinkage in portfolios|Estimation error and shrinkage in portfolios]]).

> [!question] Practice: Correlation distance
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Correlation distance and the closest pair
> Write `corr_distance(C)`: the matrix $\sqrt{2(1 - C)}$ for a correlation matrix `C` (clip tiny negative values inside the root to 0). Write `closest_pair(C)`: the pair `(i, j)` with `i < j` and the smallest distance, as the first merge of hierarchical clustering would choose.
>
> Start from:
> ```python
> import numpy as np
>
> def corr_distance(C):
>     raise NotImplementedError("Replace this line with your code")
>
> def closest_pair(C):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def corr_distance(C):
>     return np.sqrt(np.clip(2 * (1 - np.asarray(C, dtype=float)), 0, None))
>
> def closest_pair(C):
>     D = corr_distance(C)
>     n = len(D)
>     best = min(((D[i, j], i, j) for i in range(n) for j in range(i + 1, n)))
>     return best[1], best[2]
> ```

## Step 4: Clustering regimes

Regimes can be described by clustering features such as recent volatility and trend strength. Two clusters on volatility alone typically separate calm and turbulent periods; the hidden Markov models of lesson [[AC Q3.7 Structural breaks and regimes|Structural breaks and regimes]] add the time structure (regimes persist). Three cautions:

- Fit the clustering on past data only, then **assign** new days with the fitted centres; refitting on the full history is look-ahead.
- Regime labels found in hindsight are much cleaner than what can be known in real time.
- A strategy that switches by regime has more parameters, and so more ways to overfit (lesson [[AC Q6.8 Overfitting the search|Overfitting the search]]).

## Step 5: Clusters in noise

k-means on pure noise still returns $k$ neat groups, and the total distance still falls as $k$ grows. To judge whether structure is real, compare with the same method run on data with the structure removed (shuffled or simulated), and check stability: do the clusters survive on another period?

## Step 6: Putting it together

**Worked example.** Daily absolute returns of a coin, clustered into two groups with centres starting at the 25th and 75th percentiles. The groups typically split days into "calm" and "turbulent" ones, with centres a few times apart, and turbulent days come in runs, which is volatility clustering (lesson [[AC Q3.5 Volatility clustering and EWMA|Volatility clustering and EWMA]]) seen through a different lens. As a trading input, the regime of **today** is known only from data up to today, assigned with centres fitted earlier.

> [!example] Exercise: Two volatility regimes
> Write `vol_regimes(abs_r, train_end)`: run one-dimensional k-means with two centres on `abs_r[:train_end]` (start the centres at its 25th and 75th percentiles, 50 iterations), then assign **every** day, including later ones, to the nearer fitted centre. Return `(labels, centres)` with label 1 for the higher-volatility centre.
>
> Start from:
> ```python
> import numpy as np
>
> def vol_regimes(abs_r, train_end):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def vol_regimes(abs_r, train_end):
>     x = np.asarray(abs_r, dtype=float)
>     tr = x[:train_end]
>     c = np.percentile(tr, [25, 75]).astype(float)
>     for _ in range(50):
>         lab = np.abs(tr[:, None] - c[None, :]).argmin(axis=1)
>         for j in range(2):
>             if np.any(lab == j):
>                 c[j] = tr[lab == j].mean()
>     c = np.sort(c)
>     return np.abs(x[:, None] - c[None, :]).argmin(axis=1), c
> ```

## Step 7: Work it by hand

1. What is the correlation distance for $\rho = 0.5$?
2. One-dimensional k-means, points 1, 2, 9, 10, centres starting at 1 and 2. What are the centres after one round?
3. Why can you not choose $k$ by the lowest total squared distance?
4. Regime labels from k-means fitted on 2018-2024 are used in a 2018-2024 backtest. What is wrong?

> [!info] Solutions
> 1. $\sqrt{2 \times 0.5} = 1$.
> 2. Assign: 1 → first centre; 2, 9, 10 → second (closer to 2). Update: 1 and 7.
> 3. It always falls as $k$ grows, reaching 0 when every point is its own cluster.
> 4. Look-ahead: each day's regime is assigned with centres that used later data.

## Check yourself

**1. What is the main risk of unsupervised methods?**

- A. They always find structure, even in noise, and have no test score to check it
- B. They need labels
- C. They cannot handle many assets

> [!success]- Answer
> **A. They always find structure, even in noise, and have no test score to check it** Compare with shuffled data and check stability.

**2. Which two steps does k-means alternate?**

- A. Split and merge
- B. Assign points to the nearest centre, then move each centre to its points' mean
- C. Fit and prune

> [!success]- Answer
> **B. Assign points to the nearest centre, then move each centre to its points' mean** Each step lowers the total squared distance.

**3. What is the correlation distance for ρ = 0?**

- A. 0
- B. √2
- C. 1

> [!success]- Answer
> **B. √2** √(2(1 − ρ)).

**4. Why fit regime clusters on past data only?**

- A. To make them more stable
- B. Because fitting on the full history is look-ahead for any decision made inside it
- C. Because old data are wrong

> [!success]- Answer
> **B. Because fitting on the full history is look-ahead for any decision made inside it** Assign new days with earlier centres.

**5. What does hierarchical risk parity use instead of inverting the covariance matrix?**

- A. Equal weights
- B. A clustering tree of the assets
- C. The lasso

> [!success]- Answer
> **B. A clustering tree of the assets** Allocations within and between clusters.

---

Up: [[Academy Index]] · Previous: [[AC Q6.8 Overfitting the search|Overfitting the search]] · Next: [[AC Q6.10 Neural networks, honestly|Neural networks, honestly]]
