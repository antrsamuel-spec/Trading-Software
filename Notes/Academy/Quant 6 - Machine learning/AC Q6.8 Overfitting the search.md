---
tags: [academy, lesson]
lesson: q-ml-overfitting
path: quant track
minutes: 52
source: frontend/src/academy/lessons/q6-08-overfitting.lesson
---

# Q6.8 Overfitting the search

> **In plain words:** Why every hyperparameter, feature and model tried is a trial, the best of a grid on pure noise, the probability of backtest overfitting by combinatorially symmetric cross-validation, and haircutting a Sharpe ratio for the number of trials.

Up: [[Academy Index]] · Previous: [[AC Q6.7 From predictions to profits|From predictions to profits]] · Next: [[AC Q6.9 Unsupervised learning - clusters and regimes|Unsupervised learning: clusters and regimes]]

| | |
|---|---|
| Path | Quant 6 · Machine learning · quant track, in order |
| Kind | General trading knowledge |
| Time | about 52 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q6.8 · about the Robustness and Optimize tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]] and [[AC Q6.3 Cross-validation for time series|Cross-validation for time series]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **In-sample**: The older data used to choose or build something.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **t-statistic**: How large a result is compared with what luck produces.

## What you will learn

1. Every choice is a trial
2. The best of a grid on noise
3. The probability of backtest overfitting
4. Haircutting the Sharpe ratio
5. Putting it together
6. Work it by hand
7. Check yourself (5 questions)

## Step 1: Every choice is a trial

Lesson [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]] showed that the best of many useless backtests looks good. ML makes the problem far larger, because the search is hidden inside the tools:

- every feature added or dropped, every model type, every hyperparameter setting, every label definition;
- every time you look at a validation score and change something.

A random search over 200 settings, each scored by cross-validation, is 200 trials, even if the final report shows one model. The number of trials must be **counted**, honestly, including the ones that were thrown away. The app's Robustness tab asks for this number when it computes the deflated Sharpe ratio, and when you send the Optimize tab's best setting there, it passes on how many settings were tried.

## Step 2: The best of a grid on noise

The exercise shows the effect in its simplest form. Fifty momentum rules (hold the sign of the last $k$-day return, for $k = 1$ to 50) on a random walk, which has nothing to find. The best rule in sample has a clearly positive Sharpe ratio; the same rule out of sample has nothing.

> [!example] Exercise: The best of a grid on a random walk
> Write `momentum_returns(r, k)`: the daily returns of holding `sign(r[t-k] + ... + r[t-1])` on day `t`, for `t = k .. n-1`, padded with zeros at the start so the length is `n`. Write `sharpe(x)`: mean over standard deviation (0 if the standard deviation is 0). Write `best_in_out(r_in, r_out, ks)`: pick the `k` with the highest in-sample Sharpe, and return `(sharpe_in, sharpe_out)` for that `k`.
>
> Start from:
> ```python
> import numpy as np
>
> def momentum_returns(r, k):
>     raise NotImplementedError("Replace this line with your code")
>
> def sharpe(x):
>     raise NotImplementedError("Replace this line with your code")
>
> def best_in_out(r_in, r_out, ks):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def momentum_returns(r, k):
>     r = np.asarray(r, dtype=float)
>     c = np.concatenate([[0.0], np.cumsum(r)])
>     out = np.zeros(len(r))
>     t = np.arange(k, len(r))
>     out[k:] = np.sign(c[t] - c[t - k]) * r[k:]
>     return out
>
> def sharpe(x):
>     s = np.std(x)
>     return float(np.mean(x) / s) if s > 0 else 0.0
>
> def best_in_out(r_in, r_out, ks):
>     k = max(ks, key=lambda k: sharpe(momentum_returns(r_in, k)))
>     return sharpe(momentum_returns(r_in, k)), sharpe(momentum_returns(r_out, k))
> ```

## Step 3: The probability of backtest overfitting

Bailey, Borwein, López de Prado and Zhu proposed a direct measure: how often does the configuration that is best in sample turn out **below the median** out of sample? Their method, **combinatorially symmetric cross-validation** (CSCV):

1. Put the returns of all $N$ configurations side by side in a matrix ($T$ periods × $N$ columns) and cut the periods into $S$ blocks.
2. For every way of choosing $S/2$ blocks as "in sample" (the rest out of sample): find the best configuration in sample, and its relative rank $\omega$ among all configurations out of sample (near 1 = top, near 0 = bottom).
3. The **probability of backtest overfitting** (PBO) is the share of splits in which $\omega \le 0.5$, the winner landing in the bottom half.

For pure noise, PBO is about 50 %: the in-sample winner is a coin flip out of sample. A PBO near 0 means the in-sample ranking carries over.

> [!example] Exercise: The probability of backtest overfitting
> Write `pbo(M, S)`: `M` is a `T × N` matrix of returns. Split the rows into `S` equal blocks; for every combination of `S // 2` blocks (`itertools.combinations`), use those rows as in-sample and the rest as out-of-sample, pick the column with the highest in-sample mean divided by standard deviation, compute its out-of-sample rank among all columns as $\omega = \text{rank}/(N + 1)$ (rank 1 = worst), and count $\omega \le 0.5$. Return the share.
>
> Start from:
> ```python
> import numpy as np
> from itertools import combinations
>
> def pbo(M, S):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from itertools import combinations
>
> def pbo(M, S):
>     T, N = M.shape
>     blocks = np.array_split(np.arange(T), S)
>     hits = total = 0
>     for ins in combinations(range(S), S // 2):
>         i_rows = np.concatenate([blocks[b] for b in ins])
>         o_rows = np.concatenate([blocks[b] for b in range(S) if b not in ins])
>         sr_in = M[i_rows].mean(0) / M[i_rows].std(0)
>         sr_out = M[o_rows].mean(0) / M[o_rows].std(0)
>         best = int(np.argmax(sr_in))
>         rank = 1 + np.sum(sr_out < sr_out[best])
>         hits += rank / (N + 1) <= 0.5
>         total += 1
>     return hits / total
> ```

## Step 4: Haircutting the Sharpe ratio

A simple correction (Harvey and Liu) treats the best Sharpe ratio as a test statistic and adjusts its p-value for the number of trials, then converts back:

1. $t = SR\sqrt{T}$ for an annual Sharpe ratio $SR$ over $T$ years; two-sided $p = 2(1 - \Phi(t))$.
2. Bonferroni: $p_\text{adj} = \min(1, N \cdot p)$ for $N$ trials.
3. Haircut Sharpe ratio: $SR_\text{adj} = \Phi^{-1}(1 - p_\text{adj}/2)/\sqrt{T}$.

Bonferroni is conservative when the trials are correlated (similar parameter settings), so the true haircut lies between none and this one. The deflated Sharpe ratio in the Robustness tab is a more refined version of the same idea.

> [!example] Exercise: A haircut Sharpe ratio
> Write `haircut(sr, T, N)` following the three steps above, using `statistics.NormalDist`. Return 0 if $p_\text{adj} = 1$.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def haircut(sr, T, N):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> from statistics import NormalDist
>
> def haircut(sr, T, N):
>     nd = NormalDist()
>     p = 2 * (1 - nd.cdf(sr * math.sqrt(T)))
>     p_adj = min(1.0, N * p)
>     if p_adj >= 1.0:
>         return 0.0
>     return nd.inv_cdf(1 - p_adj / 2) / math.sqrt(T)
> ```

## Step 5: Putting it together

**Worked example.** You tried 200 hyperparameter settings; the best shows an annual Sharpe ratio of 1.5 over 4 years.

- $t = 1.5 \times 2 = 3$; $p = 0.0027$.
- Adjusted for 200 trials: $p_\text{adj} = 0.54$.
- Haircut Sharpe ratio: $\Phi^{-1}(0.73)/2 = 0.61/2 = 0.31$.

From 1.5 to about 0.3, and that is before costs and before asking whether the future resembles the past. A research log that records every trial is the only way to do this arithmetic honestly.

## Step 6: Work it by hand

1. You tried 5 feature sets × 4 model types × 10 settings. How many trials?
2. Annual Sharpe 1.2 over 3 years. What is the t-statistic?
3. $p = 0.004$, 50 trials. What is the Bonferroni-adjusted p-value?
4. CSCV gives PBO = 0.55. What does it mean?

> [!info] Solutions
> 1. 200.
> 2. $1.2\sqrt{3} = 2.08$.
> 3. $0.2$.
> 4. The configuration that wins in sample lands in the bottom half out of sample more often than not: the selection is no better than chance.

## Check yourself

**1. What counts as a trial in an ML search?**

- A. Only the final model
- B. Every feature set, model, setting and label tried, including discarded ones
- C. Only models that were backtested

> [!success]- Answer
> **B. Every feature set, model, setting and label tried, including discarded ones** Hidden trials are still trials.

**2. The best of 50 momentum rules on a random walk shows what out of sample?**

- A. The same Sharpe ratio as in sample
- B. About nothing
- C. A negative Sharpe ratio of the same size

> [!success]- Answer
> **B. About nothing** The in-sample edge was selection.

**3. What does a PBO of about 50 % indicate?**

- A. The in-sample winner is no better than a coin flip out of sample
- B. Half the strategies are profitable
- C. A 50 % chance of profit

> [!success]- Answer
> **A. The in-sample winner is no better than a coin flip out of sample** Pure noise gives about 50 %.

**4. Why is the Bonferroni haircut conservative?**

- A. It ignores the number of trials
- B. It treats correlated trials as independent
- C. It uses too few years

> [!success]- Answer
> **B. It treats correlated trials as independent** Similar settings are not independent tests.

**5. Best Sharpe 1.5 over 4 years after 200 trials: roughly what remains after the haircut?**

- A. 1.5
- B. 1.0
- C. About 0.3

> [!success]- Answer
> **C. About 0.3** p rises from 0.0027 to 0.54.

---

Up: [[Academy Index]] · Previous: [[AC Q6.7 From predictions to profits|From predictions to profits]] · Next: [[AC Q6.9 Unsupervised learning - clusters and regimes|Unsupervised learning: clusters and regimes]]
