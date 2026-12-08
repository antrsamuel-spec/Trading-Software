---
tags: [phase]
phase: 21
---

# Phase 21 - Chart Style and Live Prices

Up: [[Index]] · Decision: [[D-107 Chart style and live prices|D-107]] · Plain English: [[PE-37 Chart style and live prices]]

> **In plain words:** first step towards a more professional app.

## Verification
- `run.py test`: 594 Python and 139 frontend tests passed.
- Browser check, last run: 220 PASS, 11 FAIL. All new checks passed. Failures: footprints and order-flow tests (Binance trade files not loading; the same on main the same day), gamma (Deribit unreachable), and three live-chart checks seen to vary between runs.

## Limits
- Not checked on phones, Firefox or Safari.
