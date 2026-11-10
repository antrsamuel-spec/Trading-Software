---
id: F-005
found: 2026-11-09
area: data
tags: [finding]
---

# F-005: Yahoo deletes expired contracts

Index: [[Findings]]

> **In plain words:** Yahoo deletes contracts after they expire, so their history must be saved beforehand.

**What:** ESU26.CME (expired 2026-09-18) returns "Quote not found". ESZ26 and later are still listed.

**Why it matters:** Past rolls can't be rebuilt from Yahoo. Contract data must be cached while the contract is still listed. **ESZ26 disappears after 2026-12-18.**

**Evidence:** Live probe, 2026-11-09.

**Related:** [[D-022 Yahoo per-contract source]]
