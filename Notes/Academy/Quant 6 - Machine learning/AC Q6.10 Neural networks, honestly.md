---
tags: [academy, lesson]
lesson: q-neural-nets
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q6-10-neural-nets.lesson
---

# Q6.10 Neural networks, honestly

> **In plain words:** Neurons and layers, gradient descent and stochastic gradients, backpropagation for one hidden layer, early stopping, why deep learning rarely helps on low signal-to-noise market data, and a checklist for any ML trading claim.

Up: [[Academy Index]] · Previous: [[AC Q6.9 Unsupervised learning - clusters and regimes|Unsupervised learning: clusters and regimes]] · Next: [[AC E1.1 Layouts, colours and the Academy itself|Layouts, colours and the Academy itself]]

| | |
|---|---|
| Path | Quant 6 · Machine learning · quant track, in order |
| Kind | General trading knowledge |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q6.10 · about the Research tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q6.4 Classification and probabilities|Classification and probabilities]] and [[AC Q1.6 Calculus for finance|Calculus for finance]]

> [!abstract]- Words used here
> - **Baseline**: What happens anyway, without your idea. You compare with it.
> - **In-sample**: The older data used to choose or build something.

## What you will learn

1. From logistic regression to a network
2. Gradient descent and stochastic gradients
3. Backpropagation
4. Early stopping and regularisation
5. Why deep learning rarely helps here
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: From logistic regression to a network

A logistic regression (lesson [[AC Q6.4 Classification and probabilities|Classification and probabilities]]) is a single **neuron**: a weighted sum of inputs passed through a non-linear function. A **neural network** stacks layers of them:

$$ h = \tanh(W_1x + b_1), \qquad \hat{y} = \sigma(w_2^\top h + b_2) $$

The hidden layer $h$ builds new features from combinations of the inputs, and the output layer combines those. With enough hidden units, such a network can approximate almost any smooth function. That flexibility is the attraction, and in market data the danger.

## Step 2: Gradient descent and stochastic gradients

Networks are fitted by minimising the loss with gradient descent: $\theta \leftarrow \theta - \eta\,\nabla L$. Two practical points:

- The **learning rate** $\eta$: too small and training crawls; too large and the loss jumps around or blows up.
- **Stochastic gradient descent** (SGD) estimates the gradient from a small random **mini-batch** of observations at each step. Each step is cheap and noisy; on average it heads downhill, and with a decreasing learning rate it settles near the minimum.

> [!example] Exercise: Linear regression by SGD
> Write `sgd_linear(X, y, lr, epochs, batch, rng)`: start from zero weights; in each epoch, shuffle the row order and step through it in mini-batches of size `batch`, updating $w \leftarrow w - \text{lr}\cdot\frac{2}{m}X_b^\top(X_bw - y_b)$ for each mini-batch of $m$ rows. Return `w`. (No intercept: include a column of ones in `X` if you need one.)
>
> Start from:
> ```python
> import numpy as np
>
> def sgd_linear(X, y, lr, epochs, batch, rng):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def sgd_linear(X, y, lr, epochs, batch, rng):
>     w = np.zeros(X.shape[1])
>     for _ in range(epochs):
>         idx = rng.permutation(len(y))
>         for s in range(0, len(y), batch):
>             b = idx[s:s + batch]
>             w -= lr * 2 / len(b) * X[b].T @ (X[b] @ w - y[b])
>     return w
> ```

## Step 3: Backpropagation

To train a network, you need the gradient of the loss with respect to every weight. **Backpropagation** is the chain rule (lesson [[AC Q1.6 Calculus for finance|Calculus for finance]]) applied from the output backwards. For the network above with log loss, one example at a time:

1. Forward: $z_1 = W_1x + b_1$, $h = \tanh(z_1)$, $\hat{y} = \sigma(w_2^\top h + b_2)$.
2. Output error: $\delta_2 = \hat{y} - y$. Gradients: $\partial L/\partial w_2 = \delta_2 h$, $\partial L/\partial b_2 = \delta_2$.
3. Hidden error: $\delta_1 = \delta_2\,w_2 \odot (1 - h^2)$, since $\tanh' = 1 - \tanh^2$. Gradients: $\partial L/\partial W_1 = \delta_1 x^\top$, $\partial L/\partial b_1 = \delta_1$.

Libraries do this automatically, but writing it once shows there is nothing magic: a network is a differentiable function fitted by gradient descent.

> [!example] Exercise: A small network learns XOR
> XOR (output 1 when exactly one input is 1) cannot be separated by a line, so logistic regression fails on it. Write `train_xor(rng, hidden=4, lr=0.5, epochs=5000)`: inputs `[[0,0],[0,1],[1,0],[1,1]]`, targets `[0,1,1,0]`; initialise `W1` (hidden × 2) and `w2` (hidden) with `rng.normal(0, 1, ...)` and biases at zero; train with full-batch gradient descent using the backpropagation formulas above (average the gradients over the four examples). Return a function `predict(X)` giving the output probabilities.
>
> Start from:
> ```python
> import numpy as np
>
> def train_xor(rng, hidden=4, lr=0.5, epochs=5000):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def train_xor(rng, hidden=4, lr=0.5, epochs=5000):
>     X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
>     y = np.array([0, 1, 1, 0], dtype=float)
>     W1 = rng.normal(0, 1, (hidden, 2)); b1 = np.zeros(hidden)
>     w2 = rng.normal(0, 1, hidden); b2 = 0.0
>     for _ in range(epochs):
>         H = np.tanh(X @ W1.T + b1)
>         p = 1 / (1 + np.exp(-(H @ w2 + b2)))
>         d2 = p - y
>         d1 = d2[:, None] * w2[None, :] * (1 - H ** 2)
>         w2 -= lr * H.T @ d2 / 4; b2 -= lr * d2.mean()
>         W1 -= lr * d1.T @ X / 4; b1 -= lr * d1.mean(axis=0)
>     def predict(Xq):
>         Hq = np.tanh(np.asarray(Xq, dtype=float) @ W1.T + b1)
>         return 1 / (1 + np.exp(-(Hq @ w2 + b2)))
>     return predict
> ```

## Step 4: Early stopping and regularisation

A network trained long enough on noisy data will memorise it. Standard defences:

- **Early stopping**: watch the loss on validation data during training and keep the weights from the epoch where it was lowest. Training loss keeps falling; validation loss falls, then rises.
- **Weight decay**: a ridge penalty on the weights (lesson [[AC Q6.2 Regularisation - ridge and lasso|Regularisation: ridge and lasso]]).
- **Dropout**: randomly switch off hidden units during training, so the network cannot rely on any one of them.
- **Smaller networks**: with weak signals, a network with a handful of hidden units often does as well as a deep one.

> [!example] Exercise: Early stopping
> Write `train_curve(X_tr, y_tr, X_va, y_va, lr, epochs)`: fit a linear model with full-batch gradient descent on squared error (start at zero; gradient $\frac{2}{n}X^\top(Xw - y)$), and after each epoch record the training and the validation mean squared error. Return `(train_errors, val_errors)` as arrays. The check uses 60 noisy features and only 80 training rows.
>
> Start from:
> ```python
> import numpy as np
>
> def train_curve(X_tr, y_tr, X_va, y_va, lr, epochs):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def train_curve(X_tr, y_tr, X_va, y_va, lr, epochs):
>     w = np.zeros(X_tr.shape[1]); tr, va = [], []
>     for _ in range(epochs):
>         w -= lr * 2 / len(y_tr) * X_tr.T @ (X_tr @ w - y_tr)
>         tr.append(np.mean((X_tr @ w - y_tr) ** 2)); va.append(np.mean((X_va @ w - y_va) ** 2))
>     return np.array(tr), np.array(va)
> ```

## Step 5: Why deep learning rarely helps here

Deep networks transformed vision and language because those problems have huge datasets, strong signals, and structure that does not change. Daily market data have the opposite: a few thousand observations per asset, an $R^2$ near zero, and relationships that drift. In that setting:

- The extra flexibility mostly fits noise (lesson [[AC Q6.1 The learning problem in markets|The learning problem in markets]]).
- Results are fragile: different random seeds give different models with similar in-sample scores and different out-of-sample results.
- Simple, regularised linear models and small trees are hard to beat once costs and honest validation are included.

Networks do find uses where data are plentiful and structure is richer, such as high-frequency order-book data, text, or very large cross-sections, and even there the evaluation rules of this part apply.

## Step 6: Putting it together

**A checklist for any ML trading claim**, your own included:

1. Are all features computable at decision time, with no full-sample normalisation? ([[AC Q6.6 Features and labels for market data|Features and labels for market data]])
2. Was validation in time order, with purging and an embargo for overlapping labels? ([[AC Q6.3 Cross-validation for time series|Cross-validation for time series]])
3. How many trials (features, models, settings) were made, and is the result haircut for them? ([[AC Q6.8 Overfitting the search|Overfitting the search]])
4. Is the information coefficient plausible (not 0.3), and does the result survive realistic costs? ([[AC Q6.7 From predictions to profits|From predictions to profits]])
5. Was a final test period kept aside and used once?
6. Does a simple baseline (linear model, single feature in the Signal lab) do almost as well? If so, prefer it.

## Step 7: Work it by hand

1. $h = \tanh(z)$ with $z = 0$. What are $h$ and $\tanh'(z)$?
2. A network has 10 inputs, 32 hidden units and one output. How many weights and biases?
3. Validation loss is lowest at epoch 40 of 200. Which weights do you keep?
4. A model beats a linear baseline by 0.1 % in validation MSE after 50 architectures were tried. How convinced should you be?

> [!info] Solutions
> 1. $h = 0$; $\tanh'(0) = 1 - 0 = 1$.
> 2. $10 \times 32 + 32 = 352$ in the hidden layer, $32 + 1 = 33$ in the output: 385.
> 3. Those from epoch 40.
> 4. Hardly at all: a tiny gain after 50 tries is what selection alone produces. Prefer the baseline unless a clean test period confirms the gain.

## Check yourself

**1. What is a single logistic regression, in network terms?**

- A. One neuron with a sigmoid output
- B. A deep network
- C. A decision tree

> [!success]- Answer
> **A. One neuron with a sigmoid output** Networks stack many such units.

**2. What does stochastic gradient descent use at each step?**

- A. The full dataset
- B. A small random mini-batch
- C. Only the last observation

> [!success]- Answer
> **B. A small random mini-batch** Cheap, noisy steps that head downhill on average.

**3. What is backpropagation?**

- A. A way to choose the learning rate
- B. The chain rule applied from the output backwards to get every weight's gradient
- C. A validation method

> [!success]- Answer
> **B. The chain rule applied from the output backwards to get every weight's gradient** Libraries automate it.

**4. What does early stopping keep?**

- A. The weights after the last epoch
- B. The weights from the epoch with the lowest validation loss
- C. The weights with the lowest training loss

> [!success]- Answer
> **B. The weights from the epoch with the lowest validation loss** Training loss always keeps falling.

**5. Why does deep learning rarely beat simple models on daily returns?**

- A. Networks cannot model non-linear relationships
- B. Little data, very weak and changing signal: extra flexibility mostly fits noise
- C. Markets are perfectly efficient

> [!success]- Answer
> **B. Little data, very weak and changing signal: extra flexibility mostly fits noise** Simple regularised models are hard to beat after costs.

---

Up: [[Academy Index]] · Previous: [[AC Q6.9 Unsupervised learning - clusters and regimes|Unsupervised learning: clusters and regimes]] · Next: [[AC E1.1 Layouts, colours and the Academy itself|Layouts, colours and the Academy itself]]
