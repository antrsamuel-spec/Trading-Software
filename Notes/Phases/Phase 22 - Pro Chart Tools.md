---
tags: [phase]
phase: 22
---

# Phase 22 - Pro Chart Tools

Up: [[Index]] · Decision: [[D-108 Drawings alarms shortcuts setups|D-108]] · Plain English: [[PE-38 Drawing tools and alarms]]

> **In plain words:** the five improvements after Phase 21: search prices, drawings, alarms, shortcuts, setups.

Branch `phase-22-pro-tools`, built on `phase-21-chart-style`.

## Verification
- `run.py test`: 594 Python and 148 frontend tests passed (9 new: search prices, drawings, alarms, setups, shared price connection).
- Browser check, Phase 22 section alone (fresh browser): all 14 new checks passed (search prices, line, trend, box, eraser, drawings across timeframes, alarm set/list/remove, shortcuts, setups).
- Full browser check: stops early in the Optimize section (optimizer gets no result in 5 minutes after the order-flow tests, whose Binance trade files do not load). The Phase 21 branch stops at the same place the same day, so it is not caused by this phase; the sections after it were not reached in the full run.

## Limits
- Alarms do not work while the page is closed (no server, no push).
- Drawings cannot be dragged after placing; erase and draw again.
- Not checked on phones, Firefox or Safari.
