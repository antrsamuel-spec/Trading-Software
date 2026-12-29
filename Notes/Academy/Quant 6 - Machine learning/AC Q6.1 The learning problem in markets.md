---
tags: [academy, lesson]
lesson: q-ml-problem
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q6-01-learning.lesson
---

# Q6.1 The learning problem in markets

> **In plain words:** What machine learning can and cannot do with market data, features, labels and loss functions, the bias–variance trade-off, why low signal-to-noise makes overfitting the central danger, and the train, validation and test split.

Up: [[Academy Index]] · Previous: [[AC Q5.10 Building a portfolio in practice|Building a portfolio in practice]] · Next: [[AC Q6.2 Regularisation - ridge and lasso|Regularisation: ridge and lasso]]

| | |
|---|---|
| Path | Quant 6 · Machine learning · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q6.1 · about the Research window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.5 Linear regression|Linear regression]] and [[AC Q3.4 Forecasting honestly|Forecasting honestly]]

> [!abstract]- Words used here
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Imbalance**: One side is much bigger than the other. In a footprint: at least 3 times.
> - **In-sample**: The older data used to choose or build something.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. What machine learning is, and is not
2. Features, labels and loss
3. Underfitting and overfitting
4. Signal and noise in markets
5. Train, validation and test
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: What machine learning is, and is not

Machine learning (ML) is a family of methods that **fit flexible functions to data** and judge them by how well they predict data they have not seen. Linear regression from [[AC Q2.5 Linear regression|Linear regression]] is the simplest member. The others (regularised regression, trees, forests, boosting, neural networks) differ in how flexible the function is and how they keep that flexibility under control.

Two facts shape everything in this part:

- ML found its successes in problems with a **strong, stable signal**: recognising images, translating text. A cat in 2015 still looks like a cat in 2025.
- Market returns have a **weak, changing signal**. A model that explains 1 % of next-day return variance out of sample would be excellent, and the relationship may fade as others find it.

So in trading, the hard part is not fitting a flexible function. It is making sure the function learned something real and not noise. This app has no ML model built in. The Signal lab ([[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]) tests one feature at a time, which is the honest starting point before any model. This part teaches the methods so that you can use them carefully elsewhere, and recognise overfitted claims.

## Step 2: Features, labels and loss

Every supervised learning problem has three parts:

- **Features** $x$: what you know at decision time (past returns, volatility, funding, order-flow imbalance). They must be computable **before** the decision: the no-look-ahead rule of this app applies here too.
- **Label** $y$: what you want to predict (the next 4-hour return, or whether the price rises 2 % before it falls 1 %).
- **Loss** $L(y, \hat{y})$: how a wrong prediction is scored. Squared error $(y - \hat{y})^2$ for numbers, log loss for probabilities (lesson [[AC Q6.4 Classification and probabilities|Classification and probabilities]]).

Learning means choosing a function $\hat{f}$ from a family (lines, trees, networks) to make the **average loss on new data** small. The average loss on the data used for fitting is always optimistic.

## Step 3: Underfitting and overfitting

For squared error, the expected prediction error at a point splits into three parts:

$$ E\left[(y - \hat{f}(x))^2\right] = \underbrace{\left(E[\hat{f}(x)] - f(x)\right)^2}_{\text{bias}^2} + \underbrace{\operatorname{Var}(\hat{f}(x))}_{\text{variance}} + \underbrace{\sigma^2}_{\text{noise}} $$

- **Bias**: the model is too simple to capture the true relationship $f$ (a line fitted to a curve).
- **Variance**: the model is so flexible that it changes a lot from one sample to the next, because it fits the noise.
- **Noise**: the part of $y$ that no model can predict. In markets this is almost everything.

More flexibility lowers bias and raises variance. The best model sits in between, and **where** depends on how much data and how much noise you have. With lots of noise, the best model is simpler than intuition suggests.

> [!example] Exercise: Training error against test error
> Write `poly_errors(x_tr, y_tr, x_te, y_te, deg)`: fit a polynomial of degree `deg` to the training data with `np.polyfit`, and return `(train_mse, test_mse)`, the mean squared errors on the training and the test data (`np.polyval`). The check fits degrees 1 to 9 to 30 noisy points from a smooth curve.
>
> Start from:
> ```python
> import numpy as np
>
> def poly_errors(x_tr, y_tr, x_te, y_te, deg):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def poly_errors(x_tr, y_tr, x_te, y_te, deg):
>     c = np.polyfit(x_tr, y_tr, deg)
>     tr = np.mean((np.polyval(c, x_tr) - y_tr) ** 2)
>     te = np.mean((np.polyval(c, x_te) - y_te) ** 2)
>     return float(tr), float(te)
> ```

## Step 4: Signal and noise in markets

How much noise can a model fit? Regress pure noise on $p$ unrelated features with $n$ observations, and the in-sample $R^2$ is on average

$$ E[R^2] = \frac{p}{n - 1} $$

even though the true $R^2$ is zero. Compare this with the real signal. Suppose a set of features truly explains 0.5 % of next-day return variance, which would be very valuable. With 50 features and 2,000 days, noise alone adds about $50/1999 = 2.5\%$ in sample: five times the real signal. In-sample fit tells you almost nothing; everything depends on honest out-of-sample tests.

> [!example] Exercise: Nearest neighbours and flexibility
> Write `knn_predict(x_tr, y_tr, x_q, k)`: for each query point in `x_q`, the average of the `y_tr` values of the `k` training points closest to it (one-dimensional features; use `np.argsort` on absolute distances). The check shows that $k$ controls flexibility: $k = 1$ copies the training data, very large $k$ predicts the average.
>
> Start from:
> ```python
> import numpy as np
>
> def knn_predict(x_tr, y_tr, x_q, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def knn_predict(x_tr, y_tr, x_q, k):
>     x_tr, y_tr = np.asarray(x_tr, dtype=float), np.asarray(y_tr, dtype=float)
>     d = np.abs(np.asarray(x_q, dtype=float)[:, None] - x_tr[None, :])
>     idx = np.argsort(d, axis=1)[:, :k]
>     return y_tr[idx].mean(axis=1)
> ```

## Step 5: Train, validation and test

Honest ML uses three separate pieces of data:

1. **Training set**: fit the model's parameters.
2. **Validation set**: choose among models and settings ("hyperparameters" such as the polynomial degree or $k$). Every choice made here uses up some of its honesty.
3. **Test set**: used **once**, at the end, to estimate how the final model will do. If you look at it, change something and look again, it has become a second validation set.

With time series, the three must be in **time order** (train on the past, validate on later data, test on the latest), and overlapping labels need a gap between them. Lesson [[AC Q6.3 Cross-validation for time series|Cross-validation for time series]] covers this in detail.

## Step 6: Putting it together

**Worked example.** You build 50 features and fit a linear model on 2,000 days. In sample, $R^2 = 3\%$. Is that a discovery?

- Pure noise would give about $50/1999 = 2.5\%$ on average. Your 3 % is barely above that.
- Out of sample, a model fitted to noise does **worse** than predicting the average, by roughly the same amount.
- Only an out-of-sample test can separate the two, and with this little signal even that needs a long test period.

> [!example] Exercise: How much noise can be fitted
> Write `insample_r2(rng, n, p)`: simulate `n` observations of `p` independent standard normal features and an independent standard normal label, fit by least squares with an intercept, and return the in-sample $R^2$. Write `expected_r2(n, p)`: $p/(n-1)$.
>
> Start from:
> ```python
> import numpy as np
>
> def insample_r2(rng, n, p):
>     raise NotImplementedError("Replace this line with your code")
>
> def expected_r2(n, p):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def insample_r2(rng, n, p):
>     X = np.column_stack([np.ones(n), rng.standard_normal((n, p))])
>     y = rng.standard_normal(n)
>     coef, *_ = np.linalg.lstsq(X, y, rcond=None)
>     res = y - X @ coef
>     return float(1 - res @ res / ((y - y.mean()) @ (y - y.mean())))
>
> def expected_r2(n, p):
>     return p / (n - 1)
> ```

## Step 7: Work it by hand

1. A model has bias² 0.2, variance 0.5 and the noise variance is 1. What is its expected squared error? A simpler model has bias² 0.4 and variance 0.1. Which is better?
2. 20 noise features, 401 observations. What in-sample $R^2$ do you expect?
3. Why is a test set that has been looked at three times no longer a test set?
4. A model explains 40 % of the variance of daily returns in sample. What is the most likely explanation?

> [!info] Solutions
> 1. $0.2 + 0.5 + 1 = 1.7$ against $0.4 + 0.1 + 1 = 1.5$: the simpler model is better.
> 2. $20/400 = 5\%$.
> 3. Each look that leads to a change is a choice made using its data. After several, the chosen model is partly fitted to the test set, and its test score is optimistic.
> 4. Overfitting or look-ahead (a feature that uses future information). No real daily-return model comes close to that.

## Check yourself

**1. What does machine learning judge a model by?**

- A. How well it fits the training data
- B. How well it predicts data it has not seen
- C. How many parameters it has

> [!success]- Answer
> **B. How well it predicts data it has not seen** Fit on the training data is always optimistic.

**2. Why is overfitting a bigger danger in markets than in image recognition?**

- A. The signal is weak and changing, so flexible models mostly fit noise
- B. Market data are always too small to fit
- C. Markets have no noise

> [!success]- Answer
> **A. The signal is weak and changing, so flexible models mostly fit noise** Real out-of-sample R² for returns is tiny.

**3. In the bias–variance decomposition, what does more model flexibility usually do?**

- A. Raises bias and lowers variance
- B. Lowers bias and raises variance
- C. Lowers both

> [!success]- Answer
> **B. Lowers bias and raises variance** The best flexibility depends on the amount of data and noise.

**4. 50 unrelated features and 2,000 observations: about what in-sample R² does noise alone give?**

- A. 0 %
- B. About 2.5 %
- C. About 25 %

> [!success]- Answer
> **B. About 2.5 %** p / (n − 1) = 50 / 1999.

**5. What is the validation set for?**

- A. Fitting the parameters
- B. Choosing among models and settings
- C. The final, one-time estimate of performance

> [!success]- Answer
> **B. Choosing among models and settings** The test set is kept for the final estimate.

---

Up: [[Academy Index]] · Previous: [[AC Q5.10 Building a portfolio in practice|Building a portfolio in practice]] · Next: [[AC Q6.2 Regularisation - ridge and lasso|Regularisation: ridge and lasso]]
