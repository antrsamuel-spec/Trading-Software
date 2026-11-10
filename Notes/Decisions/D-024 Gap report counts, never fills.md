---
id: D-024
date: 2026-11-09
status: active
tags: [decision]
---

# D-024: Gap report counts, never fills

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Missing bars are counted and reported, never invented.

**Decision:** Each response includes a gap report: expected bars (every aligned bar open during open market time), present, missing, the longest run of missing bars, and bars received during closed time. Missing bars are never filled in.

**Why:** Filling gaps would invent prices. Showing the count lets you judge the data.

**Already useful:** it found a 100-minute Yahoo hole on 2026-11-05 ([[F-007 Yahoo has a 100-minute hole on 2026-11-05]]) and a missing Labor Day session ([[F-011 Yahoo has no bars for the Labor Day 2026 session]]).

**Limits:** quiet 1m overnight minutes are often legitimately absent; holidays before 2026 count as gaps.
