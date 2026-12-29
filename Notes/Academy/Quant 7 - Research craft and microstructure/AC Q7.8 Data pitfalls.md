---
tags: [academy, lesson]
lesson: q-data-pitfalls
path: quant track
minutes: 48
source: frontend/src/academy/lessons/q7-08-data-pitfalls.lesson
---

# Q7.8 Data pitfalls

> **In plain words:** Survivorship bias, look-ahead through timestamps and the known-at rule this app uses for positioning data, as-of joins, bad ticks and filtering them without peeking, and time zones.

Up: [[Academy Index]] · Previous: [[AC Q7.7 Research design and the research log|Research design and the research log]] · Next: [[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]]

| | |
|---|---|
| Path | Quant 7 · Research craft and microstructure · quant track, in order |
| Kind | General trading knowledge |
| Time | about 48 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson Q7.8 · about the Research window and Backtest window tabs |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC Q7.7 Research design and the research log|Research design and the research log]], [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]] and [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]

> [!abstract]- Words used here
> - **Open interest**: How many contracts are open right now.
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Tick**: The smallest step a price can move.
> - **Volatility**: How much the price moves, in either direction.

## What you will learn

1. Results are only as good as the data
2. Survivorship bias
3. Look-ahead through timestamps
4. Bad ticks
5. Time zones
6. Putting it together
7. Work it by hand
8. Check yourself (5 questions)

## Step 1: Results are only as good as the data

Many published strategies that fail live did not have a bad idea; they had bad data. The classic pitfalls are few and well known, and each one makes a backtest look better than reality. Lesson [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]] describes how this app checks its own data; this lesson is about the traps in any dataset you use.

## Step 2: Survivorship bias

A list of coins that trade **today** excludes the ones that died. A strategy that buys "all coins" tested on today's list never owns a coin that went to zero. The bias can be large in crypto, where many coins have faded or been delisted.

The fix is a **point-in-time universe**: at each date, the coins that were tradable on that date, including those that later died. If that is unavailable, at least know which direction the bias points: up.

> [!example] Exercise: Survivorship bias by simulation
> Write `survivor_bias(rng, n_coins, days, sigma, floor)`: simulate `n_coins` price paths of `days` daily log returns with mean 0 and standard deviation `sigma` (starting at 1). A coin "dies" if its price ever falls below `floor`. Return `(all_mean, survivor_mean)`: the average total simple return of all coins (dead ones count with their final price, kept at the moment they fell below the floor) and of the survivors only.
>
> Start from:
> ```python
> import numpy as np
>
> def survivor_bias(rng, n_coins, days, sigma, floor):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def survivor_bias(rng, n_coins, days, sigma, floor):
>     paths = np.exp(np.cumsum(rng.normal(0, sigma, (n_coins, days)), axis=1))
>     below = paths < floor
>     dead = below.any(axis=1)
>     first = np.argmax(below, axis=1)
>     final = np.where(dead, paths[np.arange(n_coins), first], paths[:, -1])
>     return float(np.mean(final - 1)), float(np.mean(final[~dead] - 1))
> ```

## Step 3: Look-ahead through timestamps

The subtlest look-ahead comes from **when a value was known**, not when it refers to:

- An exchange may publish "the open interest at 12:00" a few minutes later. Using it in the 12:00 bar is look-ahead.
- Data are often **revised** (corrected volumes, restated metrics); the history you download today is not what was visible then.
- Daily data stamped at midnight may describe the day that **ends** at that time, or the day that **starts**.

This app records for every positioning value a `known_at` time, the first moment it was public, and joins it to a bar only if it was known **strictly before** that bar closed (lesson [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]). One of its findings: a Binance metric was stamped earlier than it was actually available, so the app shifts it by five minutes.

The general tool is the **as-of join**: for each decision time, take the latest value whose `known_at` is before it.

> [!example] Exercise: An as-of join on known-at times
> Write `asof(decision_times, known_at, values)`: for each decision time, the value with the latest `known_at` **strictly before** it (`known_at` is sorted), or `nan` if none. Use `np.searchsorted` with `side="left"`.
>
> Start from:
> ```python
> import numpy as np
>
> def asof(decision_times, known_at, values):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def asof(decision_times, known_at, values):
>     idx = np.searchsorted(np.asarray(known_at), np.asarray(decision_times), side="left") - 1
>     vals = np.asarray(values, dtype=float)
>     return np.where(idx >= 0, vals[np.clip(idx, 0, None)], np.nan)
> ```

## Step 4: Bad ticks

Tick data contain errors: a trade printed at a tenth of the price, a fat-finger spike, a duplicated burst. A single bad tick can create a fake breakout, trigger a stop in a backtest, or add a huge "volatility" spike. Filters compare each price with a **robust** local reference (lesson [[AC Q2.9 Robust statistics and tail estimation|Robust statistics and tail estimation]]): flag a tick that deviates from the median of recent prices by more than $k$ times their MAD.

For a backtest, the filter must itself be **causal** if it decides anything at the time (a centred median uses future ticks). For cleaning a historical dataset before research, a centred window is acceptable, as long as the cleaned data are not then treated as what was visible live.

> [!example] Exercise: A causal bad-tick filter
> Write `flag_bad(p, w, k)`: for each index $t \ge w$, compare `p[t]` with the median `m` of the previous `w` prices (`p[t-w:t]`); flag it if $|p_t - m| > k \cdot \text{MAD}$, where MAD is the median absolute deviation of that window from `m` (use a tiny floor such as `1e-12` if MAD is 0). Return a boolean array (the first `w` entries are `False`).
>
> Start from:
> ```python
> import numpy as np
>
> def flag_bad(p, w, k):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def flag_bad(p, w, k):
>     p = np.asarray(p, dtype=float)
>     out = np.zeros(len(p), dtype=bool)
>     for t in range(w, len(p)):
>         win = p[t - w:t]
>         m = np.median(win)
>         mad = max(np.median(np.abs(win - m)), 1e-12)
>         out[t] = abs(p[t] - m) > k * mad
>     return out
> ```

## Step 5: Time zones

Store everything in UTC and convert only for display, as this app does. Mixed time zones shift data by hours, which can create look-ahead (an "8:00" value from a source in UTC+8 is midnight UTC) and break session filters twice a year when daylight saving time changes. CME sessions are defined in US Central time; crypto runs on UTC.

## Step 6: Putting it together

**Worked example.** A strategy buys coins with rising open interest. It looks excellent on a dataset of today's top 100 coins, with daily open interest stamped at 00:00.

- Survivorship: today's top 100 excludes coins that collapsed: the bias is upwards.
- Timestamps: if "00:00" is the end-of-day value of the day **before**, using it at 00:00 is fine; if it was published at 00:05, it is five minutes of look-ahead; if it describes the day **starting** at 00:00, it is a full day.
- Each fix (point-in-time universe, `known_at` join) usually lowers the result. A strategy that survives all of them is worth testing further.

## Step 7: Work it by hand

1. Why does a backtest on today's coin list overstate returns?
2. A value is published at 12:03 and refers to 12:00. Can a bar closing at 12:00 use it? A bar closing at 12:05?
3. Recent prices have median 100 and MAD 0.5. With $k = 10$, is a tick at 106 flagged?
4. A source stamps data in UTC+8 as "08:00". What time is that in UTC?

> [!info] Solutions
> 1. It excludes coins that died or were delisted, so the losers are missing.
> 2. No: it was not known before 12:00. Yes for 12:05: it was public at 12:03, strictly before the close.
> 3. $|106 - 100| = 6 > 10 \times 0.5 = 5$: yes.
> 4. 00:00 UTC.

## Check yourself

**1. Survivorship bias makes backtests look:**

- A. Better than reality
- B. Worse than reality
- C. Unchanged

> [!success]- Answer
> **A. Better than reality** The losers are missing.

**2. What does `known_at` record?**

- A. The time the value refers to
- B. The first moment the value was public
- C. When the data were downloaded

> [!success]- Answer
> **B. The first moment the value was public** Join on it, strictly before the bar close.

**3. Why can a centred median filter be a problem in a backtest?**

- A. It is too slow
- B. It uses future ticks, which were not visible at the time
- C. It misses spikes

> [!success]- Answer
> **B. It uses future ticks, which were not visible at the time** Use a trailing window for decisions.

**4. An as-of join takes, for each decision time:**

- A. The latest value known strictly before that time
- B. The nearest value in either direction
- C. The average of all values

> [!success]- Answer
> **A. The latest value known strictly before that time** Never a value published later.

**5. Why store timestamps in UTC?**

- A. It is shorter
- B. To avoid shifts and look-ahead from mixed time zones and daylight saving changes
- C. Exchanges require it

> [!success]- Answer
> **B. To avoid shifts and look-ahead from mixed time zones and daylight saving changes** Convert only for display.

---

Up: [[Academy Index]] · Previous: [[AC Q7.7 Research design and the research log|Research design and the research log]] · Next: [[AC Q7.9 Capacity, crowding and alpha decay|Capacity, crowding and alpha decay]]
