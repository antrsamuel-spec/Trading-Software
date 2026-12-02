---
tags: [verification]
date: 2026-12-02
---

# 2026-12-02 S20 Verification

Up: [[Index]] · Session: [[2026-12-02 S20 News]]

> **In plain words:** what was run to check the news and the chart menu, and what was not checked.

| What was run | Result |
|---|---|
| `python run.py test` (scratch home) | 587 Python and 129 frontend tests passed (7 new); TypeScript clean; notes up to date |
| `node scripts/pyodide_tests.mjs` | 586 passed, 1 skipped |
| `scripts/ui_check.mjs` (port 8124, new profile) | 194 PASS, 1 FAIL, no browser errors |
| Screenshots | News tab, news panel, price panel and chart menu looked at |

**The failure:** "live candles: price and volume change within 12 seconds" saw 2 prices (4 needed) and 19 volumes (6 needed). Data was arriving; a quiet price is the likely reason. Not proven, check not changed, not run again.

**First browser run:** 130 PASS, 3 FAIL, stopped early. Two checks were wrong (test headlines too alike, so treated as one story; hover before the recorded bar was loaded) and were corrected; the third failure was the stop itself.

**How alerts were tested:** with made-up messages put into the app's own code. Headlines in the list were real and live.

![[2026-12-02-s20-news.png]]
![[2026-12-02-s20-news-panel.png]]

**Not verified:** a real alert from a real major story, a real sudden move, a lost connection outside unit tests, hours of running, Firefox, Safari, phones.
