---
id: F-013
found: 2026-11-09
area: data
tags: [finding]
---

# F-013: Yahoo hourly bars align to half past on holiday sessions

Index: [[Findings]]

> **In plain words:** On some holiday sessions, Yahoo's hourly bars start at half past instead of on the hour.

**What:** Of 11,439 hourly ES=F bars, 20 started at :30 instead of :00, all on 5 holiday-shortened sessions (e.g. 2024-11-29, 2025-12-24).

**Why it matters:** Those bars overlap their neighbours. They are stored as received; nothing currently depends on alignment.

**Evidence:** Live probe, 2026-11-09.

**Related:** [[D-009 Session definitions; holidays not modelled]]
