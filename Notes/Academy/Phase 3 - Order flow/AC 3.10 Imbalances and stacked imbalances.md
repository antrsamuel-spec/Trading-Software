---
tags: [academy, lesson]
lesson: imbalances
path: required
minutes: 7
source: frontend/src/academy/lessons/p3-10-imbalances.lesson
---

# 3.10 Imbalances and stacked imbalances

> **In plain words:** An imbalance is a price where one side overwhelmed the other, compared diagonally. Several in a row form a stack.

Up: [[Academy Index]] · Previous: [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]] · Next: [[AC 3.11 Point of control and volume at price|Point of control and volume at price]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.10 · about the Chart window, Backtest window and Builder window tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Tick**: The smallest step a price can move.

## What you will learn

1. Comparing diagonally
2. Stacks
3. How traders use stacks
4. Testing a stack idea
5. Check yourself (3 questions)

## Step 1: Comparing diagonally

To find where one side dominated, footprint tools compare each row's **ask** with the **bid one row lower**, not the bid on the same row. This diagonal comparison matches how prices move: buyers lifting the ask at one price are competing with sellers hitting the bid one tick below.

The app's rule (the same idea as most footprint tools):

- **Buy imbalance**: a row's ask volume is at least **3 times** the bid volume one row lower.
- **Sell imbalance**: a row's bid volume is at least **3 times** the ask volume one row higher.

An empty opposite row counts as zero, so any buying against nothing counts.

![[fig-footprint.svg]]
*Figure: In this bar, three rows in a row have ask volume at least three times the bid one row lower: a stacked buy imbalance.*

> [!question] Practice: When is it an imbalance?
> In the app this gives a new task with new numbers each time.

## Step 2: Stacks

A single imbalance happens all the time. Several **adjacent** rows with imbalances on the same side form a **stacked imbalance**: a zone where one side pushed through several prices in a row.

The app measures, for every bar:

- **buy stack**: the longest run of adjacent buy-imbalance rows;
- **sell stack**: the longest run of adjacent sell-imbalance rows.

An empty row breaks a run.

> [!example] On the chart: Stacked imbalances
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute footprint chart** and marks every run of three or more diagonal imbalances (3 to 1 or more), shaded green for buyers and red for sellers. A card beside the chart reads out the actual numbers.
>
> Every stack of three or more imbalances is shaded: green for buyers, red for sellers. The card counts them. If there are none, try a smaller row size or a busier hour.
>
> **Without the Academy:** Chart tab → Chart: Footprint, then Load → Symbol BTC → timeframe 5m.

## Step 3: How traders use stacks

The common interpretations, all of which are hypotheses until tested:

- **Initiative**: a buy stack shows buyers aggressively moving the price through several levels. Some traders follow it.
- **Support and resistance**: the zone of a stack is sometimes treated as an area where the same side may defend again if the price comes back.
- **Exhaustion**: a stack at the very end of a long move, followed by no further progress, can mark the last burst.

The app's example strategy **Stacked imbalance, order flow (example)** follows stacks: a buy stack of the chosen length (or more) means go long, a sell stack means go short, holding for a set number of bars.

> [!info] Why the ratio and row size matter
> Both settings change what counts as an imbalance:
>
> - A **lower ratio** (say 2×) finds many more imbalances, most of them meaningless; a **higher ratio** (4×) finds fewer, stronger ones. The app fixes the ratio at 3× (300%) for its order-flow columns so results stay comparable.
> - A **smaller row size** splits volume into more, thinner rows. Thin rows are more often empty or lopsided, so imbalances become more frequent.
>
> When you test a stack-based idea, note the row size used. A result that only appears at one particular row size is fragile.
>
> The same calculation is used for the chart and for backtests.

## Step 4: Testing a stack idea

1. Open the **Backtest** window and choose **Stacked imbalance, order flow (example)**, or build your own rule in the **Builder** with the order-flow indicators.
2. Use any coin (BTC to start), whole past days only (up to 14 per test, because every individual trade is loaded).
3. Look at the result after costs, then at robustness (lesson [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]).

Most simple order-flow rules do not survive costs on their own. Finding that out quickly is the point.

## Check yourself

**1. Row 100.5 has 4 × 38; the row below (100.0) has 9 × 41. Is 100.5 a buy imbalance?**

- A. Yes: its ask (38) is at least 3 × the bid one row lower (3 × 9 = 27)
- B. No: 38 is less than 3 × 41
- C. No: you compare with its own bid (4)

> [!success]- Answer
> **A. Yes: its ask (38) is at least 3 × the bid one row lower (3 × 9 = 27)** The comparison is diagonal: the ask at 100.5 against the bid at 100.0. 38 ≥ 27, so it is a buy imbalance.

**2. What is a stacked imbalance?**

- A. An imbalance in two consecutive bars
- B. Several adjacent price rows in one bar with imbalances on the same side
- C. A bar with very high volume

> [!success]- Answer
> **B. Several adjacent price rows in one bar with imbalances on the same side** A stack is a run of neighbouring rows in the same bar where one side overwhelmed the other.

**3. Why can changing the row size change your results?**

- A. It changes the bar's total volume
- B. It regroups trades into different rows, so different rows meet the 3× condition
- C. It changes the time zone

> [!success]- Answer
> **B. It regroups trades into different rows, so different rows meet the 3× condition** Rows are price groupings. Different groupings give different bid and ask numbers per row, and therefore different imbalances.

---

Up: [[Academy Index]] · Previous: [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]] · Next: [[AC 3.11 Point of control and volume at price|Point of control and volume at price]]
