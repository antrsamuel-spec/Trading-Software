---
tags: [academy, lesson]
lesson: freshness
path: required
minutes: 6
source: frontend/src/academy/lessons/p2-2-freshness.lesson
---

# 2.2 Fresh, stale and provisional data

> **In plain words:** The freshness badge tells you how far behind the market the chart is. Provisional bars keep long timeframes current without pretending.

Up: [[Academy Index]] · Previous: [[AC 2.1 The chart screen, piece by piece|The chart screen, piece by piece]] · Next: [[AC 2.3 Contract rolls and continuous charts|Contract rolls and continuous charts]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.2 · about the Chart tab |
| Demonstrations | 1 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. The 60-minute rule
2. Behind the market, not behind the clock
3. Provisional bars
4. Footprints have their own badge
5. Check yourself (3 questions)

## Step 1: The 60-minute rule

Old prices shown as if they were current can mislead you badly. So the app follows one strict rule: **data more than 60 minutes behind the market must carry a visible warning.**

The badge at the right of the chart's toolbar always shows:

- **FRESH** (green) or **STALE** (red);
- **data as of**: the time of the newest price on screen;
- **staleness**: how many minutes behind the market that is;
- whether the market is **open or closed** right now.

When the data is stale, a banner across the chart says so as well.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> This is the badge. Hover over it to read the full message, including the reference time it measured against.

## Step 2: Behind the market, not behind the clock

On a Sunday morning, Friday's closing price is the newest ES price that exists, because the market is closed. It would be wrong to call it "two days old". So staleness is measured from **the last moment the market was open**, not from the current time:

- **Market open**: staleness = now minus the time of the newest bar.
- **Market closed**: staleness = the market's last open moment minus the time of the newest bar.

Holidays and the daily break are handled the same way, using the trading calendar.

> [!info] What the badge does when something breaks
> - **UNKNOWN** (red): the page cannot reach the app's own server, so it cannot know how old the data is. It says so rather than quietly keeping old prices on screen.
> - **NO DATA**: nothing could be loaded for this selection; the banner gives the reason (for example, Yahoo returned nothing for a holiday).
> - The badge re-checks every 30 seconds without re-downloading, and the chart reloads every minute. If the newest price stops changing (for instance, Yahoo stops updating), the staleness keeps growing until the badge turns red.
>
> Yahoo's free data typically arrives a few minutes late and its newest bar keeps changing for a while, so the app ignores a bar until it has settled. Freshness of a few minutes is therefore normal for ES; for BTC and ETH from Binance it is usually under a minute.

## Step 3: Provisional bars

Long timeframes create a problem. At 10:50, the newest **finished** 1-hour bar is the 09:00 bar, which ended at 10:00. Showing only finished bars, the chart would look 50 minutes old even though fresher prices exist.

So the app draws the hour still in progress as a **provisional** bar:

- it is built from the finished **5-minute** bars inside that hour so far;
- it is drawn **faded**, and the readout says PROVISIONAL when you hover it;
- it becomes a normal candle once the hour is over.

> [!example] On the chart: The provisional bar
> **In the app:** this step's *Show on the chart* button opens **ES** on **1-hour candles** and marks the bar still forming (faded), if there is one, and when it will be complete. A card beside the chart reads out the actual numbers.
>
> If the current hour is in progress (during trading hours), the faded candle at the right edge is provisional. The card says when it will be complete. If the market is closed, it explains why there is none.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol ES → timeframe 1h.

> [!warning] Careful
> Provisional bars are for looking only. A backtest never uses them, because their close is not known yet. Using a bar that has not finished is one of the classic ways a backtest cheats (lesson [[AC 5.1 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]).

## Step 4: Footprints have their own badge

The footprint panel shows its own freshness badge (next to the Load button), because its data comes from a different feed: Binance's individual trades. A past day is complete history and the badge says so; the live mode is measured like the candles.

## Check yourself

**1. It is Sunday 10:00. The newest ES bar is Friday's 15:55 bar. What does the badge show?**

- A. FRESH, because the market has been closed since Friday 16:00 and nothing newer exists
- B. STALE, because the data is two days old
- C. UNKNOWN

> [!success]- Answer
> **A. FRESH, because the market has been closed since Friday 16:00 and nothing newer exists** Staleness is measured from the last moment the market was open. Friday's last bar is a few minutes before that moment, so it is fresh.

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

Up: [[Academy Index]] · Previous: [[AC 2.1 The chart screen, piece by piece|The chart screen, piece by piece]] · Next: [[AC 2.3 Contract rolls and continuous charts|Contract rolls and continuous charts]]
