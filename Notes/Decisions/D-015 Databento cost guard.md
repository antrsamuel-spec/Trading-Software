---
id: D-015
date: 2026-11-09
status: active
tags: [decision]
---

# D-015: Databento cost guard

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Paid data requests are refused if they would cost more than $1.

**Decision:** Check `metadata.get_cost` before each download and refuse above $1.00 per request.
**Why:** Protects against an accidental large bill. Adjust with `DATABENTO_MAX_COST_USD`.
