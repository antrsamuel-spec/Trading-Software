---
tags: [academy, lesson]
lesson: orderflow-strategies
path: required
minutes: 7
source: frontend/src/academy/lessons/p6-12-orderflow-strategies.lesson
---

# 6.12 Order-flow strategies and their limits

> **In plain words:** The three example order-flow strategies, the order-flow columns any strategy can use, and why tests use whole past days only.

Up: [[Academy Index]] · Previous: [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]] · Next: [[AC 6.13 Combining strategies|Combining strategies]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.12 · about the Backtest window and Builder window tabs |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.15 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]] and [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]]

> [!abstract]- Words used here
> - **Absorption**: Waiting orders take in heavy aggressive trading, and the price does not move on.
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Imbalance**: One side is much bigger than the other. In a footprint: at least 3 times.
> - **Open interest**: How many contracts are open right now.
> - **Point of control (POC)**: The price row where the most was traded.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Strategies that see who was pushing
2. The order-flow columns
3. Why whole past days only
4. Why gamma levels are not backtested
5. Check yourself (3 questions)

## Step 1: Strategies that see who was pushing

Most strategies only see prices. In this app, strategies can also see **order flow** for every coin: in every bar, how much was bought by aggressive buyers and sold by aggressive sellers, the delta, and the stacked imbalances (Phase 3).

The Backtest window includes three examples, all clearly marked as examples:

| Example | Rule | Holds |
|---|---|---|
| **Stacked imbalance** | A buy stack of at least N rows → long; a sell stack → short (lesson [[AC 3.10 Imbalances and stacked imbalances\|Imbalances and stacked imbalances]]) | A set number of bars |
| **Delta divergence** | New high made with negative delta → short; new low with positive delta → long (lesson [[AC 3.9 Delta and cumulative delta\|Delta and cumulative delta]]) | A set number of bars |
| **Delta momentum** | Clearly more aggressive buying than selling over the last few bars → long; the opposite → short | A set number of bars |

Stops and targets from the risk step can be added to any of them.

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> Choose one of the order-flow examples here. When one is selected, the market step switches to whole past days, up to 14.

## Step 2: The order-flow columns

In the builder, the **Order flow** group offers the same information as indicators, for example:

- **Aggressive buy volume** and **Aggressive sell volume**;
- **Delta (aggressive buys - sells)**, **Delta as % of volume**, **Cumulative delta (daily)**;
- **Net aggressive share of volume over N bars** (from −1 to +1);
- **Stacked buy imbalances** and **Stacked sell imbalances** (the longest imbalance runs in the bar);
- **Point of control (busiest price)** and **Close minus point of control**;
- **Heavy absorption** at the bar's low or high, as on the footprint chart ([[AC 3.14 Heavy absorption, and how to judge it|Heavy absorption, and how to judge it]]): how many times the usual volume was absorbed, 0 when the price gave way. A rule like "low is at or above 2.5" finds the bars the chart marks. The chart's automatic row size can differ from the strategy's fixed one, and then so can the marks.

So you can write your own rules, such as "Delta as % of volume is above 30 AND Close crosses above High, 1 bar ago".

## Step 3: Why whole past days only

The tests use Binance's **complete daily files** of every trade, the same exact source as past-day footprints. A day's file is published one or two mornings later (UTC), so **today is never included**. Live data is approximate and could mix trades into neighbouring bars, which would make a test look slightly different from what was really knowable.

A test can cover **up to 14 days**, because every individual trade is loaded and turned into bars. The first time a day is used it downloads (about a minute); after that it is saved.

> [!warning] Careful
> Fourteen days of 5-minute bars is about 4,000 bars, but often only a few dozen trades. That is a small sample (lesson [[AC 6.9 The statistics you need|The statistics you need]]). Treat order-flow results as a first look and check them on another two weeks before believing them.

## Step 4: Why gamma levels are not backtested

Gamma levels (lesson [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]]) use options open interest. Deribit's free data has no history of it, so testing past gamma levels would mean using today's numbers for the past: look-ahead. The app records an options snapshot every hour while it runs, so a few months from now there will be honest history to test against.

> [!info] What tends to happen with simple order-flow rules
> Order flow is informative about the **very short term**. Much of that information is already reflected in the price by the next bar, and what remains is often smaller than costs, especially with percentage fees on crypto. Simple rules therefore usually fail after costs. More promising uses:
>
> - as a **filter** on another idea (only take breakouts with aggressive volume behind them);
> - on **slightly longer horizons**, where costs matter less;
> - combined with **context**, such as positioning data (lesson [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]]).
>
> The signal lab (lesson [[AC 6.2 Signal research - does this number predict anything|Signal research: does this number predict anything?]]) can test any order-flow indicator for predictive value in a minute, before you build anything.

## Check yourself

**1. Why are order-flow backtests limited to whole past days?**

- A. Only complete daily trade files are exact, and today's file does not exist until tomorrow
- B. Because order flow changes at midnight
- C. Because Binance deletes older trades

> [!success]- Answer
> **A. Only complete daily trade files are exact, and today's file does not exist until tomorrow** Past days come from complete, exact files. Live data is approximate, so tests stick to what is exact.

**2. What does the Delta divergence example do at a new high made with negative delta?**

- A. Buys
- B. Sells short
- C. Does nothing

> [!success]- Answer
> **B. Sells short** It bets against a rise that had aggressive sellers, not buyers, behind it. Whether that works is for the test to show.

**3. Why can't the app backtest gamma levels yet?**

- A. The calculation is too slow
- B. There is no free history of options open interest, so past levels would use today's data
- C. Gamma only exists for small coins

> [!success]- Answer
> **B. There is no free history of options open interest, so past levels would use today's data** Without historical snapshots, any test would use information from the future. The hourly recorder is building that history.

---

Up: [[Academy Index]] · Previous: [[AC 6.11 Robustness - skill, luck or fragile|Robustness: skill, luck or fragile?]] · Next: [[AC 6.13 Combining strategies|Combining strategies]]
