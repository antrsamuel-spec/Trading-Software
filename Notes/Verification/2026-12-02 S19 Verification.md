---
tags: [verification]
date: 2026-12-02
---

# 2026-12-02 S19 Verification

Up: [[Index]] · Session: [[2026-12-02 S19 Live charts and calendar]]

> **In plain words:** what was run to check the live charts and the calendar, and what was not checked.

| What was run | Result |
|---|---|
| `python run.py test` (scratch home) | 587 Python and 122 frontend tests passed (17 new); TypeScript clean; lesson, legal and licence notes up to date |
| `node scripts/pyodide_tests.mjs` | 586 passed, 1 skipped |
| `scripts/ui_check.mjs` (port 8124, new profile) | 187 PASS, 0 FAIL, no browser errors (26 new checks) |
| Fed, BLS and BEA date pages | read on 2026-12-02; Fed and BEA checked a second time directly, BLS once |
| Screenshots | looked at; afterwards only the width of the price cards was changed |

The second browser run failed twice: the comparison asked Binance too early ([[F-071 Binance REST candles settle seconds after the close|F-071]]), and the check used the wrong name for the 1D button. Both fixed. (The first run did not start: a name was used twice in the script.)

![[2026-12-02-s19-live-candles.png]]
![[2026-12-02-s19-live-screen.png]]
![[2026-12-02-s19-calendar.png]]

**Not verified:** a real lost connection (only simulated in unit tests), hours of running, the price-reaction button, events at the moment they happen, a live market opening or closing, Firefox, Safari, phones.
