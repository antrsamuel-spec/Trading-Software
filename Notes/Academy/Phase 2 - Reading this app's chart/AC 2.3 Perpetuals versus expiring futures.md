---
tags: [academy, lesson]
lesson: rolls
path: required
minutes: 6
source: frontend/src/academy/lessons/p2-3-rolls.lesson
---

# 2.3 Perpetuals versus expiring futures

> **In plain words:** Classic futures expire and must be rolled, which leaves seams in long charts. Perpetuals avoid that with funding. Know the difference before you compare charts.

Up: [[Academy Index]] · Previous: [[AC 2.2 Fresh, stale and provisional data|Fresh, stale and provisional data]] · Next: [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.3 · about the Chart window tab |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Why classic futures charts have seams
2. Why perpetuals have none
3. Comparing with other charts
4. Check yourself (3 questions)

## Step 1: Why classic futures charts have seams

A classic futures contract expires. US index futures, for example, list one contract per quarter, and almost all trading happens in the one closest to expiry. Shortly before it expires, traders switch to the next contract: a **roll**.

The next contract usually trades at a slightly different price, mostly because of interest rates and dividends until expiry. Gluing the two price histories together creates a jump at the roll **that never happened to anyone holding a contract**. A backtest would treat it as a real move.

![[fig-rolls.svg]]
*Figure: Glued without adjusting, a classic futures chart shows a move nobody experienced. Shifting the older prices (back-adjusting) removes it.*

The usual fixes are **back-adjusting** (shifting all older prices by the gap at each roll) or **marking** the jumps so nobody mistakes them for moves.

## Step 2: Why perpetuals have none

A **perpetual** never expires, so there is nothing to roll and the price history is one continuous series. That is why every chart in this app is seamless: the Bitcoin perpetual you see today is the same contract that traded years ago.

Its price is kept near the coin's own price by **funding**: every 8 hours, if the perpetual trades above the coin, longs pay shorts; if below, shorts pay longs. The payments push the contract back towards the coin.

> [!example] On the chart: The latest price
> **In the app:** this step's *Show on the chart* button opens **BTC** on **daily candles** and marks a line at the latest price, the highest and lowest price on screen, and how far the market moved over the visible data. A card beside the chart reads out the actual numbers.
>
> A long daily chart of Bitcoin's perpetual: one contract, no seams, no adjustments.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1D.

> [!info] What funding means for you
> - **Holding costs.** A long position held through funding times pays the rate when it is positive (and receives it when negative). Over weeks of persistently positive funding this adds up. Every test in this app charges and credits these payments at the moment they were made, and shows their sum in a line of its own.
> - **Information.** Funding shows how crowded each side is (lesson [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]): high positive funding means many leveraged longs.
> - **Price differences.** The perpetual can trade a little above or below the coin's own price (the basis). For research on the perpetual's own chart, as here, that does not matter.
>
> The earlier futures-and-crypto version of this app handled CME rolls in detail (back-adjusted series, roll markers, Yahoo's unannounced roll jumps). That code is kept for a possible futures version but is not part of this crypto-only one.

## Step 3: Comparing with other charts

- Other sites may show the **coin's spot price** rather than the perpetual. The two differ slightly; a support level on one is not exactly the same price on the other.
- Different exchanges' perpetuals also differ slightly, and their volume figures are not comparable.
- Volume in this app is Binance's perpetual only, not all of crypto.

## Check yourself

**1. Why does a glued classic futures chart show a jump at a roll?**

- A. The new contract trades at a different price, and gluing the two series creates a move nobody experienced
- B. Because of a crash on that day
- C. Because the exchange closes for a day

> [!success]- Answer
> **A. The new contract trades at a different price, and gluing the two series creates a move nobody experienced** The jump is the price difference between two contracts, not a real move in any one contract.

**2. How does a perpetual stay close to the coin's price without expiring?**

- A. Binance resets its price every day
- B. Funding payments between longs and shorts push it back towards the coin's price
- C. It is rolled automatically every month

> [!success]- Answer
> **B. Funding payments between longs and shorts push it back towards the coin's price** When the perpetual trades above the coin, longs pay shorts, which discourages buying and pulls the price down; and the reverse.

**3. A test holds a long position for four weeks while funding is +0.01 % every eight hours. What does the result contain?**

- A. Nothing: funding is left out
- B. 84 payments, about 0.84 % of the position, as a cost
- C. One payment at the end

> [!success]- Answer
> **B. 84 payments, about 0.84 % of the position, as a cost** 28 days with three payments each. Every payment is booked when it was made, on the size held at that moment.

---

Up: [[Academy Index]] · Previous: [[AC 2.2 Fresh, stale and provisional data|Fresh, stale and provisional data]] · Next: [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]]
