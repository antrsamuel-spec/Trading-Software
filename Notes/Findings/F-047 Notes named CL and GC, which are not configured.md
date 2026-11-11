---
id: F-047
found: 2026-11-11
area: docs
tags: [finding, audit]
---

# F-047: Notes named CL and GC, which are not configured

Index: [[Findings]] · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** D-055, the Phase 4 and 5 notes and execution.

**What:** D-055, the Phase 4 and 5 notes and execution.toml listed CME symbols as ES, NQ, CL, GC; the configured ones are ES, NQ, YM, RTY. The system check's first version had the same mistake.

**Fix / consequence:** Corrected everywhere.

**Evidence:** Full project audit, 2026-11-11.
