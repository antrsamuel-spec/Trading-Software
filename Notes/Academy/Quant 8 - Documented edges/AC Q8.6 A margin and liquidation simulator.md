---
tags: [academy, lesson]
lesson: q-margin-sim
path: quant track
minutes: 55
source: frontend/src/academy/lessons/q8-06-margin-simulator.lesson
---

# Q8.6 A margin and liquidation simulator

> **In plain words:** Where the short leg of a hedged trade is liquidated, a simulator that follows the margin period by period and tops it up, the chance of liquidation for a given leverage, and what remains of the hedge afterwards.

Up: [[Academy Index]] · Previous: [[AC Q8.5 Two legs, one position - spot plus perpetual|Two legs, one position: spot plus perpetual]] · Next: [[AC Q8.7 Locked rules and a counter that cannot forget|Locked rules and a counter that cannot forget]]

| | |
|---|---|
| Path | Quant 8 · Documented edges · quant track, in order |
| Kind | General trading knowledge |
| Time | about 55 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q8.6 · about the Terminal and Backtest window tabs |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]], [[AC Q8.5 Two legs, one position - spot plus perpetual|Two legs, one position: spot plus perpetual]] and [[AC Q5.6 The mathematics of drawdowns|The mathematics of drawdowns]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Perpetual**: A futures contract that never ends.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. The hedge that dies at the top
2. The liquidation price
3. Simulate it, period by period
4. How likely is it?
5. What is left afterwards
6. The simulator in the app
7. Putting it together
8. Work it by hand
9. Check yourself (5 questions)

## Step 1: The hedge that dies at the top

Long spot, short perpetual: the price does not matter. That is true for your **wealth**. It is not true for your **margin account**.

When the price rises, the coins gain and the short loses the same amount. But the gain sits in coins, and the loss is taken from the cash behind the short, every second. If that cash runs out, the exchange closes the short at the worst moment. What you own then is an unhedged pile of coins, bought near the top.

The research on crypto carry describes exactly this. In the study by Schmeling, Schrimpf and Todorov (2023), the futures leg of the trade, held with **tenfold** leverage, would have been liquidated in more than half of all months.

## Step 2: The liquidation price

You short $q$ coins at $P_0$ with margin $M$. At price $P$ the account holds $M + q(P_0 - P)$. The exchange wants at least the maintenance margin $m\,q\,P$. Setting both equal gives

$$ P_\text{liq} = \frac{P_0 + M/q}{1 + m} $$

With leverage $L$, the margin is $M = qP_0/L$, so $P_\text{liq} = P_0\,\frac{1 + 1/L}{1 + m}$. At threefold leverage and $m = 1\%$, that is $1.32\,P_0$: a rise of 32 %.

For a long position the signs turn: $P_\text{liq} = \frac{P_0 - M/q}{1 - m}$.

Real exchanges use steps (larger positions need a higher $m$), add a fee for the liquidation, and compare with the **mark price**. Look up the table for your coin. The formula is the first estimate.

> [!example] Exercise: Both sides
> Write `liq_price(side, entry, q, margin, mm)` for `side` equal to `"short"` or `"long"`, with the formulas above. If a long position has so much margin that it can never be liquidated (the formula gives zero or less), return `0.0`.
>
> Start from:
> ```python
> def liq_price(side, entry, q, margin, mm):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def liq_price(side, entry, q, margin, mm):
>     if side == "short":
>         return (entry + margin / q) / (1 + mm)
>     return max((entry - margin / q) / (1 - mm), 0.0)
> ```

> [!question] Practice: Liquidation price of a short
> In the app this gives a new task with new numbers each time.

## Step 3: Simulate it, period by period

A formula tells you one price. A simulator tells you what happens on the way, including the help you send: when the margin gets thin, you move cash from a reserve.

The **margin ratio** is the account divided by the position's value now:

$$ \text{ratio}_t = \frac{\text{cash}_t - q\,(P_t - P_0)}{q\,P_t} $$

Two details decide whether a simulator is honest:

- **Test the high, not the close.** The exchange does not wait for your candle to end.
- **Help arrives after the fact.** You can only react at the close of a period, and only if the position still exists.

> [!example] Exercise: Follow the margin
> Write `simulate_short(high, close, entry, q, margin, mm, reserve, refill, target)`. For each period `t`:
>
> 1. If `high[t]` is at or above the current liquidation price (from the cash in the account **now**), the position is liquidated: stop.
> 2. Otherwise compute the ratio at `close[t]`. If it is below `refill`, move from the reserve the amount that brings the ratio up to `target`, or the whole reserve if it is smaller.
>
> Return a dictionary: `liquidated` (the period number or `None`), `moved` (the total moved from the reserve) and `cash` (the account's cash: margin plus everything moved).
>
> Start from:
> ```python
> def simulate_short(high, close, entry, q, margin, mm, reserve, refill, target):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def simulate_short(high, close, entry, q, margin, mm, reserve, refill, target):
>     cash, moved = margin, 0.0
>     for t, (h, c) in enumerate(zip(high, close)):
>         if h >= (entry + cash / q) / (1 + mm):
>             return {"liquidated": t, "moved": moved, "cash": cash}
>         equity, value = cash - q * (c - entry), q * c
>         if equity / value < refill:
>             add = min(target * value - equity, reserve)
>             cash, reserve, moved = cash + add, reserve - add, moved + add
>     return {"liquidated": None, "moved": moved, "cash": cash}
> ```

## Step 4: How likely is it?

For a rough idea, let the price wander without drift, with daily volatility $\sigma$. The chance that its highest point within $T$ days exceeds a barrier $b = \ln(P_\text{liq}/P_0)$ is about **twice** the chance of ending above it (the reflection principle):

$$ P(\text{liquidated}) \approx 2\left[1 - \Phi\left(\frac{b}{\sigma\sqrt{T}}\right)\right] $$

> [!example] Exercise: The chance within a month
> Write `chance_formula(leverage, mm, sigma, days)` with the formula above, and `chance_simulated(rng, leverage, mm, sigma, days, steps, n)`: draw `n` paths of `days × steps` normal steps for the logarithm of the price (each with standard deviation `sigma / sqrt(steps)`, mean zero), and return the share of paths whose maximum reaches the barrier.
>
> Start from:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def chance_formula(leverage, mm, sigma, days):
>     raise NotImplementedError("Replace this line with your code")
>
> def chance_simulated(rng, leverage, mm, sigma, days, steps, n):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
> from statistics import NormalDist
>
> def barrier(leverage, mm):
>     return float(np.log((1 + 1 / leverage) / (1 + mm)))
>
> def chance_formula(leverage, mm, sigma, days):
>     return 2 * (1 - NormalDist().cdf(barrier(leverage, mm) / (sigma * days ** 0.5)))
>
> def chance_simulated(rng, leverage, mm, sigma, days, steps, n):
>     x = rng.normal(0, sigma / steps ** 0.5, (n, days * steps)).cumsum(axis=1)
>     return float((x.max(axis=1) >= barrier(leverage, mm)).mean())
> ```

Reality is worse than this formula, because prices trend and jump, and because volatility rises in clusters. Here is what bitcoin did. The table shows how often a short opened on any day since 2020 would have been liquidated within the next 30 days, by daily closes, without any help ($m = 1\%$):

| Leverage | Liquidated at | All days 2020 to 2026 | 2021 | 2022 | 2024 | 2026 |
|---|---|---|---|---|---|---|
| 2 times | +48.5 % | 3 % | 10 % | 0 % | 2 % | 0 % |
| 3 times | +32.0 % | 11 % | 17 % | 3 % | 16 % | 0 % |
| 5 times | +18.8 % | 24 % | 36 % | 14 % | 26 % | 9 % |
| 10 times | +8.9 % | 50 % | 61 % | 40 % | 58 % | 35 % |

Tenfold leverage: a coin toss, every month. Daily closes miss the peaks within a day, so the true numbers are higher. Small coins are far worse.

## Step 5: What is left afterwards

Suppose the short is liquidated at +32 %, and then the price falls back to where it began.

| | Hedged all the way | Liquidated at the top |
|---|---|---|
| Coins | 0 | 0 |
| Short | 0 | −32 (and the liquidation fee) |
| Funding | a little | a little |
| **Result per 100 of coins** | **small gain** | **about −32** |

The market ended where it started, and you lost a third. No forecast was wrong. The plumbing was.

What to do about it:

1. **Little leverage on the short.** Twofold or threefold. Compare the extra return with the table above.
2. **A reserve in the right currency, in the right place.** Cash at your bank does not help at three o'clock on a Sunday morning.
3. **A written threshold.** Below a ratio of, say, 15 %, you act.
4. **Or shrink both legs.** Sell some coins and buy back the same amount of the perpetual. The hedge stays equal, and the margin gets freed.
5. **One account for both legs**, if the exchange counts the coins as collateral. It removes most of this risk, and it puts everything on one exchange ([[AC 7.8 When the exchange is the risk|When the exchange is the risk]]).

There is one more way to lose the hedge. If the traders on the other side are liquidated faster than the exchange's insurance fund can cover, the exchange may close **profitable** positions to balance its books. This is called auto-deleveraging. It hits shorts in a crash, exactly when the hedge is needed.

## Step 6: The simulator in the app

The Backtest window, part **Spot + perpetual**, does all of this with real hourly prices.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> Change the **leverage** and run again: 2, then 5. Then set **Refill at** to 0 and see what a strong rise does to the short.

Look at three numbers of the result:

- **Closest to liquidation:** how much further the price could have risen at the worst moment. A test that survived by 2 % did not survive by skill.
- **Liquidations** and what they cost. The app takes the whole margin as lost and sells the coins one hour later.
- **Refills:** every refill makes the position smaller after a rise, so it earns less funding afterwards.

The maintenance margin is a setting because it depends on the coin and on the size of the position. The app takes one value for the whole test.

## Step 7: Putting it together

**Worked example.** 40,000 of capital for a carry trade with bitcoin at 80,000. You consider twofold and fivefold leverage on the short, $m = 1\%$.

| | Twofold | Fivefold |
|---|---|---|
| Size per leg | $40{,}000/1.5 = 26{,}667$ | $40{,}000/1.2 = 33{,}333$ |
| Margin | 13,333 | 6,667 |
| Liquidation at | $1.5/1.01 = +48.5\%$ | $1.2/1.01 = +18.8\%$ |
| Funding of 6 % a year | 1,600 | 2,000 |

Fivefold leverage earns 400 more a year. In exchange, a rise of 19 % ends the hedge instead of one of 49 %. One liquidation followed by a fall back to the start costs about 6,300 plus fees: the extra income of almost sixteen years.

## Step 8: Work it by hand

1. Short 2 ETH at 3,000 with 1,500 of margin, $m = 2\%$. Where is the liquidation price?
2. The price is now 3,400. What is the margin ratio?
3. How much cash do you add to bring the ratio to 25 %?
4. Why is a test on daily closes too friendly?

> [!info] Solutions
> 1. $(3{,}000 + 750)/1.02 = 3{,}676$.
> 2. Account: $1{,}500 - 2 \times 400 = 700$. Value: 6,800. Ratio 10.3 %.
> 3. $0.25 \times 6{,}800 - 700 = 1{,}000$.
> 4. The position is closed when the price touches the level **during** the day. Days whose high reached it and whose close did not are missing.

## Check yourself

**1. Your coins gained 5,000 and the short lost 5,000. Why can you still be in trouble?**

- A. The loss is taken from the margin now, while the gain sits in coins
- B. The gain does not count
- C. Funding is always negative then

> [!success]- Answer
> **A. The loss is taken from the margin now, while the gain sits in coins** Your wealth is unchanged, your margin account is not.

**2. You short at 100 with twofold leverage, maintenance margin 0. Where are you liquidated?**

- A. 200
- B. 150
- C. 102

> [!success]- Answer
> **B. 150** 100 × (1 + 1/2).

**3. Why must the simulator compare the period's high with the liquidation price?**

- A. Highs are easier to download
- B. The exchange closes the position as soon as the price gets there
- C. The close is always higher

> [!success]- Answer
> **B. The exchange closes the position as soon as the price gets there** A close below the level does not undo what happened before.

**4. A driftless price has a 4 % chance of ending the month above a level. About how likely is it to touch the level during the month?**

- A. 4 %
- B. 8 %
- C. 16 %

> [!success]- Answer
> **B. 8 %** Twice as likely, by the reflection principle.

**5. What is auto-deleveraging?**

- A. A setting that lowers your leverage for free
- B. The exchange closes profitable positions when its insurance fund cannot cover the losses of the other side
- C. A type of stop order

> [!success]- Answer
> **B. The exchange closes profitable positions when its insurance fund cannot cover the losses of the other side** It can end a hedge in a crash, when you need it most.

---

Up: [[Academy Index]] · Previous: [[AC Q8.5 Two legs, one position - spot plus perpetual|Two legs, one position: spot plus perpetual]] · Next: [[AC Q8.7 Locked rules and a counter that cannot forget|Locked rules and a counter that cannot forget]]
