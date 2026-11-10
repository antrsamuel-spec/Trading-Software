---
id: D-008
date: 2026-11-09
status: active
tags: [decision]
---

# D-008: Roll on the Monday before the third Friday

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** The switch to the next contract happens on the Monday of expiry week, as CME publishes.

**Decision:** Switch at the session open of that Monday (Sunday 17:00 CT). Configurable in `contracts.toml`.
**Why:** investingLive (2026-06-15) and FuturesHive (updated 2026-10-05) both quote CME's roll page with this rule.
**Unverified:** CME's own page timed out twice. DTN records a procedure change effective 2022-06-12, so older rolls may have followed another rule; the current rule is applied to all dates. Actual volume may move on a different day.
