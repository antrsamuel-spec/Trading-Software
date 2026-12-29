---
tags: [academy, lesson]
lesson: q-classification
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q6-04-classification.lesson
---

# Q6.4 Classification and probabilities

> **In plain words:** Predicting up or down with logistic regression, log loss and its link to likelihood, gradient descent, why accuracy misleads, precision and recall, calibration, and turning probabilities into expected value.

Up: [[Academy Index]] · Previous: [[AC Q6.3 Cross-validation for time series|Cross-validation for time series]] · Next: [[AC Q6.5 Trees, forests and boosting|Trees, forests and boosting]]

| | |
|---|---|
| Path | Quant 6 · Machine learning · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q6.4 · about the Research window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.2 Maximum likelihood|Maximum likelihood]] and [[AC Q6.1 The learning problem in markets|The learning problem in markets]]

> [!abstract]- Words used here
> - **Baseline**: What happens anyway, without your idea. You compare with it.
> - **Squeeze**: A very quiet stretch, or traders forced to buy back (the lesson says which).
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Predicting a direction
2. Log loss
3. Accuracy misleads
4. Calibration
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Predicting a direction

Many trading questions are yes or no: will the price be higher in 4 hours? Will it hit the profit target before the stop? A **classifier** outputs a probability $p = P(y = 1 \mid x)$ rather than a number.

**Logistic regression** is the linear model for this:

$$ p = \sigma(w^\top x + b), \qquad \sigma(z) = \frac{1}{1 + e^{-z}} $$

The sigmoid $\sigma$ squeezes any score into $(0, 1)$. When $w^\top x + b = 0$, $p = 0.5$; when it equals $\ln 3$, $p = 0.75$. The score is the **log-odds**, $\ln(p/(1-p))$.

## Step 2: Log loss

A probability forecast is scored by **log loss** (cross-entropy):

$$ L = -\frac{1}{n}\sum_i \left[y_i\ln p_i + (1 - y_i)\ln(1 - p_i)\right] $$

It is the negative log-likelihood of a Bernoulli model (lesson [[AC Q2.2 Maximum likelihood|Maximum likelihood]]), so minimising it is maximum likelihood. It punishes confident mistakes hard: predicting 0.99 for an event that does not happen costs $-\ln 0.01 = 4.6$. Always predicting 0.5 scores $\ln 2 = 0.693$, the baseline any model must beat.

The gradient has a simple form: $\nabla_w L = \frac{1}{n}X^\top(p - y)$. **Gradient descent** repeats $w \leftarrow w - \eta\,\nabla_w L$ with a small learning rate $\eta$.

> [!question] Practice: Log loss of one forecast
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Logistic regression by gradient descent
> Write `sigmoid(z)`, `log_loss(y, p)` and `fit_logistic(X, y, lr=0.5, steps=2000)`: add a column of ones to `X` for the intercept, start from zero weights, and apply gradient descent; return the weight vector (intercept first).
>
> Start from:
> ```python
> import numpy as np
>
> def sigmoid(z):
>     raise NotImplementedError("Replace this line with your code")
>
> def log_loss(y, p):
>     raise NotImplementedError("Replace this line with your code")
>
> def fit_logistic(X, y, lr=0.5, steps=2000):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def sigmoid(z):
>     return 1 / (1 + np.exp(-z))
>
> def log_loss(y, p):
>     y, p = np.asarray(y, dtype=float), np.asarray(p, dtype=float)
>     return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))
>
> def fit_logistic(X, y, lr=0.5, steps=2000):
>     A = np.column_stack([np.ones(len(y)), X])
>     w = np.zeros(A.shape[1])
>     for _ in range(steps):
>         w -= lr * A.T @ (sigmoid(A @ w) - y) / len(y)
>     return w
> ```

## Step 3: Accuracy misleads

**Accuracy**, the share of correct calls, is a poor score in markets:

- If 53 % of days are up, "always up" is 53 % accurate and knows nothing.
- Accuracy ignores **size**: a strategy right 40 % of the time can make money if its wins are large, and one right 60 % can lose.
- It ignores **confidence**: a 51 % and a 90 % prediction count the same.

The **confusion matrix** counts true positives (TP), false positives (FP), false negatives (FN) and true negatives (TN). From it:

- **Precision** $= TP/(TP + FP)$: of the signals you acted on, how many were right.
- **Recall** $= TP/(TP + FN)$: of the real opportunities, how many you caught.

A trading filter usually wants precision: fewer, better trades.

> [!question] Practice: Precision of a trade filter
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: The confusion matrix
> Write `confusion(y, pred)`: return `(tp, fp, fn, tn)` for 0/1 arrays. Write `precision_recall(y, pred)`: return `(precision, recall)`.
>
> Start from:
> ```python
> import numpy as np
>
> def confusion(y, pred):
>     raise NotImplementedError("Replace this line with your code")
>
> def precision_recall(y, pred):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def confusion(y, pred):
>     y, pred = np.asarray(y), np.asarray(pred)
>     tp = int(np.sum((pred == 1) & (y == 1))); fp = int(np.sum((pred == 1) & (y == 0)))
>     fn = int(np.sum((pred == 0) & (y == 1))); tn = int(np.sum((pred == 0) & (y == 0)))
>     return tp, fp, fn, tn
>
> def precision_recall(y, pred):
>     tp, fp, fn, tn = confusion(y, pred)
>     return tp / (tp + fp), tp / (tp + fn)
> ```

## Step 4: Calibration

A model is **calibrated** if, among all the times it says 60 %, the event happens about 60 % of the time. Calibration matters more than accuracy when probabilities drive position sizes. Check it by grouping predictions into bins (0.5–0.55, 0.55–0.6, ...) and comparing each bin's average prediction with its actual frequency. Flexible models are often **overconfident** out of sample: their 70 % calls come true 55 % of the time.

## Step 5: Putting it together

**Worked example.** A classifier predicts a 55 % chance that a trade wins 1 R (otherwise it loses 1 R). If calibrated, the expected value is $0.55 - 0.45 = 0.10$ R per trade. If it is actually overconfident and wins 52 %, the expected value is 0.04 R, which costs can easily erase. The calibration check is therefore a profit check.

> [!example] Exercise: A calibration table
> Write `calibration(p, y, edges)`: for each bin between consecutive `edges`, return `(mean_predicted, actual_rate, count)` over the predictions in that bin ($\text{edges}[i] \le p < \text{edges}[i+1]$); skip empty bins. Return a list of tuples.
>
> Start from:
> ```python
> import numpy as np
>
> def calibration(p, y, edges):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def calibration(p, y, edges):
>     p, y = np.asarray(p, dtype=float), np.asarray(y, dtype=float)
>     out = []
>     for lo, hi in zip(edges[:-1], edges[1:]):
>         m = (p >= lo) & (p < hi)
>         if m.any():
>             out.append((float(p[m].mean()), float(y[m].mean()), int(m.sum())))
>     return out
> ```

## Step 6: Work it by hand

1. What is the log loss of predicting 0.8 when the event happens? When it does not?
2. TP = 30, FP = 20, FN = 10. What are precision and recall?
3. A score of $w^\top x + b = \ln 3$. What probability does logistic regression give?
4. 53 % of days are up. A model is 54 % accurate. Is that impressive?

> [!info] Solutions
> 1. $-\ln 0.8 = 0.223$; $-\ln 0.2 = 1.609$.
> 2. Precision $30/50 = 0.6$; recall $30/40 = 0.75$.
> 3. $1/(1 + e^{-\ln 3}) = 1/(1 + 1/3) = 0.75$.
> 4. No: "always up" gets 53 %. One extra point could be noise, and accuracy ignores the size of the moves.

## Check yourself

**1. What does logistic regression model?**

- A. The return directly
- B. The log-odds of the event as a linear function of the features
- C. The variance of returns

> [!success]- Answer
> **B. The log-odds of the event as a linear function of the features** p = σ(wᵀx + b).

**2. Always predicting 0.5 gives what log loss?**

- A. ln 2 ≈ 0.693
- B. 0
- C. 1

> [!success]- Answer
> **A. ln 2 ≈ 0.693** The baseline any probability model must beat.

**3. Why is accuracy a poor score for a trading classifier?**

- A. It is hard to compute
- B. It ignores base rates, the size of wins and losses, and confidence
- C. It is always too low

> [!success]- Answer
> **B. It ignores base rates, the size of wins and losses, and confidence** "Always up" can be 53 % accurate.

**4. What does precision measure?**

- A. Of the signals acted on, the share that were right
- B. Of all opportunities, the share caught
- C. The share of correct calls overall

> [!success]- Answer
> **A. Of the signals acted on, the share that were right** Recall is the share of opportunities caught.

**5. A model's 70 % predictions come true 55 % of the time. What is it?**

- A. Calibrated
- B. Overconfident
- C. Underconfident

> [!success]- Answer
> **B. Overconfident** Common for flexible models out of sample.

---

Up: [[Academy Index]] · Previous: [[AC Q6.3 Cross-validation for time series|Cross-validation for time series]] · Next: [[AC Q6.5 Trees, forests and boosting|Trees, forests and boosting]]
