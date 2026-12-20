---
tags: [session]
date: 2026-12-20
---

# 2026-12-20 S51 Rule lock and trial counter

Up: [[Index]] · Phase: [[Phase 48 - Rule Lock and Trial Counter]] · Decision: [[D-134 One research log counts every try|D-134]] · Previous: [[2026-12-20 S50 Documented edges]] · Plain English: [[PE-S51 Session 51 story]]

> **In plain words:** write the rule down, lock it, test it once, and see how many tries you have made.

- The counter was the owner's first choice, so it came first.
- The old counter of the Research tab was taken over into the log and then removed.
- Final check on the finished stack: 500 passed, 2 failed. Both were repeated afterwards and passed: the country page was compared before it had finished loading (the check now waits), and the footprint candle showed a real error that is now fixed (F-092). After that fix the whole browser check was not repeated, only these two parts; all Python and frontend tests were.
