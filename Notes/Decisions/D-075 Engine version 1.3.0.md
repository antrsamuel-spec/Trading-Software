---
id: D-075
date: 2026-11-11
status: active
tags: [decision, audit]
---

# D-075: Engine version 1.3.0

Index: [[DECISIONS]] · Decided 2026-11-11 · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** The version number inside every result's code went up, because Phase 7 changed what the code is made of.

**Decision:** ENGINE_VERSION 1.3.0 (code label A-02): the fingerprint has included the builder definition hash since Phase 7.

**Why:** Fingerprints from before and after Phase 7 differ for identical inputs; the version must say so (F-043).
