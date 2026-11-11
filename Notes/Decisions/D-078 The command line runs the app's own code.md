---
id: D-078
date: 2026-11-11
status: active
tags: [decision, audit]
---

# D-078: The command line runs the app's own code

Index: [[DECISIONS]] · Decided 2026-11-11 · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** Backtests from the command line now give exactly the same result as the app.

**Decision:** scripts/run_backtest.py builds the same request object and uses the app's loading, cost, risk and strategy code; it accepts every strategy (built-in, order flow, builder:<id>), --risk settings, the symbol's default source, and --start/--end to pin a window. A test and a real-data run show identical fingerprints.

**Why:** It had its own data loading, so results differed from the app, and it did not know builder or order-flow strategies (F-046).
