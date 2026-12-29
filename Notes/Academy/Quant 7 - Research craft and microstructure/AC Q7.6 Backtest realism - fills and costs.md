---
tags: [academy, lesson]
lesson: q-realism
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q7-06-realism.lesson
---

# Q7.6 Backtest realism: fills and costs

> **In plain words:** Why simulated fills are optimistic, the fill rules of this app's backtester and their reasons, ties on a tick grid, two levels inside one bar, and how costs decide how much edge a trade needs.

Up: [[Academy Index]] · Previous: [[AC Q7.5 Market making and adverse selection|Market making and adverse selection]] · Next: [[AC Q7.7 Research design and the research log|Research design and the research log]]

| | |
|---|---|
| Path | Quant 7 · Research craft and microstructure · quant track, in order |
| Kind | A tool of this app |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q7.6 · about the Backtest window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q7.5 Market making and adverse selection|Market making and adverse selection]], [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]] and [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]

> [!abstract]- Words used here
> - **bp (basis point)**: 0.01 %.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Tick**: The smallest step a price can move.

## What you will learn

1. Simulated fills are optimistic
2. The app's fill rules
3. Touched is not filled
4. Two levels inside one bar
5. Costs decide the required edge
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Simulated fills are optimistic

A backtest replays history as if your orders had been there. Three things it cannot know:

- **Queue position**: a limit order at a price only fills when the orders ahead of it in the queue have filled. Price touching your level does not mean you were filled.
- **Adverse selection**: the fills you do get are biased towards the bad ones (lesson [[AC Q7.5 Market making and adverse selection|Market making and adverse selection]]).
- **Your own impact**: in reality your orders move the price a little; in the replay they do not.

A credible backtester resolves every uncertainty in the **pessimistic** direction. This app's rules (lesson [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]) do that, and this lesson shows why each matters.

## Step 2: The app's fill rules

From the backtest engine:

- **Market orders** fill at the next bar's open, with slippage against you (a setting in ticks).
- **Limit buy at L** fills only if the bar's low is **strictly below** L: the price traded through, not just touched. It fills at L, or at the open if it gapped below.
- **Stops** trigger when the price reaches them, and fill with slippage.
- If a bar's range contains both a position's **stop and its target**, the stop is assumed to have been hit first.

None of these is exactly right for any single trade. Each errs against you, so that a strategy that survives them is more likely to survive reality.

## Step 3: Touched is not filled

On a tick grid, prices often touch a level exactly and turn. A limit order resting there may or may not have been filled, depending on its place in the queue. The exercise shows how large the difference between "touched" and "traded through" can be.

> [!example] Exercise: Touched against traded through
> Write `fill_rates(lows, limit)`: for an array of bar lows and one limit-buy price, return `(touch_rate, through_rate)`: the share of bars with `low <= limit` and with `low < limit`. The check uses prices on a tick grid.
>
> Start from:
> ```python
> import numpy as np
>
> def fill_rates(lows, limit):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def fill_rates(lows, limit):
>     lows = np.asarray(lows, dtype=float)
>     return float(np.mean(lows <= limit)), float(np.mean(lows < limit))
> ```

## Step 4: Two levels inside one bar

A long position has a stop below and a target above. A bar's high is above the target and its low below the stop. Which came first? OHLC data cannot say. Assuming the target would turn a loss into a win; the app assumes the stop.

How often does this happen? It depends on how wide the stop and target are compared with a bar's range: if they are tight, it is frequent, and a backtest that assumes the friendly order can look excellent and be fiction. Testing on a smaller timeframe, where fewer bars contain both, is the practical check.

> [!example] Exercise: The pessimistic exit
> Write `exit_outcome(high, low, stop, target)`: for a long position, return `"stop"` if the low reaches the stop (low ≤ stop), `"target"` if only the high trades through the target (high > target), and `None` otherwise. When both happen in the same bar, return `"stop"`, as the app does.
>
> Start from:
> ```python
> def exit_outcome(high, low, stop, target):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def exit_outcome(high, low, stop, target):
>     if low <= stop:
>         return "stop"
>     if high > target:
>         return "target"
>     return None
> ```

## Step 5: Costs decide the required edge

Every round trip pays two fees, the spread (or slippage on market orders), and impact for larger size. The **net** edge is what is left:

$$ \text{net} = \text{gross} - 2\,\text{fee} - \text{spread} - 2\,\text{slippage} $$

And the number of trades needed to show that net edge with confidence is roughly $(2.8\,s/\text{net})^2$ for trade-return standard deviation $s$ (lesson [[AC Q2.10 Designing an honest test|Designing an honest test]]). Costs therefore hurt twice: they reduce the edge and make it slower to prove.

> [!example] Exercise: Net edge and the trades needed to show it
> Write `net_edge_bps(gross, fee, spread, slip)`: gross minus two fees, one spread and two slippages, all in basis points. Write `trades_needed(net, sd)`: $\lceil(2.8\,\text{sd}/\text{net})^2\rceil$, or `inf` if `net <= 0`.
>
> Start from:
> ```python
> import math
>
> def net_edge_bps(gross, fee, spread, slip):
>     raise NotImplementedError("Replace this line with your code")
>
> def trades_needed(net, sd):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import math
>
> def net_edge_bps(gross, fee, spread, slip):
>     return gross - 2 * fee - spread - 2 * slip
>
> def trades_needed(net, sd):
>     return math.inf if net <= 0 else math.ceil((2.8 * sd / net) ** 2)
> ```

## Step 6: Putting it together

**Worked example.** A scalping idea makes 20 bp per trade before costs, with a standard deviation of 100 bp per trade. Fees are 5 bp per side, the spread 2 bp, slippage 1 bp per side.

- Net edge: $20 - 10 - 2 - 2 = 6$ bp: 70 % of the gross went to costs.
- Trades needed to show 6 bp: about $(2.8 \times 100/6)^2 \approx 2{,}180$. For 20 bp it would have been about 200.
- If its limit entries were assumed to fill on a touch, the real fill rate may be lower and the fills worse: the 6 bp could be zero.

## Step 7: Work it by hand

1. A limit buy at 100; the bar's low is exactly 100. Does the app fill it?
2. A long position with stop 98 and target 104; the bar's range is 97-105. What does the app assume?
3. Gross edge 15 bp, fees 4 bp per side, spread 3 bp, slippage 1 bp per side. What is the net edge?
4. Net edge 5 bp, trade standard deviation 80 bp. Roughly how many trades to show it?

> [!info] Solutions
> 1. No: the low must be strictly below the limit.
> 2. The stop was hit first.
> 3. $15 - 8 - 3 - 2 = 2$ bp.
> 4. $(2.8 \times 80/5)^2 = 44.8^2 \approx 2{,}007$.

## Check yourself

**1. Why are simulated limit fills optimistic?**

- A. They ignore queue position and the adverse selection of real fills
- B. They include too many fees
- C. They are always worse than reality

> [!success]- Answer
> **A. They ignore queue position and the adverse selection of real fills** Touched is not filled.

**2. When does this app fill a limit buy at L?**

- A. When the low touches L
- B. When the low is strictly below L
- C. At the next open, always

> [!success]- Answer
> **B. When the low is strictly below L** Traded through, not touched.

**3. A bar contains both the stop and the target. What does the app assume?**

- A. The target first
- B. The stop first
- C. Neither

> [!success]- Answer
> **B. The stop first** The pessimistic order.

**4. Costs hurt a strategy in two ways. Which?**

- A. They raise volatility and lower volume
- B. They reduce the edge and make it slower to prove
- C. They change the timeframe

> [!success]- Answer
> **B. They reduce the edge and make it slower to prove** The required number of trades grows with (sd / net)².

**5. Gross 20 bp, net 6 bp, trade sd 100 bp: about how many trades are needed to show the net edge?**

- A. 200
- B. About 2,200
- C. 20

> [!success]- Answer
> **B. About 2,200** (2.8 × 100 / 6)².

---

Up: [[Academy Index]] · Previous: [[AC Q7.5 Market making and adverse selection|Market making and adverse selection]] · Next: [[AC Q7.7 Research design and the research log|Research design and the research log]]
