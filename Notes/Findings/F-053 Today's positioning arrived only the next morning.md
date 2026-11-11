---
id: F-053
found: 2026-11-11
area: data
tags: [finding, phase-9]
---

# F-053: Today's positioning arrived only the next morning

Index: [[Findings]] · Phase: [[Phase 9 - Signal Lab and Positioning Data]]

> **In plain words:** Binance publishes each day's metrics file the following morning, so today's bars had no positioning values (about 20% of a 2-day window).

**What:** Found by a test that expected >90% coverage.

**Fix / consequence:** Today (and any recent unpublished day) is filled from the live statistics endpoints in the same convention; verified identical to the files.

**Evidence:** Phase 9 build and verification, 2026-11-11.
