---
tags: [academy, lesson]
lesson: trade-management
path: required
minutes: 11
source: frontend/src/academy/lessons/p7-03-trade-management.lesson
---

# 7.3 Managing open trades

> **In plain words:** Break-even stops, partial exits, trailing and adding: what each does to your average, worked out in numbers.

Up: [[Academy Index]] · Previous: [[AC 7.2 One trade from idea to review|One trade from idea to review]] · Next: [[AC 7.4 Journal and review - learning from your own record|Journal and review: learning from your own record]]

| | |
|---|---|
| Path | Phase 7 · Working as a trader · required, in order |
| Kind | General trading knowledge |
| Time | about 11 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 7.3 · about the Backtest window tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 7.2 One trade from idea to review|One trade from idea to review]] and [[AC 4.6 Expectancy - what one trade is worth on average|Expectancy: what one trade is worth on average]]

> [!abstract]- Words used here
> - **Expectancy**: The average result of one trade after costs.
> - **Drawdown**: How far the account has fallen from its highest point.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. The rule before all rules
2. Moving the stop to break-even
3. Taking part of the profit
4. Trailing stops
5. Adding to a position
6. The time stop
7. When you may leave early
8. Measure your own hand
9. Check yourself (4 questions)

## Step 1: The rule before all rules

Anything you do to an open trade must be in the plan, and must have been **tested** like an entry.

Why? Because management changes the average just as much as entries do, and feelings are strongest here.

The base for all examples: stop −1 R, target +2 R, win rate 40 %, costs left out to keep it simple.

Base expectancy: 0.4 × 2 − 0.6 × 1 = **+0.20 R**.

## Step 2: Moving the stop to break-even

"At +1 R, move the stop to the entry. Now I cannot lose."

But some winners first return to the entry. Suppose of 100 trades:

| | Without | With break-even stop |
|---|---|---|
| +2 R | 40 | 30 |
| 0 R | 0 | 25 |
| −1 R | 60 | 45 |
| Sum | 80 − 60 = **+20 R** | 60 − 45 = **+15 R** |

Ten winners became zeros and fifteen losers became zeros. Saved 15 R, lost 20 R.

With other numbers it can help. The point: it is **not free**, and the feeling of safety is not a reason.

## Step 3: Taking part of the profit

"Sell half at +1 R and the rest at +2 R."

Suppose 55 of 100 trades reach +1 R, and 40 of those go on to +2 R. The other 15 fall back to the stop.

- 40 trades: half at 1 R, half at 2 R = +1.5 R each = 60
- 15 trades: half at 1 R, half at −1 R = 0
- 45 trades: −1 R each = −45

Sum **+15 R**, compared with +20 R before. But the ups and downs are smaller.

Partial exits usually trade **some average for a smoother ride**. Decide whether you want that, and test what it costs.

> [!question] Practice: What does a partial exit earn?
> In the app this gives a new task with new numbers each time.

## Step 4: Trailing stops

A trailing stop follows at a distance. It turns "target +2 R" into "unknown, sometimes +6 R, often +0.5 R".

- It suits ideas that live from a few large moves ([[AC 5.12 Setup 2 - the breakout|Setup 2: the breakout]]).
- It hurts ideas that aim for a small, quick move ([[AC 5.13 Setup 3 - the failed break|Setup 3: the failed break]]).

Test: compare fixed target and trailing on the **same** entries.

## Step 5: Adding to a position

| | Adding to a winner | Adding to a loser |
|---|---|---|
| Average price | Worse | Better |
| Risk | Grows unless the stop moves up | Grows every time |
| When wrong | A smaller win or a small loss | A very large loss |

Adding to losers wins often and then loses everything at once. A typical run: +1, +1, +1, +1, +1, **−20**. The win rate looks wonderful right up to the end.

If you add to a winner, move the stop so that the **total** risk stays within the plan.

## Step 6: The time stop

If the idea says "within 24 candles", a trade after 24 candles is a different idea. Leave.

Time stops free your attention and money. They are easy to test: **Exit after bars**.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> Change only one thing, run again, and compare expectancy, drawdown and number of trades.

## Step 7: When you may leave early

Only for things in the plan, for example:

- scheduled news that you had overlooked;
- the data or the exchange has a fault;
- the **reason** is gone by a written rule.

"It looks weak" is not on the list.

## Step 8: Measure your own hand

For each trade note two extra numbers:

- **MFE** (maximum favourable excursion): the best point the trade reached, in R.
- **MAE** (maximum adverse excursion): the worst point, in R.

After 50 trades:

| You see | It suggests testing |
|---|---|
| Winners rarely go below −0.4 R | A closer stop |
| Losers often reached +1 R first | A partial exit or closer target |
| Winners go far beyond the target | A wider target or a trailing stop |

"Suggests testing" on **new** trades. The same 50 trades that gave you the idea cannot prove it.

> [!info] Planned exit against real exit
> Keep two columns: the result you got, and the result if you had done nothing. The difference, summed over 50 trades, is what your hand-made changes are worth. For many traders it is negative. If yours is, the best improvement is to stop touching open trades.

## Check yourself

**1. A break-even stop saves 15 losers (1 R each) and kills 10 winners (2 R each). What is the net effect?**

- A. +15 R
- B. −5 R
- C. +5 R

> [!success]- Answer
> **B. −5 R** 15 saved minus 20 lost.

**2. What is the danger of adding to losing trades?**

- A. The average price gets worse
- B. Many small wins hide one very large loss
- C. Costs are higher

> [!success]- Answer
> **B. Many small wins hide one very large loss** The risk grows each time you are more wrong.

**3. Your losers often reach +1 R first. What may you do?**

- A. Change the exit tomorrow
- B. Form a new idea and test it on new trades
- C. Ignore it for ever

> [!success]- Answer
> **B. Form a new idea and test it on new trades** The data that suggests an idea cannot also prove it.

**4. What does MAE measure?**

- A. The best point of a trade
- B. The worst point of a trade while it was open
- C. The cost

> [!success]- Answer
> **B. The worst point of a trade while it was open** Maximum adverse excursion is the deepest point against you.

---

Up: [[Academy Index]] · Previous: [[AC 7.2 One trade from idea to review|One trade from idea to review]] · Next: [[AC 7.4 Journal and review - learning from your own record|Journal and review: learning from your own record]]
