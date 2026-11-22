---
tags: [academy, lesson]
lesson: sessions
path: required
minutes: 6
source: frontend/src/academy/lessons/p1-5-sessions.lesson
---

# 1.5 Trading hours and sessions

> **In plain words:** CME futures trade nearly 24 hours with a daily break; the regular session is the busiest part. Crypto never stops.

Up: [[Academy Index]] · Previous: [[AC 1.4 Timeframes|Timeframes]] · Next: [[AC 1.6 Volume|Volume]]

| | |
|---|---|
| Path | Phase 1 · Market foundations · required, in order |
| Kind | General trading knowledge |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 1.5 · about the Chart tab |
| Demonstrations | 1 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. Nearly round the clock
2. The trading day starts the evening before
3. Why the sessions behave differently
4. Crypto: no sessions at all
5. Check yourself (3 questions)

## Step 1: Nearly round the clock

CME equity futures (ES, NQ, YM, RTY) trade from **Sunday 17:00 to Friday 16:00 Chicago time**, with a one-hour break every weekday from 16:00 to 17:00. All times in this lesson are Chicago time (CT), where the exchange is.

The day is split into two sessions:

- **Regular trading hours (RTH): 08:30 to 15:00 CT**, while the US stock market is open. This is usually the busiest and most volatile part of the day.
- **Extended or overnight hours (ETH)**: everything else, from 17:00 the evening before until 08:30, plus 15:00 to 16:00.

![[fig-sessions.svg]]
*Figure: A trading day runs from 17:00 the evening before to 16:00. The regular session sits in the middle.*

On the chart, overnight bars have a faint tinted background and regular hours are plain. The footer legend explains the shading.

## Step 2: The trading day starts the evening before

Because trading restarts at 17:00, **Monday's trading day begins on Sunday evening**. This matters whenever results are grouped by day: a daily loss limit in the backtester, daily bars, VWAP that restarts each day, and the prior-day levels in lesson [[AC E5.2 Support, resistance and prior-day levels|Support, resistance and prior-day levels]].

> [!example] On the chart: Regular hours and overnight
> **In the app:** this step's *Show on the chart* button opens **ES** on **15-minute candles** and marks the last regular session (08:30 to 15:00 Chicago time), shaded, with its open and close marked and its range compared with the overnight range. A card beside the chart reads out the actual numbers.
>
> The last regular session is shaded, with its open (08:30 CT) and close (15:00 CT) marked. The card compares its range and volume with the overnight hours before it.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol ES → timeframe 15m.

> [!tip] Tip
> The time-zone menu at the top right changes how times are shown (Chicago, New York, UTC or your browser's zone). The data itself is always stored in UTC, so changing the display never changes a result.

## Step 3: Why the sessions behave differently

The regular session overlaps with the stock market, so it carries most of the volume: index funds, institutions and the news flow of the US day. The overnight session is thinner. Prices can still move a lot overnight (for example on news from Asia or Europe), but with fewer traders a single large order moves the price more.

Some practical consequences:

- **The open (08:30 CT)** often brings a burst of volume and the day's widest bars. The **opening range** (lesson [[AC E1.2 Three recipes, step by step|Three recipes, step by step]]) is built on that.
- **The close (15:00 CT)** often brings another burst, as funds trade at the closing price.
- Strategies tested on all hours mix two very different markets. The builder's "When to trade" stage can restrict a strategy to certain hours.

> [!info] Holidays, early closes and the freshness badge
> On some US holidays the exchange closes early or does not open at all (for example, Thanksgiving trading stops at noon). The app has a holiday table for 2026 and 2027 so that:
>
> - the freshness badge knows the market is shut, and does not call the data stale;
> - the data check does not count closed hours as missing bars.
>
> Before 2026 the table has no entries, so the data check may count old holidays as gaps; the footer says so when that applies. A few holiday rows come from a single source and are listed in the project's Needs Owner note for a check against the CME's own calendar.

## Step 4: Crypto: no sessions at all

Bitcoin and Ether trade every minute of every day. There is no open, no close and no weekend gap. In the app:

- A crypto "day" runs from 00:00 to 24:00 **UTC**, Binance's own convention.
- The freshness badge can say STALE for crypto on a Saturday if data stops arriving, while ES is legitimately closed.
- Annualised figures such as the Sharpe ratio use 365 days a year for crypto, 252 trading days for CME futures.

Activity still has rhythms: crypto volume tends to rise when the US and European stock markets are open, and to be thinner at weekends.

## Check yourself

**1. A trade happens on Sunday at 18:00 Chicago time. Which trading day does it belong to?**

- A. Sunday
- B. Monday
- C. The previous Friday

> [!success]- Answer
> **B. Monday** The CME trading day starts at 17:00 the evening before, so Sunday 18:00 is part of Monday's trading day.

**2. When are regular trading hours for ES?**

- A. 00:00 to 24:00 UTC
- B. 08:30 to 15:00 Chicago time
- C. 17:00 to 16:00 Chicago time

> [!success]- Answer
> **B. 08:30 to 15:00 Chicago time** 08:30 to 15:00 CT is the regular session. The whole trading day runs from 17:00 the evening before to 16:00.

**3. Why can the badge say STALE for Bitcoin on a Saturday but not for ES?**

- A. Crypto trades all weekend, so missing data is a real delay; ES is closed and its Friday close is the newest price that exists
- B. Bitcoin data is lower quality
- C. The badge ignores ES at weekends

> [!success]- Answer
> **A. Crypto trades all weekend, so missing data is a real delay; ES is closed and its Friday close is the newest price that exists** Staleness is measured from the last moment the market was open. ES is shut at weekends; Bitcoin never is.

---

Up: [[Academy Index]] · Previous: [[AC 1.4 Timeframes|Timeframes]] · Next: [[AC 1.6 Volume|Volume]]
