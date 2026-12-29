---
tags: [academy, lesson]
lesson: absorption
path: required
minutes: 14
source: frontend/src/academy/lessons/p3-14-absorption.lesson
---

# 3.14 Heavy absorption, and how to judge it

> **In plain words:** Someone pushes hard and the price does not move. Read the numbers behind each mark, and tell a strong one from a weak one.

Up: [[Academy Index]] · Previous: [[AC 3.13 The footprint - every button and number|The footprint: every button and number]] · Next: [[AC 3.15 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 14 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.14 · about the Chart window and Builder window tabs |
| Demonstrations | 1 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.13 The footprint - every button and number|The footprint: every button and number]] and [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **ATR**: The average size of recent candles, gaps included.
> - **Bid**: A waiting order to buy.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. A push that goes nowhere
2. Find it on the chart
3. The numbers behind a mark
4. Strong or weak?
5. What it cannot tell you
6. The exact rules
7. Count before you trust
8. Check yourself (5 questions)

## Step 1: A push that goes nowhere

Aggressive sellers hit the bids with far more than usual. Normally the price falls. This time it does not: it closes back up. Every coin they sold was bought by somebody **waiting** there. That is **absorption**, first met in [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]].

![[fig-absorption.svg]]
*Figure: Heavy selling in the lowest rows, and a close near the top. The waiting buyer took it all.*

The same exists at the top: heavy buying at the high, and a close near the low. A waiting seller took it.

| | Who was in a hurry | Who was waiting | Mark |
|---|---|---|---|
| Absorption at the low | Sellers | Buyers | Green circle under the candle |
| Absorption at the high | Buyers | Sellers | Red circle above the candle |

The colour names the side that **waited**.

## Step 2: Find it on the chart

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Footprint) and outlines the part described here.
>
> On a footprint chart, open **Indicators** and add **Heavy absorption**. It needs the trades, so other charts cannot show it.

Beside each mark you see how much was sold or bought there, and how many times the usual amount that is.

| The circle | Meaning |
|---|---|
| Filled | The candle's low (or high) still holds: the price has not gone beyond it since |
| Empty ring | The price went beyond it later |
| Bigger | More, compared with what is usual |

When marks are close together, the strongest keep their numbers. Zoom in for the others.

> [!example] On the chart: Heavy absorption
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-minute footprint chart** and marks the candles whose low or high took unusually heavy trading without giving way, with how much was absorbed and whether the price held since. A card beside the chart reads out the actual numbers.
>
> The strongest absorption in the loaded trades, with its numbers.
>
> **Without the Academy:** Chart tab → Chart: Footprint, then Load → Symbol BTC → timeframe 1m.

## Step 3: The numbers behind a mark

Point at a marked candle and a card opens beside it:

| Line | What it says | Stronger when |
|---|---|---|
| Sold there | Coins sold aggressively in the lowest quarter of the rows, and their value in dollars | The dollar value is large for this market |
| Usual there | The average of the candles before, and the multiple | The multiple is high |
| Bought in the same rows | What the other side did aggressively there | The ratio is high: 5 to 1 is one-sided, 1.6 to 1 barely |
| Part of the candle's volume | How much of the whole candle happened there | It is a large part |
| Busiest price | The row that took the most | – |
| Closed | How far from that end the candle closed, in percent of its range | Close to 100 % |
| The low | Whether that price has held since, and for how many candles | It held for long, or was tested and held |

At the high, "sold" and "bought" change places.

> [!question] Practice: How many times the usual amount?
> In the app this gives a new task with new numbers each time.

## Step 4: Strong or weak?

Two marks from a one-minute chart:

| | Mark A | Mark B |
|---|---|---|
| Sold there | 84 BTC ($3.8M) | 9.6 BTC ($0.4M) |
| Usual | 21, so 4.0× | 5.3, so 1.8× |
| Bought in the same rows | 14, 6 to 1 | 6, 1.6 to 1 |
| Closed | 92 % away | 55 % away |

**Mark A**: large, one-sided, and the price left at once. If absorption means anything, it means it here.

**Mark B**: small, almost two-sided, and the candle closed in its middle. In a quiet minute a single ordinary order can cause this.

Then look at **where** it happened. A mark at a price that was already busy ([[AC 3.12 HVN and the volume profile|HVN and the volume profile]]), or at yesterday's low, has a reason to be there. A mark in the middle of nowhere has less of one.

> [!tip] Tip
> Raise **× usual** from 2.5 to 4 when the chart is full of marks. A tool that marks everything helps you decide nothing.

## Step 5: What it cannot tell you

- **Whether more is waiting.** You see what was bought, not what is left. The buyer may be finished.
- **Why.** The waiting buyer may be opening a position, closing a short, or earning the spread and hedging elsewhere.
- **What comes next.** The price can rest for a candle and then fall straight through. The empty rings on your chart are exactly those cases.

So look at the empty rings as carefully as at the filled ones. If you remember only the marks that held, every indicator looks good.

> [!warning] Careful
> "Still holds" is something you learn **afterwards**. A mark from two minutes ago has held for two minutes, and that says little. Never count a fresh mark as a success.
>
> This app has not tested whether these marks predict anything.

## Step 6: The exact rules

All of these must be true for a mark at the low (the high is the mirror image):

1. The sold volume in the lowest quarter of the candle's rows is at least **× usual** times (2.5 at first) the average of the candles before it. **Compared with** sets how many candles that is (20 at first; at least 10 must be there).
2. At least 1.5 times as much was sold as bought there.
3. The candle closed in the upper half of its range, above those rows.

Only finished candles are marked, using only trades up to their end. So later trades never remove a mark. It can change when you change a setting or the row size, or when you scroll back and older candles load: they then count towards what is usual. Only the filling can change, when the price goes beyond the low or high.

## Step 7: Count before you trust

**By hand:** take the last 20 marks, filled and empty. For each, write whether the price first moved up or down by one ATR. Ten and ten means the mark is a coin toss.

**With the Builder:** **Heavy absorption** is under Order flow, for the low and for the high. It gives how many times the usual volume was absorbed, and 0 when the price gave way.

1. **Rule:** absorption at the low is at or above 2.5. Buy at the next open.
2. **Exit:** a stop below, a target above, or a fixed number of bars.
3. **Then** raise 2.5 to 4. If absorption matters, stronger marks should do **better**. If they do not, be suspicious.

Order-flow tests cover at most 14 days ([[AC 6.12 Order-flow strategies and their limits|Order-flow strategies and their limits]]), so there will be few trades. Few trades prove little.

## Check yourself

**1. Heavy selling at the low, and the candle closes at its low. Is that heavy absorption?**

- A. Yes, the volume was heavy
- B. No. The price gave way
- C. Only if the next candle rises

> [!success]- Answer
> **B. No. The price gave way** Absorption needs both: heavy trading and a price that does not follow.

**2. A mark says 4.0× usual and 6 to 1. Another says 1.8× and 1.6 to 1. Which is the stronger one?**

- A. The first
- B. The second
- C. They are equal, both have a circle

> [!success]- Answer
> **A. The first** It is larger compared with what is usual, and far more one-sided.

**3. Why is a circle at the low green, although it was heavy selling?**

- A. It is a mistake in the colours
- B. Green always means a buy signal
- C. It is named after the side that waited there: the buyers

> [!success]- Answer
> **C. It is named after the side that waited there: the buyers** The sellers were aggressive. The buyers absorbed them.

**4. A mark on your chart is an empty ring. What happened?**

- A. The candle is not finished
- B. The price later went beyond that candle's low or high
- C. There were too few trades

> [!success]- Answer
> **B. The price later went beyond that candle's low or high** Filled: it holds until now. Empty: it was broken.

**5. Of the last 20 marks, 12 are filled. Most of the filled ones are from the last ten minutes. What do you conclude?**

- A. The marks work in 60 % of cases
- B. You should trade every new mark
- C. Nothing yet: the new ones had no time to be broken

> [!success]- Answer
> **C. Nothing yet: the new ones had no time to be broken** Compare only marks that all had the same time to fail.

---

Up: [[Academy Index]] · Previous: [[AC 3.13 The footprint - every button and number|The footprint: every button and number]] · Next: [[AC 3.15 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]]
