---
id: D-124
date: 2026-12-16
status: active
tags: [decision, terminal, chart]
---

# D-124: Market monitor and fluid charts

Index: [[DECISIONS]] · Plain English: [[PE-55 The whole market at a glance]] · Phase: [[Phase 38 - Market Monitor]] · Previous: [[D-123 Terminal with a command line|D-123]]

> **In plain words:** see the whole crypto market as one picture or by sector. Live charts now flow, and the same information is no longer shown twice.

**Owner request (2026-12-16):** "start building phase 38. Please note that I dont want anything to appear twice ... the prices on the chart should look clean and smooth so they should like move fluidly and not jump around."

**Market monitor:**
- **MAP** (tiles by traded volume, coloured by change or funding) and **SECT** (one line per sector) are new. The existing **W** and **MOST** were extended instead of adding a second watchlist or ranking: W holds up to 12 named lists, MOST can rank one sector.
- **One sector per coin.** The exchange puts many coins into several categories; counting them in each would count their volume twice. A fixed order decides (`sectors.ts`).
- **Places move rarely, numbers at once:** map tiles every 20 seconds, the ranking every 3. Otherwise they can't be read or clicked.
- **Alarms at a distance:** `BTC ALRT -3%`; the exact level is shown before it is set.

**Nothing twice:**

| Was shown twice | Now |
|---|---|
| "LIVE" in the badge and above the chart | Only the badge |
| Volume above the chart and in its own pane | The figure only above the chart |
| Price of the charted market in the top bar of the Chart tab | Left out there; other large coins instead |
| Top-bar prices above the terminal's own prices | No price strip in the Terminal tab |
| Data credit in every panel and below them | Once, below the panels |
| "FRESH" next to "LIVE" in terminal panels | Only LIVE; the badge returns as soon as data is not live |
| Panel content repeated beside the command line and in the description's title | Once, in the panel's title bar |
| GIP and GP, the same chart | One function; GIP is short for `GP 1M` |
| One story from several newsrooms | One headline that names the others |

The Chart tab keeps FRESH beside LIVE: the rule "always show the age of the data" and two lessons depend on it.

**Fluid charts:** candles, the volume bar, the ends of indicator lines and the price scale follow a critically damped spring (160 ms). Before, every trade restarted the movement at full speed, which looked jerky; the spring keeps its speed. The drawn candle never shows a price outside the traded range, and the numbers above the chart stay exact. The scale follows the hand at once when the person moves the chart.

**Not done:** changes over shorter times than 24 hours for all markets (the futures feed offers only 24 hours); alarms on a whole list (the sudden-move pop-ups on the News tab cover a fixed set of markets).
