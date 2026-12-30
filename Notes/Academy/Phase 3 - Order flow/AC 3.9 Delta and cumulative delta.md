---
tags: [academy, lesson]
lesson: delta
path: required
minutes: 6
source: frontend/src/academy/lessons/p3-09-delta.lesson
---

# 3.9 Delta and cumulative delta

> **In plain words:** Delta is aggressive buying minus aggressive selling. Added up over time, it shows which side has been pushing.

Up: [[Academy Index]] · Previous: [[AC 3.8 Reading a footprint chart|Reading a footprint chart]] · Next: [[AC 3.10 Imbalances and stacked imbalances|Imbalances and stacked imbalances]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.9 · about the Chart window and Builder window tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.8 Reading a footprint chart|Reading a footprint chart]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Perpetual**: A futures contract that never ends.

## What you will learn

1. Delta: one number per bar
2. Cumulative delta
3. Agreement and divergence
4. Reading it on a candle chart
5. Check yourself (3 questions)

## Step 1: Delta: one number per bar

**Delta** is the difference between aggressive buying and aggressive selling:

**delta = ask volume − bid volume**

- Positive delta: aggressive buyers traded more than aggressive sellers in that bar.
- Negative delta: aggressive sellers traded more.
- Near zero: neither side dominated.

In the footprint chart, delta is the histogram in the first pane under the footprints, green when positive and red when negative. The readout shows it as Δ.

![[fig-delta.svg]]
*Figure: Bars: each bar's delta. Line: the running total, cumulative delta.*

> [!question] Practice: Delta
> In the app this gives a new task with new numbers each time.

## Step 2: Cumulative delta

**Cumulative delta** adds each bar's delta to a running total. It is the pink line in the lowest pane. In this app it **restarts at midnight UTC** each day.

It also has a window of its own: **+ Open**, then **Cumulative volume delta** (or type `CVD`). It draws the perpetual contract and the spot market as two lines, so you can see which of the two is doing the pushing, and keeps the total per day or over everything loaded.

> [!warning] Careful
> The total is only as long as the trades behind it. If they do not reach back to midnight, the pane says **since** what time it counts. Where trades are missing, the line breaks and the total starts again after the hole. Two totals that start at different times cannot be compared.

Cumulative delta shows the balance of aggression over a longer stretch:

- Rising: aggressive buyers have been more active overall.
- Falling: aggressive sellers have.

> [!example] On the chart: Delta extremes
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute footprint chart** and marks the bars with the strongest buying and selling delta, and whether price and cumulative delta agree. A card beside the chart reads out the actual numbers.
>
> The bars with the strongest buying and selling delta are marked. The card checks whether the price and cumulative delta moved in the same direction over the window.
>
> **Without the Academy:** Chart tab → Chart: Footprint, then Load → Symbol BTC → timeframe 5m.

> [!question] Practice: Cumulative delta
> In the app this gives a new task with new numbers each time.

## Step 3: Agreement and divergence

Most of the time, price and cumulative delta move together: aggressive buying pushes the price up. The interesting moments are when they **disagree**, a **divergence**:

- The price makes a **new high**, but delta is negative or cumulative delta falls. The rise happened without aggressive buyers behind it, perhaps because sellers stepped away. Some traders read this as a weak rise.
- The price makes a **new low**, but delta is positive. The mirror image.

The app includes an example strategy built on this idea: **Delta divergence, order flow (example)** in the Backtest window. It bets against a new high made with negative delta (and the mirror at lows) and holds for a set number of bars.

> [!warning] Careful
> A divergence is a description, not a prediction. Divergences can persist for hours while the price keeps going. The only way to know whether one has any value on a given market and timeframe is to test it over many days (lesson [[AC 6.12 Order-flow strategies and their limits|Order-flow strategies and their limits]]).

> [!info] Delta in percent, and over several bars
> Raw delta depends on how busy the market is: +500 is a lot at 3 a.m. and little at the open. Two builder indicators normalise it:
>
> - **Delta as % of volume**: delta divided by the bar's volume. +100% would mean every trade was an aggressive buy; 0% means balanced.
> - **Net aggressive share of volume over N bars**: the same idea over the last N bars combined, which smooths out single-bar noise.
>
> The example strategy **Delta momentum** uses this idea: if clearly more of the last few bars' volume was aggressive buying, go long; if selling, go short.
>
> Order-flow indicators need the full trade history, so they use whole past days only (today's complete file is published by Binance one or two mornings later).

> [!question] Practice: Delta as a share of volume
> In the app this gives a new task with new numbers each time.

## Step 4: Reading it on a candle chart

Three entries under **Indicators** work without a footprint:

- **Spot and perp delta**: the running totals for the perpetual contract and for the spot market, from the exchange's own candles. One rising while the other falls says the two markets' buyers disagree.
- **Delta divergence**: an arrow where a candle makes a new high of the last 20 candles while the perpetual's running total stays below its high of them (or the mirror image at a low). You can change the 20.
- **Large trades**: a mark for each order above the size you set: a green circle where it bought, a red square where it sold. It only knows what happened while the page was open.

## Check yourself

**1. A bar has 420 traded at the ask and 300 at the bid. What is its delta?**

- A. +120
- B. -120
- C. 720

> [!success]- Answer
> **A. +120** Delta = ask − bid = 420 − 300 = +120: aggressive buyers traded 120 more than aggressive sellers.

**2. The price makes a new high, but the bar's delta is strongly negative. What is this called?**

- A. Absorption
- B. A divergence
- C. A stacked imbalance

> [!success]- Answer
> **B. A divergence** Price and delta disagree. It is a divergence; whether it predicts anything must be tested.

**3. When does cumulative delta restart in this app?**

- A. Every hour
- B. At midnight UTC each day
- C. Never

> [!success]- Answer
> **B. At midnight UTC each day** Each bar's delta is added up through the day and the total restarts at 00:00 UTC.

---

Up: [[Academy Index]] · Previous: [[AC 3.8 Reading a footprint chart|Reading a footprint chart]] · Next: [[AC 3.10 Imbalances and stacked imbalances|Imbalances and stacked imbalances]]
