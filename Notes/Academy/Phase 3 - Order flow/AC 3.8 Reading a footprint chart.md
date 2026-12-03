---
tags: [academy, lesson]
lesson: footprint-reading
path: required
minutes: 8
source: frontend/src/academy/lessons/p3-08-footprint-reading.lesson
---

# 3.8 Reading a footprint chart

> **In plain words:** A footprint opens a candle up and shows, for every price inside it, how much was sold to the bid and bought at the ask.

Up: [[Academy Index]] · Previous: [[AC 3.7 Reading the heatmap - what orders really did|Reading the heatmap: what orders really did]] · Next: [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 8 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.8 · about the Chart tab |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]] and [[AC 1.3 Reading a candlestick|Reading a candlestick]]

> [!abstract]- Words used here
> - **Absorption**: Waiting orders take in heavy aggressive trading, and the price does not move on.
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Imbalance**: One side is much bigger than the other. In a footprint: at least 3 times.
> - **Point of control (POC)**: The price row where the most was traded.

## What you will learn

1. A candle with its insides showing
2. Colours and the point of control
3. Reading a bar step by step
4. What a footprint does not tell you
5. Check yourself (3 questions)

## Step 1: A candle with its insides showing

A normal candle shows four prices. A **footprint** shows what happened at every price inside the candle. For each price step (row) in the bar, it shows two numbers:

- **bid**: the volume traded at the bid, meaning sold by **aggressive sellers**;
- **ask**: the volume traded at the ask, meaning bought by **aggressive buyers**.

They are written as **bid × ask**, for example `12 × 40`: at that price, aggressive sellers sold 12 and aggressive buyers bought 40.

![[fig-footprint.svg]]
*Figure: One footprint bar. Each row is one price step; the outlined row is the point of control.*

## Step 2: Colours and the point of control

In this app:

- A row is tinted **green** where aggressive buyers traded more than aggressive sellers, **red** where sellers did. Stronger colour means more volume.
- The row with the **most total volume** in the bar is outlined in yellow: the **point of control** (POC), lesson [[AC 3.11 Point of control and volume at price|Point of control and volume at price]].
- A thin candle on the left of each column shows the bar's open, high, low and close.
- Under the footprints, one pane shows each bar's **delta** and another its **cumulative delta** (lesson [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]]).

> [!example] On the chart: One footprint bar
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute footprint chart** and marks the newest complete footprint bar, with its point of control, delta, volume and the busiest row explained. A card beside the chart reads out the actual numbers.
>
> The newest complete bar of a past day is highlighted. The card reads its point of control, delta and busiest row. Scroll to zoom in until the bid × ask numbers appear in the cells; hover a row to see it in the readout.
>
> **Without the Academy:** Chart tab → Chart: Footprint, then Load → Symbol BTC → timeframe 5m.

> [!tip] Tip
> Numbers only appear once the columns are wide enough. Zoom in with the mouse wheel, or reduce the hours loaded. The readout at the top shows the row under your mouse either way.

## Step 3: Reading a bar step by step

When you look at one footprint bar, go through it in this order:

1. **Where did it close relative to its range?** (top, middle or bottom), just like a candle.
2. **Where is the point of control?** Near the close, or far from it? A close far from the POC means the price left the area where most trading happened.
3. **What is the delta?** Positive: aggressive buyers won the bar overall. Negative: sellers did.
4. **Where were the extremes?** Heavy buying at the very top that failed to go higher, or heavy selling at the bottom that failed to go lower, can be absorption (lesson [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]]).
5. **Any stacked imbalances?** Several rows in a row where one side overwhelmed the other (lesson [[AC 3.10 Imbalances and stacked imbalances|Imbalances and stacked imbalances]]).

## Step 4: What a footprint does not tell you

- It shows trades, not **waiting orders**. Large limit orders that were never touched do not appear (that would need order-book data).
- It does not tell you **why** someone traded. A big aggressive sell can be a fund hedging, not someone betting on a fall.
- It does not show which data it comes from at a glance: exact past days and approximate live data look alike except for small marks (lesson [[AC 3.12 The footprint - every button and number|The footprint: every button and number]]).

## Check yourself

**1. A footprint row reads 8 × 31. What happened at that price?**

- A. 8 coins were bought and 31 sold
- B. Aggressive sellers sold 8 and aggressive buyers bought 31
- C. The bid was 8 and the ask was 31

> [!success]- Answer
> **B. Aggressive sellers sold 8 and aggressive buyers bought 31** The format is bid × ask: volume sold into the bid by aggressive sellers × volume bought at the ask by aggressive buyers.

**2. What is the point of control?**

- A. The bar's closing price
- B. The price row with the most total volume in the bar
- C. The highest price of the bar

> [!success]- Answer
> **B. The price row with the most total volume in the bar** The POC is the row where the most trading happened; this app outlines it in yellow.

**3. A candle closes near its high, but its point of control is near its low. What happened?**

- A. Most trading took place low in the candle, then the price left that area
- B. Most trading took place at the high
- C. Nobody traded after the open

> [!success]- Answer
> **A. Most trading took place low in the candle, then the price left that area** The point of control marks where most was traded. A close far away means the price moved on.

---

Up: [[Academy Index]] · Previous: [[AC 3.7 Reading the heatmap - what orders really did|Reading the heatmap: what orders really did]] · Next: [[AC 3.9 Delta and cumulative delta|Delta and cumulative delta]]
