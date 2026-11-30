---
tags: [academy, lesson]
lesson: data-quality
path: required
minutes: 6
source: frontend/src/academy/lessons/p2-4-data-quality.lesson
---

# 2.4 Where the data comes from and how it is checked

> **In plain words:** Your browser downloads market data directly from Binance and Deribit, keeps a copy, counts missing bars and never invents a price.

Up: [[Academy Index]] · Previous: [[AC 2.3 Perpetuals versus expiring futures|Perpetuals versus expiring futures]] · Next: [[AC 2.5 Several charts, indicators and resizing|Several charts, indicators and resizing]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.4 · about the Chart tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Sources, fetched by your own browser
2. The cache: download once, keep in your browser
3. The data check
4. Why this matters for research
5. Check yourself (3 questions)

## Step 1: Sources, fetched by your own browser

| Source | Data | Notes |
|---|---|---|
| Binance (USD-M futures) | Candles, every individual trade, funding, open interest, long/short ratios, the list of markets | Free; complete daily files for past days, live endpoints for today |
| Deribit | Bitcoin and Ether options (gamma levels), the DVOL volatility index | Free public data |

The whole engine runs **in your browser**: when you open a chart, your browser asks Binance for the bars, and the calculations happen on your device. Nothing goes through the site's operator. The data remains under the providers' terms: for your own personal research and education (Legal → Data sources).

> [!warning] Careful
> Binance's services are not available in some countries (for example the USA). There, the market list and charts cannot load.

## Step 2: The cache: download once, keep in your browser

Every downloaded day is saved in your browser's own storage (IndexedDB), one file per day. Asking for the same day again reads the saved copy instead of downloading. That makes repeat visits fast and lowers the load on Binance.

Only finished bars are stored. Today's file keeps being refreshed (at most once every few minutes) until the day is over; a finished day is marked final and never downloaded again. **Legal → Browser storage** has a button that deletes everything this site stored, including these copies.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> The cache line under the chart: how many days came from your browser's saved copy, and how many requests to Binance were needed.

## Step 3: The data check

Even good data can have holes, for example during an exchange outage. The app never fills them with invented prices. Instead, the footer reports:

- the share of expected bars that are present;
- how many are missing;
- the longest gap and when it started.

For crypto every minute is expected (the market never closes), so any gap is real.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> The data check line. If it shows a large gap, results that depend on that period deserve suspicion.

> [!info] How the order-flow data is checked
> Footprints are built from every individual trade in Binance's daily files. In this project's verification, the totals of a whole day of Bitcoin and Ether trades (volume, aggressive buying, number of trades, open, high, low, close) matched Binance's own 5-minute candles for **all 288 bars** exactly. Live data from the faster feed groups some trades, so live bars are marked ≈.
>
> Positioning statistics needed a timing correction: Binance stamps them 5 minutes before they are published, and the app shifts them so a bar only sees values that already existed (finding F-050).

## Step 4: Why this matters for research

A backtest is only as good as its data. A missing hour can hide a large move. Before trusting any result, look at:

1. the **data check** for the period you tested;
2. the backtest's own **warnings** (the Backtest tab repeats any data problem it found);
3. the **freshness** of the newest bar (lesson [[AC 2.2 Fresh, stale and provisional data|Fresh, stale and provisional data]]).

## Check yourself

**1. Who downloads the market data when you open a chart?**

- A. The site's operator, who then sends it to you
- B. Your own browser, directly from Binance
- C. Nobody: the data is built into the site

> [!success]- Answer
> **B. Your own browser, directly from Binance** The engine runs in your browser and fetches the data itself. The site only delivers the program.

**2. Binance's data has a 40-minute gap. What does the app do?**

- A. Fills it with the average of the neighbouring bars
- B. Leaves it missing and reports the gap in the data check
- C. Hides the whole day

> [!success]- Answer
> **B. Leaves it missing and reports the gap in the data check** Missing data is never invented. The footer shows how much is missing and where the longest gap is.

**3. How do you remove all market data this site saved in your browser?**

- A. Legal → Browser storage → "Clear all data stored by this site"
- B. It is deleted every time you close the tab
- C. Only by reinstalling the browser

> [!success]- Answer
> **A. Legal → Browser storage → "Clear all data stored by this site"** The saved copies stay until you delete them; the Legal tab has a button for it (or your browser's "clear site data").

---

Up: [[Academy Index]] · Previous: [[AC 2.3 Perpetuals versus expiring futures|Perpetuals versus expiring futures]] · Next: [[AC 2.5 Several charts, indicators and resizing|Several charts, indicators and resizing]]
