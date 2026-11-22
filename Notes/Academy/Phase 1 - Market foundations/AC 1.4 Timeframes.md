---
tags: [academy, lesson]
lesson: timeframes
path: required
minutes: 6
source: frontend/src/academy/lessons/p1-4-timeframes.lesson
---

# 1.4 Timeframes

> **In plain words:** The same market at different zoom levels, from 1-minute to daily candles, and how the app builds the longer ones.

Up: [[Academy Index]] · Previous: [[AC 1.3 Reading a candlestick|Reading a candlestick]] · Next: [[AC 1.5 Trading hours and sessions|Trading hours and sessions]]

| | |
|---|---|
| Path | Phase 1 · Market foundations · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 1.4 · about the Chart tab |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. One market, many zoom levels
2. What each timeframe is good for
3. How far back you can look
4. The bar that is still forming
5. Check yourself (3 questions)

## Step 1: One market, many zoom levels

A **timeframe** is how much time each candle covers. The Chart tab offers 1m, 5m, 15m, 30m, 1h, 2h, 4h and 1D (one trading day) using the buttons in the toolbar.

Longer candles are built from shorter ones. A 1-hour candle is exactly the combination of the twelve 5-minute candles inside that hour:

- its **open** is the first 5-minute candle's open,
- its **high** is the highest of the twelve highs,
- its **low** is the lowest of the twelve lows,
- its **close** is the last 5-minute candle's close,
- its **volume** is the sum of the twelve volumes.

![[fig-timeframes.svg]]
*Figure: The path inside the hour disappears; only its four extreme points remain.*

> [!example] On the chart: An hour inside 5-minute bars
> **In the app:** this step's *Show on the chart* button opens **ES** on **5-minute candles** and marks the last complete hour, shaded, with that hour's open, high, low and close: exactly what one 1-hour candle would show. A card beside the chart reads out the actual numbers.
>
> The last complete hour is shaded on 5-minute candles. The card lists the four numbers a single 1-hour candle would show for it. Then switch to 1h with the timeframe buttons and find the same hour.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol ES → timeframe 5m.

## Step 2: What each timeframe is good for

| Timeframe | Typical use |
|---|---|
| 1m, 5m | Detail of the session: entries, order flow, the open |
| 15m, 30m | Intraday swings and the shape of a session |
| 1h, 2h, 4h | Several days at once; most research in this app |
| 1D | Months of trend and volatility; overnight and weekend gaps |

Shorter timeframes show more detail, but most of that detail is noise and every trade pays the same costs, which become large relative to small moves (lesson [[AC 4.2 Trading costs|Trading costs]]). Longer timeframes have fewer bars and therefore fewer trades to judge a strategy on (lesson [[AC 5.5 The statistics you need|The statistics you need]]).

> [!tip] Tip
> A common routine: look at a longer timeframe to see the bigger picture (is the market trending or in a range?), then a shorter one for detail. The builder can do the same thing in a rule, for example with a long moving average as a trend filter.

## Step 3: How far back you can look

Free data has limits. Yahoo Finance, the default source for ES, NQ, YM and RTY, keeps 1-minute data for about 30 days and 5-minute data for about 60 days, but hourly data for about two years. So the **Range** menu offers different choices per timeframe:

| Timeframe | Range offered |
|---|---|
| 1m | up to 29 days |
| 5m, 15m | up to 59 days |
| 30m | up to 58 days |
| 1h, 2h | up to about 2 years |
| 4h, 1D | up to 720 days |

Crypto data from Binance goes back much further, which is one reason crypto is useful for research.

> [!info] How the app builds 30m, 2h, 4h and daily bars
> Not every timeframe is downloaded directly. The app builds some itself from shorter bars it already has (a technique called **resampling**):
>
> - 30-minute bars from 15-minute bars;
> - 2-hour, 4-hour and daily bars from 1-hour bars.
>
> For CME futures the buckets are **aligned to the session**: a 4-hour bar starts at the session open (17:00 Chicago time), not at midnight. A derived bar is only published once every shorter bar inside it has finished, so a backtest never sees a half-built bar.
>
> A daily bar covers one **trading day**, which for CME starts the evening before (lesson [[AC 1.5 Trading hours and sessions|Trading hours and sessions]]). That is why the chart's readout shows "Trade date" for daily bars rather than a clock time.

## Step 4: The bar that is still forming

The newest candle on a long timeframe is often unfinished: at 10:20 the 10:00 hourly candle still has 40 minutes to go. The app draws it **faded** and calls it **provisional** (lesson [[AC 2.2 Fresh, stale and provisional data|Fresh, stale and provisional data]]). It is shown so the chart is not an hour behind, but it is never used in a backtest, because its close is not known yet.

## Check yourself

**1. Twelve 5-minute candles have opens from 100 to 110, highs up to 115, lows down to 98; the first opens at 101 and the last closes at 109. What is the 1-hour candle?**

- A. O 100, H 110, L 98, C 109
- B. O 101, H 115, L 98, C 109
- C. O 101, H 115, L 100, C 110

> [!success]- Answer
> **B. O 101, H 115, L 98, C 109** Open = the first candle's open (101), high = the highest high (115), low = the lowest low (98), close = the last candle's close (109).

**2. Why does the Range menu offer fewer days for 1-minute bars than for hourly bars?**

- A. Hourly bars are more accurate
- B. The free data source keeps short-timeframe history for a limited time only
- C. The app is slow with many bars

> [!success]- Answer
> **B. The free data source keeps short-timeframe history for a limited time only** Yahoo keeps 1-minute data for about 30 days but hourly data for about two years, so the menu only offers ranges the source can deliver.

**3. Why does a backtest never use the faded provisional candle?**

- A. Its close is not known yet: using it would let the test see a price that does not exist yet
- B. Because it is drawn in a different colour
- C. Because it has no volume

> [!success]- Answer
> **A. Its close is not known yet: using it would let the test see a price that does not exist yet** A forming candle changes until its period ends. Trading on it would be a form of look-ahead.

---

Up: [[Academy Index]] · Previous: [[AC 1.3 Reading a candlestick|Reading a candlestick]] · Next: [[AC 1.5 Trading hours and sessions|Trading hours and sessions]]
