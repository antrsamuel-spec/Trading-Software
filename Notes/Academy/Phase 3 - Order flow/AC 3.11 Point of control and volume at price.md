---
tags: [academy, lesson]
lesson: poc
path: required
minutes: 5
source: frontend/src/academy/lessons/p3-11-poc.lesson
---

# 3.11 Point of control and volume at price

> **In plain words:** Where most volume traded is where buyers and sellers agreed most. Learn to read the point of control in each bar.

Up: [[Academy Index]] · Previous: [[AC 3.10 Imbalances and stacked imbalances|Imbalances and stacked imbalances]] · Next: [[AC 3.12 HVN and the volume profile|HVN and the volume profile]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 5 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.11 · about the Chart window tab |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.8 Reading a footprint chart|Reading a footprint chart]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **High volume node (HVN)**: A price area where much more was traded than at other prices.
> - **VWAP**: Today's average price, counting big trades more.
> - **Volume profile**: How much was traded at each price, drawn as bars beside the price.
> - **Value area**: The busiest prices around the point of control, with 70 % of the volume.

## What you will learn

1. Volume at each price
2. What the POC tells you
3. From one bar to a whole session
4. Check yourself (3 questions)

## Step 1: Volume at each price

A footprint does more than split volume into buying and selling: it shows **how much traded at each price**. Adding bid and ask per row gives the bar's **volume profile**: a little histogram of where trading happened.

The row with the most volume is the **point of control (POC)**. In this app it is outlined in the accent colour, and the readout shows it as POC.

## Step 2: What the POC tells you

The POC is the price both sides were most willing to trade at during that bar: the area of **agreement**. Comparing it with the close gives a quick read:

- **Close near the POC**: the bar ended where most business happened. Balanced.
- **Close far above the POC**: most volume traded lower, then the price moved up and left that area before the bar ended.
- **Close far below the POC**: the mirror image.

> [!example] On the chart: Points of control
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute footprint chart** and marks each bar's point of control, and the bars that closed far from where most of their volume traded. A card beside the chart reads out the actual numbers.
>
> Every bar's POC is marked with a purple dot. Bars that closed far from their POC (more than 60% of the range away) carry an arrow.
>
> **Without the Academy:** Chart tab → Chart: Footprint, then Load → Symbol BTC → timeframe 5m.

> [!question] Practice: Find the point of control
> In the app this gives a new task with new numbers each time.

## Step 3: From one bar to a whole session

The same idea scales up. Add up the volume at each price over a whole session and you get a session **volume profile**. Its POC is the most-traded price of the day, and the area around it where (typically) 70% of the volume traded is called the **value area**. Many traders watch:

- the previous day's POC and value area as reference prices;
- whether the price is accepted (trades for a while) or rejected (moves away fast) outside the value area.

This app shows per-bar POCs, a **Volume profile** indicator for the range you choose, and **high volume nodes**: the next lesson, [[AC 3.12 HVN and the volume profile|HVN and the volume profile]]. For longer reference prices, the builder offers related daily levels such as **VWAP** (lesson [[AC 5.7 VWAP, the average price paid|VWAP, the average price paid]]), **Previous day high / low / close** and **Classic pivot points**.

> [!info] Why prices return to high-volume areas, sometimes
> A common belief is that prices are "drawn back" to high-volume prices. The reasoning: those are prices where many participants hold positions, and they may defend them or exit there. Low-volume areas, where the price moved quickly, are thought to be crossed quickly again.
>
> There is some logic to it, but it is not a law. Whether "close far from the POC" or "return to the prior POC" has any predictive value on a given market is exactly the kind of question to test with the signal lab or the backtester before relying on it.

## Check yourself

**1. A bar has rows 99.0: 35 × 28, 99.5: 12 × 20, 100.0: 9 × 41. Where is the POC?**

- A. 99.0, with 63 in total
- B. 100.0, because it has the most buying
- C. 99.5, the middle row

> [!success]- Answer
> **A. 99.0, with 63 in total** Add bid and ask per row: 63, 32 and 50. The most volume traded at 99.0.

**2. A bar closes far above its POC. What does that describe?**

- A. Most volume traded at the close
- B. Most volume traded lower, then the price moved away upward before the bar ended
- C. The bar had no volume

> [!success]- Answer
> **B. Most volume traded lower, then the price moved away upward before the bar ended** The POC marks where most trading happened. A close far above it means the price left that area of agreement.

**3. What is a value area?**

- A. The price range of one candle
- B. The price range around the POC where most of a session's volume traded (often 70%)
- C. The area between the bid and the ask

> [!success]- Answer
> **B. The price range around the POC where most of a session's volume traded (often 70%)** A session's volume profile has a POC and a surrounding value area where the bulk of the volume traded.

---

Up: [[Academy Index]] · Previous: [[AC 3.10 Imbalances and stacked imbalances|Imbalances and stacked imbalances]] · Next: [[AC 3.12 HVN and the volume profile|HVN and the volume profile]]
