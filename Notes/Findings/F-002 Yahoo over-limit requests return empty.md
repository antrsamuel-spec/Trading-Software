---
id: F-002
found: 2026-11-09
area: data
tags: [finding]
---

# F-002: Yahoo over-limit requests return empty

Index: [[Findings]]

> **In plain words:** Asking Yahoo for too much history returns nothing instead of an error.

**What:** Asking Yahoo for more history than it allows (for example 9 days of 1m bars in one request) returns an empty table with no error.

**Why it matters:** An empty answer looks like "no data exists". The adapter enforces the limits itself and raises a clear error instead. Measured: 1m 8 days per request (9 fails), 5m 59 days (61 fails), 1h 729 days (735 fails).

**Evidence:** Live probes, 2026-11-09.

**Related:** [[D-011 Yahoo limits enforced before requesting]]
