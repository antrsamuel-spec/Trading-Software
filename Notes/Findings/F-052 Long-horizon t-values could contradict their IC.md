---
id: F-052
found: 2026-11-11
area: research
tags: [finding, phase-9]
---

# F-052: Long-horizon t-values could contradict their IC

Index: [[Findings]] · Phase: [[Phase 9 - Signal Lab and Positioning Data]]

> **In plain words:** With 72-bar horizons the lab showed e.g. IC -0.031 with t +0.23.

**What:** The t was computed from the IC of the thinned (every h-th bar) sample, which can differ in sign.

**Fix / consequence:** t now uses the full-sample IC with the independent sample size; test checks the signs agree.

**Evidence:** Phase 9 build and verification, 2026-11-11.
