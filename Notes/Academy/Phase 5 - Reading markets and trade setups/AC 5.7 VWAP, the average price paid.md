---
tags: [academy, lesson]
lesson: vwap
path: required
minutes: 6
source: frontend/src/academy/lessons/p5-07-vwap.lesson
---

# 5.7 VWAP, the average price paid

> **In plain words:** VWAP is the average price of everything traded today, weighted by size. Many institutions measure their fills against it.

Up: [[Academy Index]] · Previous: [[AC 5.6 RSI, MACD and momentum|RSI, MACD and momentum]] · Next: [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]

| | |
|---|---|
| Path | Phase 5 · Reading markets and trade setups · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 5.7 · about the Chart window and Builder window tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 1.6 Volume|Volume]]

## What you will learn

1. The day's average price
2. Why traders watch it
3. VWAP in the builder
4. Check yourself (3 questions)

## Step 1: The day's average price

**VWAP** (volume-weighted average price) is the average price of all trading so far today, with each trade weighted by its size. In practice it is computed from bars:

**VWAP = Σ (typical price × volume) ÷ Σ volume**, where typical price = (high + low + close) ÷ 3, summed over all of today's bars so far.

It starts fresh every day at 00:00 UTC, Binance's definition of a crypto day. (On CME futures it restarts after the daily break, 17:00 Chicago time.)

> [!example] On the chart: VWAP
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute candles** and marks the volume-weighted average price, restarting each trading day, and where the price is relative to it. A card beside the chart reads out the actual numbers.
>
> VWAP on 5-minute bars, restarting each trading day (grey squares mark the restarts), and where the price is relative to it now.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 5m.

## Step 2: Why traders watch it

- **Above VWAP**, the average buyer today is in profit; **below**, the average seller is. It is a simple read of who is winning the day.
- Many institutions are judged on how their fills compare with VWAP, and some execution algorithms aim to trade close to it. That gives VWAP real participants, which is why some traders treat it as a reference level.
- **Distance from VWAP** measures how stretched the price is today. Some mean-reversion ideas fade large distances; some trend ideas follow a price that holds above VWAP.

## Step 3: VWAP in the builder

The builder's **VWAP (resets each trading day)** has two outputs:

- **value**: the VWAP price itself, for rules like "Close crosses above VWAP";
- **distance_pct**: how far the close is from VWAP, in percent, for rules like "distance is below −0.5" (more than half a percent below).

> [!info] VWAP compared with a moving average
> A moving average has a fixed lookback (say 20 bars) and never resets. VWAP has a growing lookback: at 09:00 it averages a few hours, at 15:00 the whole day so far. Early in the day it moves a lot; late in the day it barely moves, because each new bar is a small part of the total volume.
>
> That is why VWAP near the open is less meaningful than VWAP in the afternoon, and why "VWAP crosses" are much more frequent in the first hour.

## Check yourself

**1. When does VWAP restart for a crypto perpetual?**

- A. At midnight in your own time zone
- B. At 00:00 UTC, when the crypto day begins
- C. Never

> [!success]- Answer
> **B. At 00:00 UTC, when the crypto day begins** Crypto days run from 00:00 to 24:00 UTC, and VWAP restarts with each one.

**2. The price is below VWAP. What does that say?**

- A. The average price paid today is above the current price, so the average buyer today is losing
- B. The price will rise
- C. Volume is low

> [!success]- Answer
> **A. The average price paid today is above the current price, so the average buyer today is losing** VWAP is today's average traded price. Below it, today's buyers on average paid more than the current price.

**3. Why does VWAP move less in the afternoon than in the morning?**

- A. Volume is higher in the afternoon
- B. Each new bar is a smaller share of the day's accumulated volume
- C. It uses a shorter period later in the day

> [!success]- Answer
> **B. Each new bar is a smaller share of the day's accumulated volume** VWAP averages over everything since the restart, so new bars carry less weight as the day goes on.

---

Up: [[Academy Index]] · Previous: [[AC 5.6 RSI, MACD and momentum|RSI, MACD and momentum]] · Next: [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]
