---
tags: [academy, lesson]
lesson: footprint-app
path: required
minutes: 6
source: frontend/src/academy/lessons/p3-6-footprint-app.lesson
---

# 3.6 Using the footprint tool

> **In plain words:** Past days versus live data, row size, the 24-hour history, and footprints for every coin.

Up: [[Academy Index]] · Previous: [[AC 3.5 Point of control and volume at price|Point of control and volume at price]] · Next: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | A tool of this app |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.6 · about the Chart tab |
| Demonstrations | 0 on the chart, 4 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Opening footprints
2. Past day or live
3. 24 hours of live footprints
4. Row size
5. Footprints in backtests
6. Check yourself (3 questions)

## Step 1: Opening footprints

On the Chart tab, set **Chart** to **Footprint**. The candle chart is replaced by footprint candles in the same style, with delta and cumulative delta panes below. Footprints work for every coin on timeframes from 1 minute to 4 hours.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> Switch between Candles and Footprint here. Footprints need intraday bars, so a daily selection moves to 4h.

## Step 2: Past day or live

The **Data** menu chooses between two sources of trades:

| | Past day (exact, fast) | Live (approximate) |
|---|---|---|
| Source | Binance's complete daily file of every trade | Binance's free live trade feed |
| Accuracy | Exact: verified against Binance's own 5-minute bars | A few trades can land in the neighbouring bar (marked ≈, dashed outline) |
| When | Any day up to yesterday (published the next morning UTC) | The last 5 minutes to 24 hours |
| First load | One 15–30 MB download per day, then instant | The newest 30 minutes at once, older hours in the background |

For a past day you choose the **Day (UTC)**, the starting hour and how many hours to show.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> Choose Past day or Live here. Past days are exact; live is current but approximate.

## Step 3: 24 hours of live footprints

In live mode, **Last** goes up to 24 hours. Binance's live feed is slow to page through, so the app shows the newest 30 minutes straight away and loads older hours **in the background**, one hour at a time. A progress line shows how many hours are ready and roughly how long the rest will take; the chart fills in by itself.

Each hour is downloaded only once and saved, so the next visit is fast. On a calm day a full first-time 24 hours takes roughly 25 to 40 minutes; busy days take longer.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> Press Load to fetch the chosen window. The badge next to it shows how fresh the footprint data is.

## Step 4: Row size

**Row size** is the price step of one row. Smaller rows show more detail, larger rows are easier to read. It changes the POC and imbalances but not the totals (lesson [[AC 3.2 Reading a footprint chart|Reading a footprint chart]]).

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab and outlines the part described here.
>
> Row size: the price range each row covers. Try doubling it and compare.

> [!info] Why footprints are free here
> A footprint needs every individual trade with its aggressor side. Binance publishes that for every one of its perpetuals, for free, so order flow can be learned and tested here without paying. For classic exchange futures the same data is sold by data vendors. Your browser downloads and processes the trades: a busy past day of Bitcoin is a 15–30 MB file, so small coins load much faster.
>
> The methods carry over to any market: how to read a footprint, what delta and imbalances mean, how to test an order-flow rule honestly. The behaviour of one market does not automatically carry over to another, so a pattern found on Bitcoin is a hypothesis for other coins.

## Step 5: Footprints in backtests

Order-flow strategies in the Backtest tab use the same calculations as the chart, from **whole past days only** (today's exact file does not exist until tomorrow), up to 14 days per test because every trade is loaded. The first test of a day downloads it; after that it is saved.

## Check yourself

**1. You want exact footprints for the day before yesterday. Which mode do you choose?**

- A. Past day: it uses Binance's complete daily trade file
- B. Live: it is always exact
- C. Neither: past days are not available

> [!success]- Answer
> **A. Past day: it uses Binance's complete daily trade file** Past days come from complete daily files and are exact. Live data is approximate.

**2. You ask for 24 hours of live footprints. What happens first?**

- A. Nothing appears until all 24 hours are loaded
- B. The newest 30 minutes appear at once; older hours fill in in the background
- C. The app switches to past-day mode

> [!success]- Answer
> **B. The newest 30 minutes appear at once; older hours fill in in the background** The app answers quickly with recent data and keeps loading older hours, showing progress, until the window is complete.

**3. Why can this app show footprints for every coin?**

- A. It estimates them from candles
- B. Binance publishes every individual trade, with its aggressor side, for free
- C. Footprints only work at weekends

> [!success]- Answer
> **B. Binance publishes every individual trade, with its aggressor side, for free** Footprints need every trade and who was aggressive. Binance's free trade files and live feed provide exactly that for all its perpetuals.

---

Up: [[Academy Index]] · Previous: [[AC 3.5 Point of control and volume at price|Point of control and volume at price]] · Next: [[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]
