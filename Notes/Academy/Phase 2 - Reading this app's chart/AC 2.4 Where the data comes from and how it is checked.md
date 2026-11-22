---
tags: [academy, lesson]
lesson: data-quality
path: required
minutes: 6
source: frontend/src/academy/lessons/p2-4-data-quality.lesson
---

# 2.4 Where the data comes from and how it is checked

> **In plain words:** Free data has gaps and quirks. The app saves what it downloads, counts missing bars, and never invents a price.

Up: [[Academy Index]] · Previous: [[AC 2.3 Contract rolls and continuous charts|Contract rolls and continuous charts]] · Next: [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.4 · about the Chart tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Three kinds of source
2. The cache: download once, keep forever
3. The data check
4. Why this matters for research
5. Check yourself (3 questions)

## Step 1: Three kinds of source

| Source | Markets | Cost | Notes |
|---|---|---|---|
| Yahoo Finance | ES, NQ, YM, RTY | Free | Delayed a few minutes; limited history for short timeframes |
| Binance | BTC, ETH | Free | Every trade available; long history |
| Databento | ES, NQ, YM, RTY | Paid | Official exchange data; needs an account key (not set up) |

Deribit (options, lesson [[AC E7.1 Options gamma levels (estimates)|Options gamma levels (estimates)]]) and Binance's positioning statistics (lesson [[AC E4.1 Funding, open interest, long-short ratios and DVOL|Funding, open interest, long/short ratios and DVOL]]) are further free sources for crypto.

> [!warning] Careful
> Yahoo's data is for personal use. Do not publish or sell anything built from it.

## Step 2: The cache: download once, keep forever

Every downloaded day is saved on your computer, one file per day, in the app's data folder (`%LOCALAPPDATA%\TradingSoftware`, outside OneDrive so syncing never interferes). Asking for the same day again reads the file instead of downloading.

This has two benefits:

1. **Speed**: a 60-day chart that is already cached loads in a moment.
2. **History that would otherwise disappear**: Yahoo only offers 1-minute bars for about 30 days. Days you have loaded stay on your computer after Yahoo drops them.

Only finished bars are stored. Today's file keeps being refreshed (at most once every few minutes) until the day is over; a finished day is marked final and never downloaded again.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> The cache line under the chart: how many days came from your computer, and how many calls to the data provider were needed.

## Step 3: The data check

Free data has holes. During testing, Yahoo was missing 100 minutes of ES in the middle of 5 November 2026. The app never fills such holes with invented prices. Instead, the footer reports:

- the share of expected bars that are present (for example "99.6% of expected bars present");
- how many are missing;
- the longest gap and when it started.

"Expected" comes from the trading calendar: the app knows when each market is open, including holidays from 2026 on, so a closed market is not counted as missing data.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> The data check line. If it shows a large gap, results that depend on that period deserve suspicion.

> [!info] Yahoo's quirks, found by testing
> - **The newest bar keeps changing** for a few minutes after it first appears, so the app ignores it until it has settled.
> - **Asking for too much history** makes Yahoo silently return nothing; the app only asks for what each timeframe allows, which is why the Range menu differs per timeframe.
> - **Unannounced rolls**: Yahoo's continuous ES series switches contracts without saying when. The app detects the known jumps and marks them (lesson [[AC 2.3 Contract rolls and continuous charts|Contract rolls and continuous charts]]).
> - **Volume on the continuous series** follows whichever contract Yahoo is showing, so it can step up or down at a roll.
>
> All of these are documented as findings in the project's Obsidian vault, with the tests that check them.

## Step 4: Why this matters for research

A backtest is only as good as its data. A missing hour can hide a large move; a fake roll jump can create one. Before trusting any result, look at:

1. the **data check** for the period you tested;
2. the **continuity** line for rolls;
3. the backtest's own **warnings** (the Backtest tab repeats any data problem it found).

For order flow, Binance's daily trade files are compared with Binance's own 5-minute candles: in the project's verification all 288 bars of a test day matched exactly for both BTC and ETH.

## Check yourself

**1. Yahoo is missing 40 minutes of ES bars. What does the app do?**

- A. Fills them with the average of the neighbouring bars
- B. Leaves them missing and reports the gap in the data check
- C. Hides the whole day

> [!success]- Answer
> **B. Leaves them missing and reports the gap in the data check** Missing data is never invented. The footer shows how much is missing and where the longest gap is.

**2. Why are downloaded days saved on your computer?**

- A. To load faster and to keep history the provider later deletes
- B. Because the provider charges per download
- C. To change the prices later

> [!success]- Answer
> **A. To load faster and to keep history the provider later deletes** Yahoo keeps short-timeframe data only for weeks. The local copy keeps it, and repeated requests are instant.

**3. Which day does the app keep asking the provider for?**

- A. Every day, every time
- B. Today, until it is over; finished days are final and read from the cache
- C. Only weekends

> [!success]- Answer
> **B. Today, until it is over; finished days are final and read from the cache** A finished day is marked final and never requested again. Today is still changing, so it is refreshed (at most once every few minutes) until it ends.

---

Up: [[Academy Index]] · Previous: [[AC 2.3 Contract rolls and continuous charts|Contract rolls and continuous charts]] · Next: [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]]
