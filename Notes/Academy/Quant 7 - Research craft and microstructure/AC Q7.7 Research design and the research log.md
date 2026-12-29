---
tags: [academy, lesson]
lesson: q-research-design
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q7-07-research-design.lesson
---

# Q7.7 Research design and the research log

> **In plain words:** Starting from a mechanism, writing the hypothesis and test down before looking, keeping a log of every trial, the stricter t-statistic that many trials require, why peeking at a holdout destroys it, and the smallest Sharpe ratio a sample can show.

Up: [[Academy Index]] · Previous: [[AC Q7.6 Backtest realism - fills and costs|Backtest realism: fills and costs]] · Next: [[AC Q7.8 Data pitfalls|Data pitfalls]]

| | |
|---|---|
| Path | Quant 7 · Research craft and microstructure · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q7.7 · about the Research window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.10 Designing an honest test|Designing an honest test]], [[AC Q6.8 Overfitting the search|Overfitting the search]] and [[AC 6.1 Where an edge can come from|Where an edge can come from]]

> [!abstract]- Words used here
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **In-sample**: The older data used to choose or build something.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **t-statistic**: How large a result is compared with what luck produces.

## What you will learn

1. Start from a mechanism
2. Write it down first
3. The research log
4. A holdout is used once
5. The smallest edge a sample can show
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Start from a mechanism

The most reliable protection against fooling yourself is to start from a reason an edge **should** exist (lesson [[AC 6.1 Where an edge can come from|Where an edge can come from]]): someone pays for immediacy, someone is forced to trade (liquidations, funding resets, index rebalances), someone has a behavioural bias, or someone takes a risk and is paid for it. A pattern found by searching, with no mechanism, is far more likely to be noise. A mechanism also says when the edge should stop working, which helps later monitoring (lesson [[AC Q7.10 From idea to live - monitoring and stopping|From idea to live: monitoring and stopping]]).

## Step 2: Write it down first

Before looking at results, write:

1. **Hypothesis**: what should happen, and why.
2. **Data and period**: which instrument, timeframe and dates, including the holdout kept aside.
3. **Test and threshold**: which statistic, and what result counts as support.
4. **What would change your mind**.

This is pre-registration, borrowed from medicine. It does not stop you exploring; it separates exploration (which generates ideas) from confirmation (which tests one). Lesson [[AC 6.14 From idea to evidence - a research routine|From idea to evidence: a research routine]] gives the practical routine in this app.

## Step 3: The research log

Every trial (each feature, setting, rule, timeframe looked at) goes in a log, including the ones that failed. The log is what makes the corrections of lessons [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]] and [[AC Q6.8 Overfitting the search|Overfitting the search]] possible: without an honest count of trials, no correction is honest.

This app's Signal lab and Robustness window take a number of trials and raise the bar accordingly. The Signal lab requires a t-statistic of

$$ t_\text{req} = \Phi^{-1}\left(1 - \frac{0.025}{N}\right) $$

for $N$ trials: a Bonferroni correction of a two-sided 5 % test. One trial needs 1.96; 20 trials need 3.02; 100 need 3.48.

> [!example] Exercise: A research log with a moving bar
> Write `required_t(trials)` from the formula above (using `statistics.NormalDist`). Then write `Ledger`, a class with `add(name, t)` to record a trial and `passed()` to return the names of the trials whose $|t|$ clears the bar for the **current** number of trials.
>
> Start from:
> ```python
> from statistics import NormalDist
>
> def required_t(trials):
>     raise NotImplementedError("Replace this line with your code")
>
> class Ledger:
>     def __init__(self):
>         raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> from statistics import NormalDist
>
> def required_t(trials):
>     return NormalDist().inv_cdf(1 - 0.025 / max(trials, 1))
>
> class Ledger:
>     def __init__(self):
>         self.rows = []
>
>     def add(self, name, t):
>         self.rows.append((name, t))
>
>     def passed(self):
>         bar = required_t(len(self.rows))
>         return [n for n, t in self.rows if abs(t) >= bar]
> ```

## Step 4: A holdout is used once

The final holdout period (lesson [[AC Q6.1 The learning problem in markets|The learning problem in markets]]) answers one question, once. If you look, adjust, and look again, each look is another trial on the same data. With $k$ variants each checked on the holdout and the best one kept, the chance that a useless idea passes a 5 % test is about $1 - 0.95^k$: 23 % after 5 looks, 40 % after 10.

> [!example] Exercise: The cost of peeking at the holdout
> Write `peek_fpr(rng, k, n, reps)`: in each of `reps` repetitions, test `k` useless variants on a holdout of `n` independent standard normal returns each (a fresh draw per variant), and record whether **any** has $|t| > 1.96$. Return the share of repetitions where one passed.
>
> Start from:
> ```python
> import numpy as np
>
> def peek_fpr(rng, k, n, reps):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def peek_fpr(rng, k, n, reps):
>     x = rng.standard_normal((reps, k, n))
>     t = x.mean(axis=2) / (x.std(axis=2, ddof=1) / np.sqrt(n))
>     return float((np.abs(t) > 1.96).any(axis=1).mean())
> ```

## Step 5: The smallest edge a sample can show

The t-statistic of a Sharpe ratio $SR$ (annual) over $T$ years is about $SR\sqrt{T}$. To reach $t = 2$:

$$ T \approx \left(\frac{2}{SR}\right)^2 $$

A Sharpe ratio of 1 needs 4 years; 0.5 needs 16 years. With 80 % power, replace 2 by 2.8: 8 and 31 years. Most strategies' histories are too short to prove a modest edge statistically, which is why mechanism, out-of-sample consistency and small live tests carry so much weight.

> [!question] Practice: Years needed for a Sharpe ratio
> In the app this gives a new task with new numbers each time.

> [!example] Exercise: Years of data for a Sharpe ratio
> Write `years_needed(sr, t=2.0)`: $(t/SR)^2$. Write `min_sharpe(years, t=2.0)`: the smallest annual Sharpe ratio that reaches `t` in that many years, $t/\sqrt{\text{years}}$.
>
> Start from:
> ```python
> import math
>
> def years_needed(sr, t=2.0):
>     raise NotImplementedError("Replace this line with your code")
>
> def min_sharpe(years, t=2.0):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def years_needed(sr, t=2.0):
>     return (t / sr) ** 2
>
> def min_sharpe(years, t=2.0):
>     return t / math.sqrt(years)
> ```

## Step 6: Putting it together

**Worked example.** You have three years of data and an idea with a believable mechanism. You write down the hypothesis, keep the last year as a holdout, and log every variant you try on the first two years: 12 in all.

- The bar for 12 trials: $\Phi^{-1}(1 - 0.025/12) = 2.87$.
- On two years, a t of 2.87 means an annual Sharpe ratio of about $2.87/\sqrt{2} = 2.0$: only a strong effect can pass.
- The holdout year is then tested once. Even a real Sharpe ratio of 1 gives $t \approx 1$ in one year, so the holdout can catch a disaster but cannot prove a modest edge.

The conclusion is not "give up": it is that evidence accumulates across mechanism, in-sample tests, a clean holdout and a small live test, and no single number settles it.

## Step 7: Work it by hand

1. What t-statistic does the Signal lab require for 5 trials? ($\Phi^{-1}(0.995) = 2.576$)
2. A useless idea is checked on the holdout in 5 variants. Roughly how likely is a false pass?
3. How many years does a Sharpe ratio of 0.8 need for $t = 2$?
4. Why does a mechanism help even if it cannot be tested directly?

> [!info] Solutions
> 1. $1 - 0.025/5 = 0.995$: 2.576.
> 2. $1 - 0.95^5 = 23\%$.
> 3. $(2/0.8)^2 = 6.25$.
> 4. A pattern with a reason to exist is far more likely to be real (a higher prior, lesson [[AC Q1.2 Probability and Bayes' rule|Probability and Bayes' rule]]), and the mechanism says when it should stop working.

## Check yourself

**1. What does pre-registration separate?**

- A. Exploration, which generates ideas, from confirmation, which tests one
- B. Training from testing data
- C. Fees from slippage

> [!success]- Answer
> **A. Exploration, which generates ideas, from confirmation, which tests one** Write the hypothesis and test down before looking.

**2. Why must failed trials go into the research log?**

- A. To save storage
- B. Because corrections for multiple testing need the full count
- C. To improve the model

> [!success]- Answer
> **B. Because corrections for multiple testing need the full count** Without the count, no correction is honest.

**3. The Signal lab's required t for 20 trials is about:**

- A. 1.96
- B. 3.02
- C. 5

> [!success]- Answer
> **B. 3.02** Φ⁻¹(1 − 0.025/20).

**4. Ten variants are checked on a holdout and the best kept. The false-positive rate is about:**

- A. 5 %
- B. 40 %
- C. 100 %

> [!success]- Answer
> **B. 40 %** Each look is another trial: 1 − 0.95¹⁰.

**5. How many years does an annual Sharpe ratio of 0.5 need to reach t = 2?**

- A. 4
- B. 16
- C. 2

> [!success]- Answer
> **B. 16** Years needed = (t / SR)² = (2 / 0.5)².

---

Up: [[Academy Index]] · Previous: [[AC Q7.6 Backtest realism - fills and costs|Backtest realism: fills and costs]] · Next: [[AC Q7.8 Data pitfalls|Data pitfalls]]
