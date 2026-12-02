---
tags: [phase]
phase: 16
---

# Phase 16 - Live Charts and Calendar

Up: [[Index]] · Session: [[2026-12-02 S19 Live charts and calendar]] · Verification: [[2026-12-02 S19 Verification]] · Plain English: [[PE-31 Live charts]], [[PE-32 The calendar]] · Decisions: [[D-099 Live candles and the live screen|D-099]], [[D-100 Event calendar|D-100]]

> **In plain words:** charts that move with every trade, and a calendar of big dates.

## What works (verified)
- Live candles on every timeframe; a finished live candle equalled Binance's exactly
- Live screen: seconds and trade-count candles, ladder, trade list; next to a second chart too
- Calendar: countdown and prices every second, official and live events, coin strength, filters

## Limits
- Crypto on Binance futures only; no orders; no CME live data
- No headlines and no published results
- Official dates need a check every month or two
- In a narrow chart the trade list is hidden

## Files
`frontend/src/live/candleFeed.ts`, `live/tape.ts`, `live/feed.ts`, `calendar/events.ts`, `calendar/live.ts`, `components/LiveBadge.tsx`, `LiveScreenPanel.tsx`, `CalendarTab.tsx`, `PriceChart.tsx`, `ChartTab.tsx`, `chart/layouts.ts`, `live.test.ts`; `src/tradinglab/data/adapters/binance_adapter.py`; `scripts/ui_check.mjs`.
