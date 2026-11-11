---
id: F-046
found: 2026-11-11
area: integration
tags: [finding, audit]
---

# F-046: Command line differed from the app

Index: [[Findings]] · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** run_backtest.

**What:** run_backtest.py loaded data with its own window rules (different fingerprint for the same backtest), defaulted to Yahoo even for BTC, and knew neither builder nor order-flow strategies nor risk settings.

**Fix / consequence:** Rewritten on the app's code path ([[D-078 The command line runs the app's own code|D-078]]).

**Evidence:** Full project audit, 2026-11-11.
