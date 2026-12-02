---
tags: [phase]
phase: 17
---

# Phase 17 - News

Up: [[Index]] · Session: [[2026-12-02 S20 News]] · Verification: [[2026-12-02 S20 Verification]] · Plain English: [[PE-33 News and alerts]] · Decisions: [[D-101 News tab and alerts|D-101]], [[D-102 Order book in the chart menu|D-102]]

> **In plain words:** live headlines, pop-up alerts and a price alarm.

What was checked: [[2026-12-02 S20 Verification]].

## Limits
- Free headlines come later than the price (F-073)
- 15 newsrooms and 24 prices only; simple rules
- No full articles; the app must be open
- Includes phase 16: merging this branch merges both

## Files
`frontend/src/news/`, `components/NewsTab.tsx`, `App.tsx`, `ChartTab.tsx`, `HeatmapPanel.tsx`, `chart/layouts.ts`, `news.test.ts`; legal texts; `legal.py`, `vercel.json`; `scripts/ui_check.mjs`.
