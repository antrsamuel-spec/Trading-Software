---
id: D-001
date: 2026-11-09
status: active
tags: [decision]
---

# D-001: Data sources

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** The free data source is used by default; the paid one is only used when you choose it.

**Decision:** yfinance is the default. Databento is optional and used only when chosen in the Source menu.
**Why:** The app must run with no key. Databento charges per request, so opening a page should never spend money without the owner choosing that source.
