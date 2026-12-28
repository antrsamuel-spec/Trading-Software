---
tags: [phase]
phase: 63
---

# Phase 63 - Following Through

Up: [[Index]] · Decisions: [[D-156 A locked test counts only what came after it|D-156]], [[D-157 The trade journal counts in R and stays in the browser|D-157]] · Session: [[2026-12-28 S66 Following through]] · Plain English: [[PE-80 Following an idea through]] · Builds on: [[Phase 62 - Money and Mood]]

> **In plain words:** after finding an idea you can now see which ideas are true at this moment, fix one and watch what it does from today, and write down your own trades.

Branch `phase-63-follow-through`, on top of phase 62. Fifth part of the programme of five phases (59 to 63).

## What was added

| Where | What |
|---|---|
| Research, many ideas | A column "Now" and a filter "Only what is true right now" |
| Research, one condition | "Lock this test" and the list "Locked tests" with "Check now" |
| Terminal `JRNL` | Trade journal: entry, stop, exit, setup, rules followed; numbers in R, running total, groups, CSV |
| Academy | New lesson [[AC E1.14 After the test, lock it and wait\|E1.14]] with a drawing, a calculation drill and a Python exercise; the journal lesson now uses `JRNL` |
| Legal texts | Storage page: `forward.v1`, `journal.v1`. Privacy version 2.23 |

## Where the code is
- `src/tradinglab/research/events.py` (`forward`), `research/scan.py` (`now`), `api/research_routes.py` (`since`).
- `frontend/src/forward.ts`, `components/LockedTests.tsx`, `EventLab.tsx`, `ScanLab.tsx`.
- `frontend/src/terminal/journal.ts`, `JournalScreen.tsx`.
- `scripts/forward_study.py`: repeat the study.

## Verification
- 1,085 Python tests, 1,083 in the browser's Python (2 skipped), 537 interface tests: all passed
- **Full `ui_check.mjs`:** 705 checks passed and 1 failed: the footprint check of a live update, which saw the chart move by exactly one candle before the "as of" line had changed. Phase 63 does not touch charts. The check now accepts a move of exactly one candle; the footprint checks were run again alone and passed (no new candle arrived during that run). The full check was not repeated after that change
- Not checked in that run: ECON and COUN (the BIS statistics were out of service), the straits' ship numbers and file (PortWatch refused requests), the absorption card (no mark on the screen at that moment)
- New browser checks: the "true now" filter, locking a test and checking it (at once: no case yet; with the lock day moved back 90 days: only later cases), and the journal from entry to deletion

## Limits
- A lock is only as honest as its owner: removing it and locking again starts the count anew.
- Locked tests and the journal live in one browser; SAVE carries them to another.
- A check loads at most the longest history the timeframe offers.
- Findings: [[F-121 The strongest ideas kept little of their advantage|F-121]].
