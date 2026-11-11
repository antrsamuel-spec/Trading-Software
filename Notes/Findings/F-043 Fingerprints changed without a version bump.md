---
id: F-043
found: 2026-11-11
area: reproducibility
tags: [finding, audit]
---

# F-043: Fingerprints changed without a version bump

Index: [[Findings]] · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** Phase 7 added the builder definition hash to every fingerprint but kept engine version 1.

**What:** Phase 7 added the builder definition hash to every fingerprint but kept engine version 1.2.0.

**Fix / consequence:** Engine version 1.3.0 ([[D-075 Engine version 1.3.0|D-075]]).

**Evidence:** Full project audit, 2026-11-11.
