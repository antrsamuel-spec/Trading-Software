---
tags: [academy, lesson]
lesson: rolls
path: required
minutes: 7
source: frontend/src/academy/lessons/p2-3-rolls.lesson
---

# 2.3 Contract rolls and continuous charts

> **In plain words:** Futures expire every three months. Gluing contracts together creates fake jumps unless the history is adjusted. Learn to spot and handle them.

Up: [[Academy Index]] · Previous: [[AC 2.2 Fresh, stale and provisional data|Fresh, stale and provisional data]] · Next: [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.3 · about the Chart and Backtest tabs |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Why futures charts have seams
2. The fake jump
3. Two ways the app handles it
4. Rolls in your own research
5. Check yourself (3 questions)

## Step 1: Why futures charts have seams

Each ES contract expires. The exchange lists one for March, June, September and December, and almost all trading happens in the one closest to expiry, the **front month**.

Shortly before expiry, traders move to the next contract. That switch is called a **roll**. For ES the exchange's rule is the **Monday before the third Friday** of the expiry month (for example, 14 December 2026).

A long chart of "ES" is therefore several contracts glued together, one after another.

## Step 2: The fake jump

The next contract usually trades at a slightly different price from the expiring one, mostly because of interest rates and dividends until expiry. For ES the gap is often tens of points.

If you simply glue the two price histories together, the chart shows a sudden jump at the roll **that never happened to anyone holding a contract**. A backtest would treat it as a real move and book a profit or loss nobody could have made.

![[fig-rolls.svg]]
*Figure: Glued without adjusting, the chart shows a move nobody experienced. Shifting the older prices removes it.*

## Step 3: Two ways the app handles it

**Back-adjusting.** All older prices are shifted by the difference at each roll, so the glued line has no jump. Moves and profits are correct; the oldest price **levels** are not the prices that actually traded. The sources "Yahoo contracts (back-adjusted)" and "Databento (back-adjusted)" do this, and draw an orange arrow at each roll with the adjustment.

**Marking.** Yahoo's default ES series ("Yahoo continuous (unadjusted)") is already glued by Yahoo without adjustment, and Yahoo does not publish when it switched. The app finds known jumps and puts an orange arrow above them saying "NOT a real move".

> [!example] On the chart: A contract roll
> **In the app:** this step's *Show on the chart* button opens **ES** on **daily candles** (365 days of history) and marks the most recent roll on the chart, centred, with the price jump the roll caused or the adjustment applied. A card beside the chart reads out the actual numbers.
>
> A year of daily ES bars. The most recent roll is centred and highlighted, with the arrow and the size of the jump or adjustment.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol ES → timeframe 1D.

> [!info] Which source to use for what
> | Source | Cost | Rolls | Best for |
> |---|---|---|---|
> | Yahoo continuous (unadjusted) | Free | Jumps left in, known ones marked | Looking at recent price levels |
> | Yahoo contracts (back-adjusted) | Free | Adjusted properly by the app | Backtests over a roll, if Yahoo still lists the contracts |
> | Databento (back-adjusted) | Paid | Adjusted, deep history | Long, exact futures research |
>
> Yahoo only lists contracts that are still trading or recently expired, so the back-adjusted Yahoo source cannot reach far back. For long ES backtests, the honest choice is either to stay within one contract's life or to pay for deeper data.
>
> The footer's **continuity** line always tells you which situation you are in.

> [!warning] Careful
> A backtest on the unadjusted series that spans a roll can show a large false profit or loss on the roll day. The Backtest tab warns when this applies. Crypto perpetuals never roll, so BTC and ETH have no seams at all.

## Step 4: Rolls in your own research

- When comparing a level from months ago (a "support" level, say) with today's price on a back-adjusted chart, remember the old level has been shifted.
- Percentage changes across a roll on an adjusted chart are slightly off, because the adjustment adds points, not percent. For short-term research this is negligible.
- Volume drops in the expiring contract and rises in the new one around the roll; on a continuous chart that can look like a volume change that is really just traders moving.

## Check yourself

**1. Why does an unadjusted continuous chart show a jump at a roll?**

- A. The new contract trades at a different price, and gluing the two series together creates a move nobody experienced
- B. Because of a crash on that day
- C. Because the exchange closes for a day

> [!success]- Answer
> **A. The new contract trades at a different price, and gluing the two series together creates a move nobody experienced** The jump is the price difference between two contracts, not a real move in any one contract.

**2. What does back-adjusting do?**

- A. Deletes the days around the roll
- B. Shifts all older prices by the difference at each roll, so there is no fake jump
- C. Averages the two contracts

> [!success]- Answer
> **B. Shifts all older prices by the difference at each roll, so there is no fake jump** The whole older history moves up or down by the roll gap. Moves are kept correct; old price levels are shifted.

**3. Which market in this app never rolls?**

- A. ES
- B. NQ
- C. BTC

> [!success]- Answer
> **C. BTC** Binance's BTC perpetual never expires, so there is nothing to roll. A funding payment keeps it near the coin's price instead.

---

Up: [[Academy Index]] · Previous: [[AC 2.2 Fresh, stale and provisional data|Fresh, stale and provisional data]] · Next: [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]]
