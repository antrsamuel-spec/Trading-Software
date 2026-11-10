---
tags: [plain-english]
---

# Where the prices come from

Up: [[Plain English Index]] · Previous: [[PE-02 Futures, contracts and rolls]] · Next: [[PE-04 Is the data fresh]]

## Three sources

| Source | Cost | What you get |
|---|---|---|
| Yahoo continuous (default) | Free | Yahoo's ready-made ES price line. Not adjusted for rolls. |
| Yahoo contracts | Free | Each contract separately, glued together properly here. Only contracts Yahoo still lists. |
| Databento | Paid | Official exchange data, deep history. Needs an account key; not set up yet. |

## Bars

Prices arrive as **bars**: for each time slice (1 minute, 5 minutes, 15 minutes or 1 hour) you get the opening price, highest, lowest, closing price, and how many contracts traded. Each candle on the chart is one bar.

## Saving prices locally (the cache)

Every downloaded day is saved on your computer, one file per day. Asking again reads the file instead of downloading. That's faster, and it keeps history Yahoo later deletes: Yahoo only offers 1-minute bars for about 30 days, for example.

These files live in `%LOCALAPPDATA%\TradingSoftware`, outside OneDrive, so syncing doesn't fight with them.

## Yahoo's quirks, found by testing

- Its newest bar keeps changing for a few minutes, so it's ignored until it settles.
- Ask for too much history and it silently returns nothing, so the program only asks for what Yahoo can give.
- It has holes: 100 minutes were missing in the middle of 5 November 2026. The **data check** line under the chart counts missing bars, and they are never invented.
