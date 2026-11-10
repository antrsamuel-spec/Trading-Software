---
id: F-001
found: 2026-11-09
area: data
tags: [finding]
---

# F-001: Yahoo's newest row is provisional

Index: [[Findings]]

> **In plain words:** Yahoo's newest price bar keeps changing for a while, so it's ignored until it settles.

**What:** Yahoo's last row for ES=F had volume 0, and its close changed between two calls a few seconds apart, although its bar time was already about 8 minutes in the past.

**Why it matters:** A clock check ("has the bar ended?") is not enough. Caching that row would store a price that later changes. The cache drops the newest Yahoo row when it ended within 20 minutes of the fetch.

**Evidence:** Live probe, 2026-11-09 ~21:05 UTC.

**Related:** [[D-006 Only completed bars are stored or shown]]
