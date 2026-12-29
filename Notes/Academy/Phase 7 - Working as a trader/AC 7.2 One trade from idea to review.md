---
tags: [academy, lesson]
lesson: trade-lifecycle
path: required
minutes: 12
source: frontend/src/academy/lessons/p7-02-trade-lifecycle.lesson
---

# 7.2 One trade from idea to review

> **In plain words:** Every step of a single trade with numbers, the checklist before the click, and what to do when things go wrong.

Up: [[Academy Index]] · Previous: [[AC 7.1 Your trading plan|Your trading plan]] · Next: [[AC 7.3 Managing open trades|Managing open trades]]

| | |
|---|---|
| Path | Phase 7 · Working as a trader · required, in order |
| Kind | General trading knowledge |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 7.2 · about the Chart window tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 7.1 Your trading plan|Your trading plan]] and [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]]

> [!abstract]- Words used here
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **R**: The amount you risk on a trade. Winning 2R is winning twice that.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Seven stages
2. Stages 1 and 2
3. Stage 3: the checklist
4. Stage 4: the order
5. Stage 5: confirm
6. Stage 6: manage
7. Stage 7: review
8. When things go wrong
9. Check yourself (4 questions)

## Step 1: Seven stages

1. Context
2. Setup appears
3. Checklist
4. Order
5. Confirm
6. Manage
7. Review

Beginners know stage 4. Professionals spend their time on the other six.

The numbers below are invented. Account $10,000, risk 0.5 % = **$50**.

## Step 2: Stages 1 and 2

> 13:50. Big chart: up. Volatility: normal. News: none until tomorrow. Levels: $61,800 above, $59,600 below.
>
> 15:00. The pullback trigger appears on the 1-hour chart. Grade **A**.

## Step 3: Stage 3: the checklist

Say each line aloud. One "no" means no trade.

- [1] Is it one of my setups, with all rules met?
- [2] Where am I wrong? **$59,700**
- [3] Size with costs: $50 ÷ ($600 + $60) = **0.075 BTC**
- [4] Is liquidation beyond the stop? Position $4,523, well under the account: **yes**
- [5] Other open risk in the same direction? **None**
- [6] Spread normal and the data live? **Yes**
- [7] Am I calm, and within today's limit? **Yes**
- [8] What do I do at the target, at the time limit, and on news? **Written down**

> [!question] Practice: Size with the costs included
> In the app this gives a new task with new numbers each time.

## Step 4: Stage 4: the order

Place the **stop together with the entry**. Many exchanges let you attach it to the order. A plan to "add it in a second" fails when the connection drops.

| Setting | Check twice |
|---|---|
| Side | Buy or sell |
| Quantity | 0.075 and not 0.75 |
| Reduce-only | On for stops and targets, so they can only close |
| Trigger price | Mark price or last price: know which |

Wrong quantity is among the most expensive typing errors there are.

## Step 5: Stage 5: confirm

Right after the fill:

- Filled price? **$60,310**, planned $60,300. Slippage $10 per coin, so $0.75.
- Is the stop **really there**, with the right quantity?
- Write the trade into the journal now.

## Step 6: Stage 6: manage

The plan has only three lines: stop $59,700, target $61,500, out after 24 candles.

Your job is to do **nothing** until one of them happens. [[AC 7.3 Managing open trades|Managing open trades]] shows when a change is allowed.

## Step 7: Stage 7: review

It hits the target. Result per coin: 61,500 − 60,310 − 60 = $1,130. Times 0.075 = **$84.75**, so **+1.7 R**.

Then the two questions that matter:

| | Followed the plan | Broke the plan |
|---|---|---|
| **Won** | Good | **Dangerous**: you learn the wrong thing |
| **Lost** | Good: a normal cost | Bad, and fixable |

A win with broken rules is the worst of the four, because it teaches you to do it again.

## Step 8: When things go wrong

| Problem | Do this |
|---|---|
| Connection lost | Use the phone app. Know how to close everything there. Practise it |
| Exchange not reachable | The stop at the exchange is your only protection. That is why it must be there |
| Wrong size | Reduce to the right size at once, whatever the price does |
| Wrong side | Close at once, then think |
| Price jumps past the stop | Out at once. Hoping is not a plan |
| Screen says NOT LIVE | No new trades |

> [!warning] Careful
> This app cannot send orders. You place them at your exchange, so learn that screen with the smallest size or a practice account first.

## Check yourself

**1. You won, but you had moved the stop away. How do you rate it?**

- A. Good, because it made money
- B. Dangerous, because it rewards breaking rules
- C. Neutral

> [!success]- Answer
> **B. Dangerous, because it rewards breaking rules** The next time, the moved stop may cost a lot.

**2. Why attach the stop to the entry?**

- A. A lost connection cannot leave you without protection
- B. The fee is lower
- C. The entry fills faster

> [!success]- Answer
> **A. A lost connection cannot leave you without protection** The time between entry and stop is when accidents happen.

**3. You notice that the position is ten times too large. Price moves your way. What do you do?**

- A. Enjoy it and take profit later
- B. Reduce to the planned size at once
- C. Move the stop closer

> [!success]- Answer
> **B. Reduce to the planned size at once** The risk is ten times the plan, whatever the price does.

**4. What does reduce-only do?**

- A. Lowers the fee
- B. Makes sure that an order can only close, never open a position
- C. Reduces the leverage

> [!success]- Answer
> **B. Makes sure that an order can only close, never open a position** Without it, a leftover stop can open a new trade by accident.

---

Up: [[Academy Index]] · Previous: [[AC 7.1 Your trading plan|Your trading plan]] · Next: [[AC 7.3 Managing open trades|Managing open trades]]
