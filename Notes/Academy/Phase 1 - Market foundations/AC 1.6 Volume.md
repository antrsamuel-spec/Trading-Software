---
tags: [academy, lesson]
lesson: volume
path: required
minutes: 5
source: frontend/src/academy/lessons/p1-6-volume.lesson
---

# 1.6 Volume

> **In plain words:** Volume counts how much traded in each candle. It shows when the market is busy, and gives price moves their weight.

Up: [[Academy Index]] · Previous: [[AC 1.5 Trading hours and the crypto day|Trading hours and the crypto day]] · Next: [[AC 2.1 The chart screen, piece by piece|The chart screen, piece by piece]]

| | |
|---|---|
| Path | Phase 1 · Market foundations · required, in order |
| Kind | General trading knowledge |
| Time | about 5 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 1.6 · about the Chart window tab |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. How much traded
2. Why volume matters
3. Volume has a daily rhythm
4. Check yourself (3 questions)

## Step 1: How much traded

**Volume** is the total quantity traded during a candle: the number of coins for a crypto perpetual (or of contracts on classic futures). Every trade has a buyer and a seller, so one coin changing hands counts once, not twice.

In a chart window, volume is the histogram in the small pane under the candles. Each bar is coloured like its candle: green when the candle closed up, red when it closed down. The colour does not mean buyers or sellers did the trading (every trade has both); it only repeats the candle's direction.

## Step 2: Why volume matters

Volume tells you how much participation stands behind a price:

- A large move on **high volume** involved many traders and a lot of money.
- A large move on **low volume** may only mean that few orders were waiting, so a small amount of trading moved the price far.
- **Volume spikes** show where attention was: the session open, the close, and scheduled news (economic data releases, central bank decisions).

> [!example] On the chart: Volume spikes
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute candles** and marks the three bars with the most volume, with how many times the average volume each one traded. A card beside the chart reads out the actual numbers.
>
> The three busiest candles among the latest bars are marked, with how many times the average volume each traded. Look for them in the volume pane too.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 5m.

## Step 3: Volume has a daily rhythm

Crypto volume follows the world's working hours: thinner in Asian night hours and at weekends, heavier when the US and European stock markets are open, with bursts around scheduled US economic news (lesson [[AC 1.5 Trading hours and the crypto day|Trading hours and the crypto day]]). That means "high volume" only means something compared with the **same time of day**: a volume that is ordinary at 14:30 UTC can be huge at 03:00 UTC.

> [!tip] Tip
> In the builder, **Relative volume (volume / its average)** turns this into one number: "Relative volume is above 2" finds bars that traded more than twice their recent average. Combine it with **Hour of day** to compare like with like.

> [!info] Volume versus order flow
> Plain volume tells you **how much** traded, not **who was in a hurry**. Every trade has a passive side (an order that was waiting in the book) and an aggressive side (an order that arrived and took it). Order flow splits volume into aggressive buying and aggressive selling, which is the subject of Phase 3, starting with [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]].
>
> Volume figures also differ between sources: Binance's is for its own perpetual only, not all exchanges combined. Comparing volume between markets or sources is rarely meaningful; comparing a market with its own recent history is.

## Check yourself

**1. A trader buys 3 BTC on the perpetual from another trader who sells 3. What volume does this add?**

- A. 3 BTC
- B. 6 BTC
- C. 0, because buying and selling cancel out

> [!success]- Answer
> **A. 3 BTC** Volume counts each coin that changes hands once. The buyer's 3 and the seller's 3 are the same 3 coins.

**2. A volume bar is red. What does that mean?**

- A. Sellers did all the trading
- B. The candle above it closed lower than it opened
- C. Volume fell compared with the previous bar

> [!success]- Answer
> **B. The candle above it closed lower than it opened** Every trade has a buyer and a seller. The colour only repeats the candle's direction. Footprints show who was aggressive.

**3. Why compare volume with the same time on other days?**

- A. Volume has a daily rhythm, so a number that is high at night can be ordinary at the open
- B. Because the exchange resets volume every day
- C. Because volume is only reported once a day

> [!success]- Answer
> **A. Volume has a daily rhythm, so a number that is high at night can be ordinary at the open** Activity rises and falls through the day in a regular pattern. "High" only means something against the usual level for that time.

---

Up: [[Academy Index]] · Previous: [[AC 1.5 Trading hours and the crypto day|Trading hours and the crypto day]] · Next: [[AC 2.1 The chart screen, piece by piece|The chart screen, piece by piece]]
