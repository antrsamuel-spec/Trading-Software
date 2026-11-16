---
tags: [session]
date: 2026-11-15
---

# 2026-11-15 S13 Timeframes and 24-hour footprints

Up: [[Index]] · Plain English: [[PE-S13 Session 13 story]]

> **In plain words:** more chart timeframes (up to daily), live footprints reaching back 24 hours, and notes on what the app is worth.

**Owner request:** timeframes 1 min to 1 day (1m, 15m, 30m, 1h, 2h, 4h, 1D); more footprint history, especially 24 hours of live data; Obsidian documentation about the app's value in different states.

**Done:**
- `data/resample.py` + service, quality and API: 30m, 2h, 4h, 1D ([[D-085 Longer timeframes built from shorter bars|D-085]])
- Background history loader and 5-minute-to-24-hour live windows ([[D-086 24-hour live footprints, loaded in the background|D-086]])
- Footprints now also at 30m, 2h and 4h
- [[App Value]] and [[PE-23 What is this app worth]]

**Problems found:** [[F-056 One missing bar crashed the chart request|F-056]] (old bug), [[F-057 A bar ending at the CME reopening looked unfinished|F-057]]

**Branch:** `timeframes-and-live-footprint`, from `main`.

**Verification:** [[2026-11-15 S13 Verification]]
