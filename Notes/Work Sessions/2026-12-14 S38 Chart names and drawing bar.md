---
tags: [session]
date: 2026-12-14
---

# 2026-12-14 S38 Chart names and drawing bar

Up: [[Index]] · Phase: [[Phase 35 - Chart Names and Drawing Bar]] · Decision: [[D-121 Chart names and one floating drawing bar|D-121]] · Plain English: [[PE-S38 Session 38 story]]

> **In plain words:** renamed the chart types so they can't be confused, put a title on every chart, and replaced the per-chart drawing buttons with one floating, editable drawing bar.

- Pulled `main` (one owner commit: repository made public), branched `phase-35-chart-labels-toolbar`.
- Built names, titles, bar and four new tools; updated six lessons, the storage page and the browser check.
- Full `ui_check.mjs` (Chrome, scratch server on port 8124), run four times.
  - Fixes to the check script along the way:
    - the market-search check could leave the chart on ETH (leaving the box with an exact name picks that market; existing behaviour), so the check now returns to BTC;
    - drawing clicks now aim inside the price pane, because chart 1 has seven indicators by then;
    - the Academy page check now ignores `[[` inside code; it flagged the Python list `[[0, 0], ...]` in Q6.10. This was a false alarm in the check, present since Phase 33.
  - Last full run: 288 of 289 passed. The one failure compared pixels too soon after the line click; the screenshot shows the line, trend line and box drawn. The check now waits up to 2 s for the redraw, and the drawing sections were rerun: 34 of 34 passed.
  - The full run was not repeated after that last change.
  - One Binance WebSocket "ping after close" message appeared in one run. It is an outside connection hiccup and did not repeat.
- The empty alarm list now points to the bell on the drawing bar.
