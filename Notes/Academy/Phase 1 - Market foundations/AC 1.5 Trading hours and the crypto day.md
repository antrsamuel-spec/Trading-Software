---
tags: [academy, lesson]
lesson: sessions
path: required
minutes: 6
source: frontend/src/academy/lessons/p1-5-sessions.lesson
---

# 1.5 Trading hours and the crypto day

> **In plain words:** Crypto never closes, but activity still has a daily rhythm. Learn how the app defines a day, and how sessions work on traditional markets.

Up: [[Academy Index]] · Previous: [[AC 1.4 Timeframes|Timeframes]] · Next: [[AC 1.6 Volume|Volume]]

| | |
|---|---|
| Path | Phase 1 · Market foundations · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 1.5 · about the Chart window tab |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. A market that never closes
2. Activity still has a rhythm
3. What the freshness badge does for 24/7 markets
4. Check yourself (3 questions)

## Step 1: A market that never closes

Crypto perpetuals trade **every minute of every day**: no opening bell, no close, no weekends, no holidays. On the chart there are no gaps between days, and the price at Saturday 03:00 is as real as any other.

Because there is no natural break, the app needs a convention for "a day". It uses Binance's own: a crypto day runs from **00:00 to 24:00 UTC**. That definition matters whenever results are grouped by day: daily bars, VWAP that restarts each day (lesson [[AC 5.7 VWAP, the average price paid|VWAP, the average price paid]]), prior-day levels (lesson [[AC 5.2 Support, resistance and prior-day levels|Support, resistance and prior-day levels]]), the daily loss limit in the backtester and the opening range (lesson [[AC 6.5 Three recipes, step by step|Three recipes, step by step]]).

> [!example] On the chart: A crypto trading day
> **In the app:** this step's *Show on the chart* button opens **BTC** on **15-minute candles** and marks the last full UTC day, shaded, with its range, and the busiest and quietest hours of the day in the data loaded (for CME futures: the regular session against the overnight hours). A card beside the chart reads out the actual numbers.
>
> The last full UTC day is shaded. The card gives its range and the busiest and quietest hours of the day in the data loaded.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 15m.

> [!tip] Tip
> The time-zone button at the top right changes how times are shown. It starts on your computer's own zone; press it and type a city, such as Berlin, to pick another. The data is always stored in UTC, so changing the display never changes a result. For crypto, UTC is the most natural choice because days start at 00:00 UTC.

## Step 2: Activity still has a rhythm

Even without sessions, crypto activity follows the world's working hours:

- Volume and volatility tend to rise when the **US and European** stock markets are open, especially around 13:30–16:00 UTC when both overlap.
- Asian hours and **weekends** are usually quieter, and thin markets can move further on less trading.
- Scheduled **economic news** (US inflation figures, interest-rate decisions) moves crypto too.

A strategy tested on all hours mixes busy and quiet periods. The builder's **When to trade** stage can restrict a strategy to certain hours (Hour of day, in UTC for crypto), and the signal lab shows a signal's effect **by hour of day** (lesson [[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]).

> [!info] Sessions on traditional futures
> Exchanges such as the CME in Chicago do close. US stock-index futures trade from Sunday 17:00 to Friday 16:00 Chicago time with a one-hour break every weekday, and the day splits into **regular trading hours** (08:30–15:00, when the stock market is open and most volume trades) and the thinner **overnight** session. Their trading day starts the evening before, so Monday begins on Sunday evening.
>
> Binance's contracts on shares, gold and oil never close, but the exchange behind them does. The chart shades that time, and what happens in it is a subject of its own: [[AC E4.2 Nights, weekends and the opening|Nights, weekends and the opening]].
>
> Those rules shaped the earlier, futures-and-crypto version of this app (session shading, holiday calendar). The crypto-only version keeps the code but has no use for it: every crypto bar belongs to one continuous 24/7 market.

## Step 3: What the freshness badge does for 24/7 markets

Because crypto never closes, "behind the market" simply means behind the clock: if the newest bar is more than 60 minutes old, the badge turns **STALE**, any day of the week (lesson [[AC 2.2 Fresh, stale and provisional data|Fresh, stale and provisional data]]).

## Check yourself

**1. When does a crypto day start in this app?**

- A. At midnight in your own time zone
- B. At 00:00 UTC, Binance's convention
- C. At 17:00 Chicago time

> [!success]- Answer
> **B. At 00:00 UTC, Binance's convention** Binance defines days in UTC; the app follows it for daily bars, VWAP, prior-day levels and limits.

**2. Why can a 24/7 market still have quiet and busy hours?**

- A. People trade when they are awake and working; activity follows US, European and Asian hours
- B. Binance slows trading at night
- C. Crypto closes for a few hours each day

> [!success]- Answer
> **A. People trade when they are awake and working; activity follows US, European and Asian hours** There is no exchange schedule, but traders' habits create a clear daily pattern of volume and volatility.

**3. The newest Bitcoin bar is 90 minutes old on a Sunday. What does the badge show?**

- A. FRESH, because it is the weekend
- B. STALE, because crypto trades all weekend and data that old is behind the market
- C. UNKNOWN

> [!success]- Answer
> **B. STALE, because crypto trades all weekend and data that old is behind the market** Crypto never closes, so data more than 60 minutes old is stale on any day.

---

Up: [[Academy Index]] · Previous: [[AC 1.4 Timeframes|Timeframes]] · Next: [[AC 1.6 Volume|Volume]]
