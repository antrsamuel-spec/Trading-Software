---
tags: [academy, lesson]
lesson: q-test-design
path: quant track
minutes: 46
source: frontend/src/academy/lessons/q2-10-test-design.lesson
---

# Q2.10 Designing an honest test

> **In plain words:** Planning a test before running it, how many trades you need to detect an edge, the minimum detectable effect, why peeking at results inflates false positives, and a protocol that keeps a research programme honest.

Up: [[Academy Index]] · Previous: [[AC Q2.9 Robust statistics and tail estimation|Robust statistics and tail estimation]] · Next: [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]

| | |
|---|---|
| Path | Quant 2 · Statistics and inference · quant track, in order |
| Kind | General trading knowledge |
| Time | about 46 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q2.10 · about the Backtest window and Robustness window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]] and [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]

> [!abstract]- Words used here
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Decide before you look
2. How many trades do you need?
3. The minimum detectable effect
4. Peeking
5. A protocol for honest research
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Decide before you look

Every lesson in this part points to the same conclusion: statistics can only protect you from fooling yourself if the decisions are made **before** the data are seen. A test designed after looking at the results is not a test.

A test plan fixes, in writing:

1. The hypothesis, including the direction (one-sided or two-sided).
2. The statistic (average trade, Sharpe ratio, alpha) and how costs are handled.
3. The sample: which market, which period, how many trades.
4. The significance level and, if many ideas are tested, the correction (lesson [[AC Q2.7 Multiple testing and data snooping|Multiple testing and data snooping]]).
5. What you will do with each result.

## Step 2: How many trades do you need?

From the power formula of lesson [[AC Q2.3 Hypothesis tests, p-values and power|Hypothesis tests, p-values and power]], the number of independent trades needed to detect a true average edge $\mu$ with trade standard deviation $\sigma$, at significance $\alpha$ (two-sided) with power $1 - \beta$, is

$$ n = \left(\frac{(z_{1-\alpha/2} + z_{1-\beta})\,\sigma}{\mu}\right)^2 $$

For 5 % significance and 80 % power, $z_{0.975} + z_{0.8} \approx 1.96 + 0.84 = 2.80$, so $n \approx 7.8\,(\sigma/\mu)^2$.

Example. An edge of 0.1 R per trade with a spread of 1.5 R needs about $7.8 \times 15^2 \approx 1{,}760$ trades. A strategy that trades twice a week needs about 17 years. Know this **before** you start, so you do not abandon real but small edges on too little data, or trust a lucky 60 trades.

> [!question] Practice: How many trades does a test need?
> In the app this gives a new task with new numbers each time.

## Step 3: The minimum detectable effect

Turn the formula around: with the data you have, what is the smallest edge you could reliably detect?

$$ \mu_{\min} = \frac{(z_{1-\alpha/2} + z_{1-\beta})\,\sigma}{\sqrt{n}} $$

If the minimum detectable effect is larger than any edge you could plausibly expect, the test is not worth running. "No significant result" then tells you nothing.

> [!example] Exercise: Planning the sample
> Write `trades_needed(mu, sigma, alpha=0.05, power=0.8)`: the formula for $n$ above, rounded **up** to a whole number with `math.ceil`. Then write `min_effect(sigma, n, alpha=0.05, power=0.8)`. Use `NormalDist().inv_cdf` for the z-values.
>
> Start from:
> ```python
> import math
> from statistics import NormalDist
>
> def trades_needed(mu, sigma, alpha=0.05, power=0.8):
>     raise NotImplementedError("Replace this line with your code")
>
> def min_effect(sigma, n, alpha=0.05, power=0.8):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> from statistics import NormalDist
>
> def _z(alpha, power):
>     inv = NormalDist().inv_cdf
>     return inv(1 - alpha / 2) + inv(power)
>
> def trades_needed(mu, sigma, alpha=0.05, power=0.8):
>     return math.ceil((_z(alpha, power) * sigma / mu) ** 2)
>
> def min_effect(sigma, n, alpha=0.05, power=0.8):
>     return _z(alpha, power) * sigma / math.sqrt(n)
> ```

## Step 4: Peeking

Checking a running test every week and stopping as soon as $|t| > 1.96$ feels harmless. It is not. Every look is another chance for noise to cross the line, and the false-positive rate rises far above 5 %. With 10 looks it roughly quadruples to about 20 %.

The same happens with a live strategy that you "evaluate" after every losing or winning streak, and with a backtest that you extend "a little more" until it looks good. Fixes:

- Fix the sample size in advance and look once.
- Or use a **sequential** design with stricter thresholds at each look (such as O'Brien–Fleming boundaries), planned beforehand.

> [!example] Exercise: The cost of peeking
> Write `peeking_rate(rng, n, looks, trials)`: simulate `trials` tests of `n` observations each, all with **no** edge (standard normal). Look after every `n // looks` observations; a trial is a false positive if $|t| > 1.96$ at **any** look. Return the share of false positives. Generate all data at once with `rng.standard_normal((trials, n))` and use `np.cumsum` to get running sums.
>
> Start from:
> ```python
> import numpy as np
>
> def peeking_rate(rng, n, looks, trials):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def peeking_rate(rng, n, looks, trials):
>     x = rng.standard_normal((trials, n))
>     s = np.cumsum(x, axis=1)
>     s2 = np.cumsum(x * x, axis=1)
>     hit = np.zeros(trials, dtype=bool)
>     step = n // looks
>     for m in range(step, n + 1, step):
>         mean = s[:, m - 1] / m
>         var = (s2[:, m - 1] - m * mean ** 2) / (m - 1)
>         hit |= np.abs(mean / np.sqrt(var / m)) > 1.96
>     return float(hit.mean())
> ```

## Step 5: A protocol for honest research

Putting Quant 2 together, a minimal research protocol:

1. **Write down** the hypothesis, the statistic, the costs and the test plan before running anything.
2. **Count** every variant you try. That count is $N$ for the multiple-testing correction.
3. **Split** the history: develop on the first part, keep a final holdout you test once.
4. **Use honest errors**: robust or Newey–West standard errors, block bootstrap for drawdowns.
5. **Shrink** the result towards a sceptical prior before sizing a position.
6. **Check fragility**: remove the best trades, split by time and market, vary costs.

None of these guarantees an edge. Together they make it much harder to believe in one that is not there.

## Step 6: Putting it together

**Worked example.** You plan a test before looking at the data. You expect about 500 trades with a standard deviation of 1.5 R and want 5 % significance with 80 % power. The smallest edge you can reliably detect is

$$ \text{MDE} = (1.96 + 0.84)\frac{1.5}{\sqrt{500}} = 0.19 \text{ R} $$

If you believe the edge is about 0.1 R, this test cannot find it; you would need $(2.8 \times 1.5/0.1)^2 \approx 1{,}764$ trades. Write the plan down: hypothesis, data, holdout period, test and threshold. Then run it once.

> [!example] Exercise: A clean holdout
> Write `holdout_split(n, test_frac, gap)`: for `n` time-ordered observations, return `(train, test)` index arrays. The test set is the last `round(test_frac * n)` observations, and the `gap` observations just before it (an embargo, so that overlapping labels cannot leak) belong to neither set.
>
> Start from:
> ```python
> import numpy as np
>
> def holdout_split(n, test_frac, gap):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def holdout_split(n, test_frac, gap):
>     n_test = round(test_frac * n)
>     test = np.arange(n - n_test, n)
>     train = np.arange(0, max(n - n_test - gap, 0))
>     return train, test
> ```

## Step 7: Work it by hand

1. 500 trades, standard deviation 1.5 R, 5 % significance, 80 % power: what is the minimum detectable edge?
2. How many trades are needed to detect 0.1 R with the same spread?
3. You check the p-value after every 50 of 500 trades and stop at the first $p < 0.05$. What happens to the false-positive rate?
4. Why hold out the **last** year rather than a random 20 % of days?

> [!info] Solutions
> 1. $2.8 \times 1.5/\sqrt{500} = 0.19$ R.
> 2. $(2.8 \times 15)^2 = 1{,}764$.
> 3. It rises well above 5 %; with ten looks, to about 19 %.
> 4. A random split puts future days into training and neighbouring days on both sides; the last year imitates real use: fit on the past, trade the future.

## Check yourself

**1. An edge of 0.05 R per trade with a spread of 1 R. About how many trades do you need for 80 % power at 5 %?**

- A. 300
- B. About 3,100
- C. 20

> [!success]- Answer
> **B. About 3,100** 7.8 × (1 / 0.05)² ≈ 3,140.

**2. Doubling the edge you want to detect changes the required sample how?**

- A. It halves it
- B. It cuts it to a quarter
- C. No change

> [!success]- Answer
> **B. It cuts it to a quarter** n grows with (σ/μ)².

**3. You have 200 trades with a spread of 2 R. What is roughly the minimum detectable edge at 5 % and 80 % power?**

- A. About 0.4 R
- B. About 0.04 R
- C. About 2 R

> [!success]- Answer
> **A. About 0.4 R** 2.80 × 2 / √200 ≈ 0.40.

**4. Why does checking a running test every week and stopping at the first significant result inflate false positives?**

- A. Because the data change
- B. Because every look is another chance for noise to cross the threshold
- C. Because weekly data are less accurate

> [!success]- Answer
> **B. Because every look is another chance for noise to cross the threshold** Multiple looks are multiple tests.

**5. What is the purpose of a final holdout period tested once?**

- A. To make the backtest longer
- B. To get one test with no selection on it, so its result is not inflated by searching
- C. To estimate costs

> [!success]- Answer
> **B. To get one test with no selection on it, so its result is not inflated by searching** A single, untouched test has N = 1.

---

Up: [[Academy Index]] · Previous: [[AC Q2.9 Robust statistics and tail estimation|Robust statistics and tail estimation]] · Next: [[AC Q3.1 Stationarity and random walks|Stationarity and random walks]]
