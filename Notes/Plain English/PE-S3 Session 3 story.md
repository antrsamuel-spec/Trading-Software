---
tags: [plain-english, story]
date: 2026-11-10
---

# Session 3 story: the backtester, React and GitHub

Up: [[Plain English Index]] · Technical version: [[2026-11-10 S3 Phase 2 build]]

**Goal (your words):** start Phase 2, use React and TypeScript, put the project on GitHub, confirm ES = $50 a point, and explain everything in plain words.

## What happened

1. **GitHub.** The finished Phase 1 was saved to your private repository. Phase 2 was built on a separate branch, so you can review it before it becomes official.
2. **The backtester.** The engine that replays history, two example strategies, cautious fill rules, costs, and all the result numbers.
3. **Anti-cheating checks.** Building them uncovered a **hidden back door** in my own first design that would have let a strategy see future prices. It was closed. The check itself also had a blind spot (peeking exactly one bar ahead), now fixed by flipping the future upside down.
4. **The new React screen**, with Chart, Backtest and Optimize tabs.
5. **Bugs found by testing the real page:**
   - Windows made the browser refuse to run the page: completely blank.
   - Switching from ES to NQ briefly showed ES's price under NQ's name.
   - Some pretend exits happened at prices that can't exist (7779.2857 on a market that moves in steps of 0.25).
   - One check from session 1 could never have failed.
   All fixed, and each now has a check that would catch it again.
6. **Plain-English notes**, which you're reading now.

## Proof

237 Python tests, 11 web-page tests and 33 robot-browser checks pass. All 16 deliberate breaks are caught. Running the same backtest twice gives identical results.

**Outcome:** Phase 2 complete and waiting for your review on GitHub.
