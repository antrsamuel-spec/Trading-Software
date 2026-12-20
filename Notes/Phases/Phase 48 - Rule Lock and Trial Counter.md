---
tags: [phase]
phase: 48
---

# Phase 48 - Rule Lock and Trial Counter

Up: [[Index]] · Decision: [[D-134 One research log counts every try|D-134]] · Session: [[2026-12-20 S51 Rule lock and trial counter]] · Plain English: [[PE-65 Counting every try]]

> **In plain words:** write the rule down, lock it, test it once, and see how many tries you have made.

Branch `phase-48-trial-counter`.

## What was added
- **Backtest:** "Lock this rule" before the run; afterwards the result says whether it belongs to the locked rule. Each result shows its t and the t it needs.
- **Optimize:** every setting in the grid counts. **Research** and **Robustness** use the same count; the deflated Sharpe ratio takes it from the log. **Portfolio** shows the deflated Sharpe ratio as well.
- **Robustness, Research log:** all rows, the state of the chain, and the start of a new question.
- **Code:** `frontend/src/trials.ts`, `frontend/src/components/ResearchLog.tsx`. Builder strategies carry a version of their content, so an edited strategy counts as a new rule.
- **Academy:** [[AC Q8.7 Locked rules and a counter that cannot forget|Q8.7]] and the lessons on overfitting now describe the app's own counter.

## Verification
- `python run.py test` and the same Python tests inside the browser's engine passed.
- A first full browser check on this branch: 487 passed, 4 failed. One failure was an outdated check (it expected 6 tries, the log rightly counted 26), one was the check behind [[F-089 A live footprint candle once lacked a tenth of its volume|F-089]]. Two depend on how busy the market and the computer are (price updates per second, heatmap contrast); other downloads were running at the same time. The corrected checks are on the branch of phase 51.
- The four phases 48 to 51 build on each other. The full browser check ran once on the finished stack (branch `phase-51-local-history`), which contains this phase: 500 passed, 2 failed. Both were repeated afterwards and passed: the country page was compared before it had finished loading (the check now waits), and the footprint candle showed a real error that is now fixed (F-092). After that fix the whole browser check was not repeated, only these two parts; all Python and frontend tests were.

## Limits
- The log does not know about tries made outside the app or in another browser.
- It cannot judge whether a "new question" is really new.
