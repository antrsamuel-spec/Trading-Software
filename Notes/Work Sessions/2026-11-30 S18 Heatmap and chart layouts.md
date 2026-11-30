---
tags: [session]
date: 2026-11-30
---

# 2026-11-30 S18 Heatmap and chart layouts

Up: [[Index]] · Plain English: [[PE-S18 Session 18 story]] · Phases: [[Phase 13 - Liquidity Heatmap]] · Verification: [[2026-11-30 S18 Verification]]

> **In plain words:** the chart got a liquidity heatmap (where orders were waiting).

**Owner request:** "what would it take to add a heatmap. Is it possible, if yes, implement it in a way that works together good with the others. Also, add a feature to have multiple charts and layouts and resize them, resize the different indicators on the charts like rsi as well, etc."

**Done:**
1. **Is a heatmap possible?** Checked Binance's free sources first ([[F-069 There is no free history of the full order book|F-069]]): the live order book (1,000 levels a side) is free, a full-book history is not; the daily `bookDepth` archive gives six coarse bands per side every 30 s. Answer: yes, with a recorded fine heatmap plus a coarse historical one.
2. **Liquidity heatmap** ([[D-096 Liquidity heatmap from the order book and Binance's depth archive|D-096]], [[Phase 13 - Liquidity Heatmap]]): `orderflow/heatmap.py`, `api/heatmap_routes.py`, `chart/heatmapLayer.ts`, `components/HeatmapPanel.tsx`; selector next to the gamma levels, hover readout, status line, current-book profile, lesson [[AC 3.7 The liquidity heatmap]].
3. **Legal:** privacy policy names the order book (version 2.1), storage lists the recordings and their 7-day deletion, data sources name the order book and depth archive; [[LG-38 The liquidity heatmap - legal check|LG-38]]. No new host, CSP unchanged.
4. **Found while checking and fixed before commit:** the first archive-band colours were so strong that the candles were hard to read (opacity now at most 45 %); the chart credited Binance twice.

**Branches:** `phase-13-heatmap`. **Verification:** [[2026-11-30 S18 Verification]].
