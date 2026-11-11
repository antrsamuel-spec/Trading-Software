---
tags: [plain-english, session]
---

# Session 10 story: checking the whole project

Up: [[Plain English Index]] · Technical: [[2026-11-11 Full Project Audit]]

1. **You asked for a full check** that everything works together.
2. **Most important idea:** the same strategy must give the same answer whether you run it in Backtest, Robustness, Portfolio or from the command line. It didn't always.
3. **Fixed:**
   - a strategy you built sometimes ran without its stops, depending on which button opened it;
   - portfolios showed a much smaller worst loss than really happened, because they only looked at end-of-day values;
   - "max drawdown" was positive in one tab and negative in another;
   - the command-line tool used slightly different code from the app;
   - some notes named markets the app doesn't have (CL, GC instead of YM, RTY).
4. **Added:** a one-command system check (`scripts/system_check.py`) that tests every feature with real data and checks the tabs agree.
5. **Result:** everything passes: 483 automatic tests, 29 frontend tests, 22 system checks and 72 browser checks.
