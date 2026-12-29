---
tags: [academy, lesson]
lesson: freshness
path: required
minutes: 6
source: frontend/src/academy/lessons/p2-2-freshness.lesson
---

# 2.2 Fresh, stale and provisional data

> **In plain words:** The freshness badge tells you how far behind the market the chart is. Provisional bars keep long timeframes current without pretending.

Up: [[Academy Index]] · Previous: [[AC 2.1 The chart screen, piece by piece|The chart screen, piece by piece]] · Next: [[AC 2.3 Perpetuals versus expiring futures|Perpetuals versus expiring futures]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.2 · about the Chart window tab |
| Demonstrations | 1 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. The 60-minute rule
2. Behind the market, not behind the clock
3. Provisional bars
4. Footprints also count their trades
5. Check yourself (3 questions)

## Step 1: The 60-minute rule

Old prices shown as if they were current can mislead you badly. So the app follows one strict rule: **data more than 60 minutes behind the market must carry a visible warning.**

The badge at the bottom of a chart's window always shows the data's age. Pointed at, it shows in full:

- **FRESH** (green) or **STALE** (red);
- **data as of**: the time of the newest price on screen;
- **staleness**: how many minutes behind the market that is;
- whether the market is **open or closed** right now.

When the data is stale, a banner across the chart says so as well.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> This is the badge. Hover over it to read the full message, including the reference time it measured against.

## Step 2: Behind the market, not behind the clock

Crypto never closes, so for crypto "behind the market" simply means behind the clock. The rule is written for any market, though, including ones that close: there, staleness is measured from **the last moment the market was open**:

- **Market open**: staleness = now minus the time of the newest bar.
- **Market closed**: staleness = the market's last open moment minus the time of the newest bar.

Holidays and the daily break are handled the same way, using the trading calendar.

> [!info] What the badge does when something breaks
> - **UNKNOWN** (red): the page cannot reach the app's own server, so it cannot know how old the data is. It says so rather than quietly keeping old prices on screen.
> - **NO DATA**: nothing could be loaded for this selection; the banner gives the reason (for example, Binance could not be reached).
> - The badge re-checks every 30 seconds without re-downloading, and the chart reloads every minute. If the newest price stops changing (for instance, the connection to Binance drops), the staleness keeps growing until the badge turns red.
>
> Binance publishes each bar as soon as it closes, so freshness for crypto is usually under a minute or two.

## Step 3: Provisional bars

This section describes the chart with **Live** switched off. With it on, the newest candle comes straight from Binance ([[AC 2.6 Live candles and the orderbook|Live candles and the orderbook]]).

Long timeframes create a problem. At 10:50, the newest **finished** 1-hour bar is the 09:00 bar, which ended at 10:00. Showing only finished bars, the chart would look 50 minutes old even though fresher prices exist.

So the app draws the hour still in progress as a **provisional** bar:

- it is built from the finished **5-minute** bars inside that hour so far;
- it is drawn **faded**, and the readout says PROVISIONAL when you hover it;
- it becomes a normal candle once the hour is over.

> [!example] On the chart: The provisional bar
> **In the app:** this step's *Show on the chart* button opens **BTC** on **1-hour candles** and marks the bar still forming (faded), if there is one, and when it will be complete. A card beside the chart reads out the actual numbers.
>
> If the current hour is in progress (during trading hours), the faded candle at the right edge is provisional. The card says when it will be complete. If the market is closed, it explains why there is none.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 1h.

> [!warning] Careful
> Provisional bars are for looking only. A backtest never uses them, because their close is not known yet. Using a bar that has not finished is one of the classic ways a backtest cheats (lesson [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]).

## Step 4: Footprints also count their trades

A footprint chart shows the freshness of its candles like every other chart. Its rows come from a second feed, Binance's individual trades. The line under the chart says how many trades are counted, since when, and whether they arrive live.

## Check yourself

**1. It is Sunday 10:00 UTC. The newest Bitcoin bar is from 07:00 UTC. What does the badge show?**

- A. FRESH, because it is the weekend
- B. STALE, because crypto trades all weekend and three hours is far over the 60-minute limit
- C. UNKNOWN

> [!success]- Answer
> **B. STALE, because crypto trades all weekend and three hours is far over the 60-minute limit** Crypto never closes, so staleness is measured against the clock: the data is three hours behind the market.

**2. What is a provisional bar built from?**

- A. A guess of where the price will close
- B. The finished 5-minute bars inside the period so far
- C. Yesterday's bar at the same time

> [!success]- Answer
> **B. The finished 5-minute bars inside the period so far** It is the combination of the 5-minute bars that have already finished in the current period, drawn faded until the period ends.

**3. Why can't a backtest use the provisional bar?**

- A. It has no volume
- B. Its close is not known yet, so trading on it would use information from the future
- C. It is in a different time zone

> [!success]- Answer
> **B. Its close is not known yet, so trading on it would use information from the future** Until the period ends, the bar keeps changing. A test that traded on it would know prices that did not exist at the time.

---

Up: [[Academy Index]] · Previous: [[AC 2.1 The chart screen, piece by piece|The chart screen, piece by piece]] · Next: [[AC 2.3 Perpetuals versus expiring futures|Perpetuals versus expiring futures]]
