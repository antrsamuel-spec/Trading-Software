---
tags: [academy, lesson]
lesson: q-deployment
path: quant track
minutes: 50
source: frontend/src/academy/lessons/q7-10-deployment.lesson
---

# Q7.10 From idea to live: monitoring and stopping

> **In plain words:** The full research path through this app's tools, what to expect when a strategy goes live, testing whether live results are consistent with the backtest, measuring real slippage, and setting a stopping rule in advance.

Up: [[Academy Index]] · Previous: [[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]] · Next: [[AC Q8.1 Trend - the oldest documented edge|Trend: the oldest documented edge]]

| | |
|---|---|
| Path | Quant 7 · Research craft and microstructure · quant track, in order |
| Kind | A tool of this app |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q7.10 · about the Research window, Builder window, Backtest window, Robustness window and Portfolio window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q7.7 Research design and the research log|Research design and the research log]], [[AC Q7.6 Backtest realism - fills and costs|Backtest realism: fills and costs]], [[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]] and [[AC 7.10 From practice to real money|From practice to real money]]

> [!abstract]- Words used here
> - **bp (basis point)**: 0.01 %.
> - **Leverage**: Position size divided by the deposit for it.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **IC**: How well a number's order matches the order of the later price changes, from −1 to +1.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Sharpe**: Average daily return divided by how much it jumps around, scaled to a year.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Tick**: The smallest step a price can move.
> - **t-statistic**: How large a result is compared with what luck produces.

## What you will learn

1. The whole path
2. What to expect live
3. Is live consistent with the backtest?
4. Measuring real slippage
5. A stopping rule, set in advance
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: The whole path

The quant track has built every piece. In this app the path from idea to a small live test looks like this:

1. **Mechanism and hypothesis**, written down (lesson [[AC Q7.7 Research design and the research log|Research design and the research log]]).
2. **Signal lab**: does the feature predict forward returns, with an IC and a t-statistic that clears the bar for your number of trials ([[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]).
3. **Builder and backtest**: a rule with realistic costs and the app's pessimistic fills ([[AC Q7.6 Backtest realism - fills and costs|Backtest realism: fills and costs]]).
4. **Robustness**: bootstrap, reshuffles, cost stress, the deflated Sharpe ratio with your trial count ([[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]).
5. **Portfolio**: how it combines with what you already run ([[AC Q5.10 Building a portfolio in practice|Building a portfolio in practice]]).
6. **Size and capacity**: a position size that survives the drawdowns you expect, and well below capacity ([[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]], [[AC Q5.7 Leverage, growth and the Kelly portfolio|Leverage, growth and the Kelly portfolio]]).
7. **Practice, then a small live test** with a written stopping rule (lessons [[AC 7.7 Your practice plan - from watching to proof|Your practice plan: from watching to proof]] and [[AC 7.10 From practice to real money|From practice to real money]]).

Each step can stop the idea. Most ideas should stop; that is the process working.

## Step 2: What to expect live

Live results are almost always worse than the backtest, for reasons this track has listed: selection (the best of many trials), costs and fills, impact, decay, and regime change. A sensible prior is that the live Sharpe ratio will be well below the backtest's, perhaps half. The question for monitoring is not "is it as good as the backtest?" but "is it **consistent** with a real edge, or with none?".

## Step 3: Is live consistent with the backtest?

After $n$ live trades with mean $\bar{x}$, compare with the backtest's mean $\mu_b$ and standard deviation $s_b$ per trade:

$$ t = \frac{\bar{x} - \mu_b}{s_b/\sqrt{n}} $$

A large negative $t$ says live results are worse than the backtest could plausibly produce by chance. With few trades, almost nothing is significant: 30 trades cannot tell a 0.1 R edge from zero. That is why the stopping rule should depend on **risk** (drawdown), which can be judged sooner, not only on mean returns.

> [!example] Exercise: Live against backtest
> Write `live_t(live, mu_b, sd_b)`: the t-statistic above. Write `trades_to_tell(edge, sd)`: the number of trades for 80 % power to tell an edge from zero at 5 %, $\lceil(2.8\,\text{sd}/\text{edge})^2\rceil$.
>
> Start from:
> ```python
> import math
> import numpy as np
>
> def live_t(live, mu_b, sd_b):
>     raise NotImplementedError("Replace this line with your code")
>
> def trades_to_tell(edge, sd):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
> import numpy as np
>
> def live_t(live, mu_b, sd_b):
>     live = np.asarray(live, dtype=float)
>     return float((live.mean() - mu_b) / (sd_b / math.sqrt(len(live))))
>
> def trades_to_tell(edge, sd):
>     return math.ceil((2.8 * sd / edge) ** 2)
> ```

## Step 4: Measuring real slippage

Compare every live fill with the price the backtest would have used for the same signal (the next open for market orders, the limit price for limits). The difference, in basis points and signed against you, is your real slippage. Average it, and test whether it differs from the backtest's assumption: if real slippage is 3 bp and the backtest assumed 1 bp, rerun the backtest with 3 bp before trusting anything else. The app's slippage setting (in ticks) is the place to put the measured figure.

> [!example] Exercise: Live slippage against the model
> Write `slippage_bps(fill, model, side)`: per trade, $q(\text{fill} - \text{model})/\text{model} \times 10{,}000$, positive when the fill was worse (buy higher, sell lower). Write `slippage_summary(fill, model, side)`: return `(mean, t)`, where `t` is the mean divided by its standard error (`ddof=1`).
>
> Start from:
> ```python
> import numpy as np
>
> def slippage_bps(fill, model, side):
>     raise NotImplementedError("Replace this line with your code")
>
> def slippage_summary(fill, model, side):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def slippage_bps(fill, model, side):
>     f, m, q = (np.asarray(a, dtype=float) for a in (fill, model, side))
>     return q * (f - m) / m * 1e4
>
> def slippage_summary(fill, model, side):
>     s = slippage_bps(fill, model, side)
>     return float(s.mean()), float(s.mean() / (s.std(ddof=1) / np.sqrt(len(s))))
> ```

## Step 5: A stopping rule, set in advance

Decide **before** going live what will make you stop, so that the decision is not made in the middle of a losing streak. A useful rule is based on drawdown: from the backtest's per-trade mean and standard deviation, simulate the distribution of the worst drawdown over the planned number of trades, and stop if the live drawdown exceeds a level that a working strategy would reach only, say, 5 % of the time (lesson [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]]). A drawdown beyond that level is evidence that something has changed.

> [!example] Exercise: A drawdown stopping level
> Write `dd_quantile(rng, mu, sd, n, reps, q)`: simulate `reps` paths of `n` normal trade results (mean `mu`, standard deviation `sd`), compute each path's maximum drawdown in the same units (the largest fall of the cumulative sum from its running peak, counting the start at 0), and return the `q` quantile of those drawdowns (`np.quantile`).
>
> Start from:
> ```python
> import numpy as np
>
> def dd_quantile(rng, mu, sd, n, reps, q):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def dd_quantile(rng, mu, sd, n, reps, q):
>     x = rng.normal(mu, sd, (reps, n))
>     c = np.concatenate([np.zeros((reps, 1)), np.cumsum(x, axis=1)], axis=1)
>     dd = (np.maximum.accumulate(c, axis=1) - c).max(axis=1)
>     return float(np.quantile(dd, q))
> ```

## Step 6: Putting it together

**Worked example.** A strategy's backtest shows 0.1 R per trade with a standard deviation of 1 R, and you plan 200 live trades.

- Telling 0.1 R from zero would take about 784 trades: the mean of 200 live trades will not settle anything.
- A simulated 95 % drawdown level for 200 trades is roughly 19 R (the median is about 10 R). Write down: "stop if the live drawdown exceeds 19 R". Deep, yes: that is what 1 R of noise per trade means.
- Measure slippage from the first trades; if it is above the backtest's assumption, recompute the expected edge before continuing.
- Check the stated mechanism: if it depended on, say, funding extremes and those have disappeared, the edge may have gone even without a drawdown.

None of this predicts profit; it limits how much a broken strategy can cost, and it keeps decisions out of the moment.

## Step 7: Work it by hand

1. Backtest 0.2 R per trade, standard deviation 1.5 R. Live: 50 trades averaging −0.1 R. What is the t-statistic against the backtest?
2. How many trades does it take to tell 0.2 R from zero with that standard deviation?
3. Buy fills at 60,018 when the backtest used 60,000. What is the slippage in bp?
4. Why set the stopping rule before going live?

> [!info] Solutions
> 1. $(-0.1 - 0.2)/(1.5/\sqrt{50}) = -0.3/0.212 = -1.41$: worse, but not clearly inconsistent.
> 2. $(2.8 \times 1.5/0.2)^2 = 441$.
> 3. $18/60{,}000 \times 10{,}000 = 3$ bp.
> 4. During a losing streak judgement is worst: a rule written in advance, from the backtest's own distribution, keeps the decision objective.

## Check yourself

**1. What is a sensible expectation for a strategy's live Sharpe ratio?**

- A. Equal to the backtest
- B. Clearly lower, perhaps half, because of selection, costs, impact and decay
- C. Higher than the backtest

> [!success]- Answer
> **B. Clearly lower, perhaps half, because of selection, costs, impact and decay** Monitoring checks consistency with a real edge.

**2. Why can 30 live trades not confirm a 0.1 R edge?**

- A. Telling 0.1 R from zero with 1 R noise needs hundreds of trades
- B. Because 30 is an unlucky number
- C. Because live data are wrong

> [!success]- Answer
> **A. Telling 0.1 R from zero with 1 R noise needs hundreds of trades** About 784 for 80 % power.

**3. How should measured live slippage be used?**

- A. Ignored
- B. Put into the backtest's cost settings, and the strategy re-evaluated
- C. Subtracted from the target

> [!success]- Answer
> **B. Put into the backtest's cost settings, and the strategy re-evaluated** Real costs before anything else.

**4. What makes a good stopping rule?**

- A. Stopping after any losing week
- B. A drawdown level, set in advance, that a working strategy would rarely reach
- C. Never stopping

> [!success]- Answer
> **B. A drawdown level, set in advance, that a working strategy would rarely reach** From the simulated drawdown distribution.

**5. Which step can stop an idea in this process?**

- A. Only the live test
- B. Every step, from the Signal lab to the live test
- C. None; every idea goes live

> [!success]- Answer
> **B. Every step, from the Signal lab to the live test** Most ideas should stop.

---

Up: [[Academy Index]] · Previous: [[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]] · Next: [[AC Q8.1 Trend - the oldest documented edge|Trend: the oldest documented edge]]
