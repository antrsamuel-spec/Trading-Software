---
id: D-180
date: 2026-12-29
status: active
tags: [decision, workspace, trades]
---

# D-180: A trade list as its own window

Index: [[DECISIONS]] · Workspace stage W3 (`docs/WORKSPACE.md`)

> **In plain words:** you can open a window that lists every trade as it happens, and decide which ones you see and how.

## Decided
- "Trades" is a fifth view beside chart, footprint, order book and heatmap. It uses the same live trade feed as the order book.
- Boxes: hide small trades, what counts as big, add up trades of one side and price within 10 ms to 1 s, rows kept, columns, text size, row height, bars, highlight and colours.
- Trades are added up before the size filter, so a large order split into pieces still shows.
- View only. No orders can be sent.
