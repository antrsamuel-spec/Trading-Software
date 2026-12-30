---
tags: [academy, lesson]
lesson: chart-tour
path: required
minutes: 6
source: frontend/src/academy/lessons/p2-1-chart-tour.lesson
---

# 2.1 The chart screen, piece by piece

> **In plain words:** A guided tour of a chart window: chart type, market, timeframe, range, data source, the readout and the data's age.

Up: [[Academy Index]] · Previous: [[AC 1.6 Volume|Volume]] · Next: [[AC 2.2 Fresh, stale and provisional data|Fresh, stale and provisional data]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.1 · about the Chart window tab |
| Demonstrations | 0 on the chart, 6 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. The settings
2. Moving around the chart
3. The data's age and its details
4. The time zone
5. Replay a past day
6. Check yourself (3 questions)

## Step 1: The settings

A chart window on the desktop is where you look at a market. A window shows the chart and nothing else. Everything is set behind **Settings**, the gear at its bottom left:

1. **Chart type**: candles, footprint (lesson [[AC 3.13 The footprint - every button and number|The footprint: every button and number]]), orderbook or heatmap.
2. **Symbol**: the market. Type a ticker or name; the box suggests matches and related coins (more than 500 perpetuals).
3. **Timeframe buttons**: 1m to 1M and a box to type your own, the time each candle covers (lesson [[AC 1.4 Timeframes|Timeframes]]).
4. **Indicators** and **Fit**: lines and panes on the chart, and every loaded candle in view (lesson [[AC 2.5 Several charts, indicators and resizing|Several charts, indicators and resizing]]).
5. Below them everything else, such as the **Range** (days of history), the **Source** of the prices and **Gamma levels** (lesson [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]]).

Beside the gear, always in sight, **LIVE** counts down to the close of the newest candle. When the candle is not live, a green dot and a number of minutes say how old the data is (lesson [[AC 2.2 Fresh, stale and provisional data|Fresh, stale and provisional data]]).

Each of these is shown in the app in the tour below. Use the **Next** button on the guide card to move through it; you can click the real controls at any time.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> **Symbol.** Type a ticker ("sol"), a name ("solana", "nvidia", "gold") or a category ("ai", "chips"). Matches come first, related markets from the same categories below them; ↑ ↓ and Enter pick one. With an empty box it lists the most followed coins and category chips.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> **Timeframe.** Each button sets how much time one candle covers. The range menu further down changes to what the data source offers for that timeframe.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> **Range.** How many days of history to load. Longer timeframes allow longer ranges: up to two years of hourly bars, but only 29 days of 1-minute bars.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> **Source.** Where the prices come from: Binance's perpetual futures, downloaded by your browser.

## Step 2: Moving around the chart

- **Scroll** with the mouse wheel to zoom in and out in time.
- **Drag** to move back and forth.
- **Drag the price axis** on the right to stretch prices vertically; double-click it to reset.
- **Hover** over a candle to read its numbers.

The chart refreshes on its own every minute and keeps your view while it does.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> **The readout.** Shows the candle under your mouse: market and timeframe, its time in your chosen time zone, open, high, low, close, volume and session. With no candle hovered, it shows the newest one.

## Step 3: The data's age and its details

At the bottom of the window, beside Settings, the data's age is always there (LIVE, a number of minutes, or a red STALE). Point at it for the details:

- the **freshness**: how old the newest price is;
- the **continuity** line: for perpetuals, a single continuous contract (lesson [[AC 2.3 Perpetuals versus expiring futures|Perpetuals versus expiring futures]]);
- the **data check**: how many of the expected bars are present, and the longest gap (lesson [[AC 2.4 Where the data comes from and how it is checked|Where the data comes from and how it is checked]]);

The bottom bar of the page names the data's source and its licence.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> **Freshness.** A green dot and the minutes mean the newest price is within 60 minutes of the market; a red STALE adds a warning banner. Point at it for the data check. The next lesson explains it in detail.

## Step 4: The time zone

The button at the top right sets the time zone for every time shown in the app, and shows the zone's short name, for example CET. It starts on your computer's own zone. Press it for a short list (Berlin, UTC, which is the crypto day's own time, New York and others) or type a city to find any zone; your choice is remembered. Prices and results are stored in UTC and never change when you switch; only the labels do.

> [!tip] Tip
> Every lesson in the Academy has a small cap button next to the matching tool, like the one in the chart's settings (the gear at the bottom left of its window). Click it any time to come back to the explanation.

## Step 5: Replay a past day

**Replay** in the chart's settings (the gear at the bottom left of its window) hides everything after a day you pick. Start, then step one candle at a time or play. **Practice buy** and **Practice sell** fill at the next candle's open, as a real order would, and are added up before costs. They are not saved and never go into your journal. The prices at the top of the app stay today's, so avoid looking there.

## Check yourself

**1. You want two years of history. Which timeframe offers that?**

- A. 1m
- B. 5m
- C. 1h

> [!success]- Answer
> **C. 1h** The Range menu offers up to about two years of hourly bars, but only 29 days of 1-minute bars, because your browser downloads every bar.

**2. What happens to stored prices when you switch the time zone to New York?**

- A. Nothing: only the times shown change; data stays in UTC
- B. The candles are rebuilt for New York hours
- C. Backtest results change

> [!success]- Answer
> **A. Nothing: only the times shown change; data stays in UTC** All data is stored in UTC and converted only for display, so the time zone never changes a result.

**3. Where can you see whether bars are missing from the data?**

- A. In the Range menu
- B. In the details of the data's age, at the bottom of the chart's window
- C. Nowhere: missing bars are filled in automatically

> [!success]- Answer
> **B. In the details of the data's age, at the bottom of the chart's window** The data check counts expected and present bars and reports the longest gap. Missing bars are never invented.

---

Up: [[Academy Index]] · Previous: [[AC 1.6 Volume|Volume]] · Next: [[AC 2.2 Fresh, stale and provisional data|Fresh, stale and provisional data]]
