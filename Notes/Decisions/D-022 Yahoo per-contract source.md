---
id: D-022
date: 2026-11-09
status: active
tags: [decision]
---

# D-022: Yahoo per-contract source

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** A free, properly adjusted price series built from individual Yahoo contracts.

**Decision:** Add the source `yfinance-contracts`. It downloads single contracts (ESZ26.CME, YMZ26.CBT) and back-adjusts them with the platform's own roll calendar.

**Why:** It gives a properly adjusted series at no cost. It also lets the back-adjustment code run on real data at the 2026-12-14 roll, which Databento would otherwise be needed for.

**Limit:** Yahoo deletes expired contracts ([[F-005 Yahoo deletes expired contracts]]). The series starts at the oldest contract Yahoo still lists, with a warning, and older history exists only if it was cached in time. **ESZ26 expires 2026-12-18:** the app must load this source before then for the December roll to stay available.
