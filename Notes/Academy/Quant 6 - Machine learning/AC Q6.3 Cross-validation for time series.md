---
tags: [academy, lesson]
lesson: q-cv-time
path: quant track
minutes: 52
source: frontend/src/academy/lessons/q6-03-cv.lesson
---

# Q6.3 Cross-validation for time series

> **In plain words:** Why ordinary k-fold cross-validation leaks information in market data, overlapping labels, purging and embargo, walk-forward validation, and nested validation for choosing hyperparameters.

Up: [[Academy Index]] · Previous: [[AC Q6.2 Regularisation - ridge and lasso|Regularisation: ridge and lasso]] · Next: [[AC Q6.4 Classification and probabilities|Classification and probabilities]]

| | |
|---|---|
| Path | Quant 6 · Machine learning · quant track, in order |
| Kind | General trading knowledge |
| Time | about 52 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q6.3 · about the Research window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q6.2 Regularisation - ridge and lasso|Regularisation: ridge and lasso]] and [[AC Q2.6 When regressions lie|When regressions lie]]

> [!abstract]- Words used here
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Cross-validation and its assumption
2. Seeing the leak
3. Purging and embargo
4. Walk-forward validation
5. Nested validation
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Cross-validation and its assumption

**k-fold cross-validation** splits the data into $k$ parts, trains on $k - 1$ and tests on the remaining one, rotating so that every part is tested once. The average test error estimates performance on new data, using all the data.

It assumes the observations are **independent**. Market data break that assumption in two ways:

- **Serial dependence**: today resembles yesterday (volatility clusters, slow features drift).
- **Overlapping labels**: a label such as "the return over the next 20 days" for day $t$ shares 19 days with the label for day $t + 1$ (lesson [[AC Q2.6 When regressions lie|When regressions lie]]).

If the folds are drawn at random, almost every test day has its neighbours in the training set, with nearly the same features and nearly the same label. The model can "predict" the test label by remembering its neighbour's. The cross-validation score then looks excellent and means nothing.

## Step 2: Seeing the leak

The exercise makes the leak concrete. The feature drifts slowly (like a long moving average), the label is the sum of the next 20 **independent** returns, so there is truly nothing to predict. A one-nearest-neighbour model, tested with random folds, still scores high, because its nearest neighbour in feature space is usually its neighbour in time and shares most of its label.

> [!example] Exercise: Leakage from random folds
> Write `nn1_corr(x, y, train, test)`: for each test index, find the training index whose feature `x` is closest, predict that training point's label, and return the correlation between predictions and the true test labels. The check compares random folds with one contiguous block.
>
> Start from:
> ```python
> import numpy as np
>
> def nn1_corr(x, y, train, test):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def nn1_corr(x, y, train, test):
>     d = np.abs(x[test][:, None] - x[train][None, :])
>     pred = y[train][np.argmin(d, axis=1)]
>     return float(np.corrcoef(pred, y[test])[0, 1])
> ```

## Step 3: Purging and embargo

López de Prado's fix keeps k-fold's use of all data but respects time:

- Make each test fold a **contiguous block** of time.
- **Purge**: remove from training every observation whose label window overlaps any test label window. With labels covering $h$ days, that is the $h - 1$ observations before the block and the $h - 1$ after it.
- **Embargo**: also drop a few observations after the test block, because serial dependence (volatility, slow features) carries information beyond the label window.

The cost is a little less training data; the gain is a score you can believe.

> [!example] Exercise: Purged k-fold indices
> Write `purged_folds(n, k, h, embargo)`: split `0..n-1` into `k` contiguous test blocks (use `np.array_split`). For each block from `a` to `b - 1`, the training set is every index `i` outside the range $a - h < i < b - 1 + h + \text{embargo}$. Return a list of `(train, test)` index arrays.
>
> Start from:
> ```python
> import numpy as np
>
> def purged_folds(n, k, h, embargo):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def purged_folds(n, k, h, embargo):
>     out = []
>     for test in np.array_split(np.arange(n), k):
>         a, b = test[0], test[-1] + 1
>         i = np.arange(n)
>         train = i[(i <= a - h) | (i >= b - 1 + h + embargo)]
>         out.append((train, test))
>     return out
> ```

## Step 4: Walk-forward validation

**Walk-forward** imitates real use: train on everything up to a date, test on the next period, move forward, repeat. It never trains on the future, at the price of fewer and smaller training sets early on. The app's walk-forward evaluation for strategies uses the same idea (lesson [[AC Q3.4 Forecasting honestly|Forecasting honestly]] for forecasts).

- **Expanding window**: the training set grows each step. More data, but old regimes stay in.
- **Rolling window**: a fixed length, forgetting the oldest data. Adapts faster, noisier.

Purged k-fold uses more data and gives more test periods; walk-forward is the most realistic. Using both, and checking that they agree, is a good habit.

> [!example] Exercise: Walk-forward splits
> Write `walk_forward_splits(n, initial, step, gap=0)`: expanding-window splits. The first training set is `0..initial-1-gap`, the first test set `initial..initial+step-1`; then move forward by `step` until the data run out (a final shorter test set is allowed). Return a list of `(train, test)` arrays.
>
> Start from:
> ```python
> import numpy as np
>
> def walk_forward_splits(n, initial, step, gap=0):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def walk_forward_splits(n, initial, step, gap=0):
>     out, s = [], initial
>     while s < n:
>         out.append((np.arange(0, s - gap), np.arange(s, min(s + step, n))))
>         s += step
>     return out
> ```

## Step 5: Nested validation

If you choose hyperparameters (the ridge penalty, the tree depth) by cross-validation and then report that same cross-validation score, the score is optimistic: it is the best of several tries. **Nested** validation uses an inner loop, inside each training set, to choose the hyperparameters, and an outer loop to score the whole procedure. The outer score estimates how well "my method, including its tuning" works. In time series, both loops must respect time order and purging.

## Step 6: Putting it together

**Worked example.** 1,000 daily observations, labels covering the next 20 days, 5-fold purged cross-validation with an embargo of 10.

- Each test block has 200 days.
- For a middle block, training loses 19 days before it and $19 + 10 = 29$ after: 48 days out of 800, 6 %.
- For the first and last blocks, only one side is lost.

Six percent less training data in exchange for a score that is not inflated by shared labels: an easy trade.

## Step 7: Work it by hand

1. Labels cover the next 20 days. With random 5-fold splits, roughly what share of test observations have a training neighbour within one day?
2. How many observations does purging remove around a middle test block with $h = 20$, and how many more with an embargo of 5?
3. 1,000 days, walk-forward with 500 initial days and steps of 100. How many test periods?
4. You chose a model's depth by cross-validation, and report the best cross-validation score. Why is it optimistic?

> [!info] Solutions
> 1. Nearly all: each test day has two neighbours, and each is in training with probability 0.8, so the chance that both are in the test set is only about $0.2^2 = 4\%$.
> 2. $19 + 19 = 38$; with the embargo, 43.
> 3. Five.
> 4. It is the maximum over several settings, so it includes some luck. Nested validation removes that.

## Check yourself

**1. Why does random k-fold cross-validation overstate performance on market data?**

- A. Test observations have near-copies (neighbours in time, overlapping labels) in the training set
- B. It uses too little data
- C. It ignores the loss function

> [!success]- Answer
> **A. Test observations have near-copies (neighbours in time, overlapping labels) in the training set** The model can remember a neighbour's label.

**2. What does purging remove?**

- A. Outliers
- B. Training observations whose label windows overlap the test labels
- C. The oldest data

> [!success]- Answer
> **B. Training observations whose label windows overlap the test labels** With h-day labels, h − 1 observations on each side.

**3. What is the embargo for?**

- A. To speed up training
- B. To drop observations just after the test block, where serial dependence still carries information
- C. To hide the test results

> [!success]- Answer
> **B. To drop observations just after the test block, where serial dependence still carries information** Dependence outlasts the label window.

**4. Which validation scheme never trains on data later than the test period?**

- A. Purged k-fold
- B. Walk-forward
- C. Random k-fold

> [!success]- Answer
> **B. Walk-forward** Purged k-fold trains on both sides of the test block.

**5. Why use nested validation?**

- A. To get more training data
- B. So that choosing hyperparameters does not inflate the reported score
- C. To handle missing data

> [!success]- Answer
> **B. So that choosing hyperparameters does not inflate the reported score** The inner loop tunes, the outer loop scores.

---

Up: [[Academy Index]] · Previous: [[AC Q6.2 Regularisation - ridge and lasso|Regularisation: ridge and lasso]] · Next: [[AC Q6.4 Classification and probabilities|Classification and probabilities]]
