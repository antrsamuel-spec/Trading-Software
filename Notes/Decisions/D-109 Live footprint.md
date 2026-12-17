---
id: D-109
date: 2026-12-08
status: active
tags: [decision, orderflow]
---

# D-109: Live footprint

Index: [[DECISIONS]] · Plain English: [[PE-39 Live footprint]] · Phase: [[Phase 23 - Live Footprint]]

Changed by [[D-131 One design, one chart|D-131]].

> **In plain words:** in "Live" mode the footprint candles now fill in with every trade as it happens, instead of every 30 seconds.

- The server's footprint stays the starting point. The browser opens Binance's aggregated-trade stream (`wss://fstream.binance.com/market`, already allowed) and adds each newer trade to the bars.
- Join: the response gains `live_join` = `covered_until_ms` (every trade before it is in the bars) and, when the last trade came from the live feed, its aggregated-trade id. A stream trade counts only if its id is larger (or, without an id, its time is not earlier). No trade is counted twice.
- Holes: a jump in trade ids, or a stream that started after the server's bars end, triggers a reload from the server (at most every 5 s), which fills the gap.
- The merge copies `orderflow/footprint.py`: same rows, whole quantity steps, POC tie rule, cumulative delta from UTC midnight. A test checks the browser result equals a footprint Python built from the same 400 trades across midnight (`live/footprintGolden.json`).
- Reload every 2 minutes while streaming (to trim the window and re-check the join), 30 s otherwise. Live bars stay marked approximate: the stream merges fills like the REST feed.
- Live updates no longer reset the chart's zoom or the hovered bar; only Load and a new market do.
