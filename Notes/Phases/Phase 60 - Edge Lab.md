---
tags: [phase]
phase: 60
---

# Phase 60 - Edge Lab

Up: [[Index]] · Decisions: [[D-147 One condition, every case|D-147]], [[D-148 Many ideas at once and what luck shows|D-148]], [[D-149 Hours, leaders, similar times and pairs|D-149]] · Session: [[2026-12-25 S63 Edge lab]] · Plain English: [[PE-77 Finding out whether an idea works]] · Builds on: [[Phase 59 - Every Market]]

> **In plain words:** you can now ask the app "what happened every time ...?" and get an honest answer: every case of the past, compared with any other moment, with the costs, and with what pure luck would have shown. It can test 129 known ideas at once. Four new pages look for patterns in hours, leaders, similar times and pairs. Eight long lessons teach how to read all of it.

Branch `phase-60-edge-lab`, on top of phase 59. Second part of the programme of five phases (59 to 63).

## What was added

**Research tab, now in three parts:**

| Part | Answers |
|---|---|
| **One condition** (`WHEN`) | Any condition of the Builder, or one of 129 ready ideas, in up to 20 markets: how many cases, what followed, against any moment, after costs, how often chance does it, in the unseen part, by year, weekday, hour and market, what a stop would have done, every single case, and whether it is true right now |
| **Many ideas at once** (`SCAN`) | All ideas on the same prices, with the grey band of what luck shows |
| **One measure** | The signal lab as before |

**Terminal, new group "Looking for an edge":** `SEAS`, `LEAD`, `LIKE`, `PAIR` and a desk that opens all four. A click on an hour in `SEAS` prepares its test in the laboratory.

**Academy:** new elective track "Looking for an edge" with eight long lessons ([[AC E1.1 What followed every time|E1.1]] to [[AC E1.8 One idea, from the first look to the last test|E1.8]]), 8 drawings, 11 practice tasks and eight Python exercises. The numbers in them come from our own runs ([[F-115 What our own tests of known ideas say|F-115]]), the bad ones included.

## Where the code is
- `src/tradinglab/research/events.py` (one condition), `ideas.py` (the library), `scan.py` (many ideas), `api/research_routes.py`.
- `frontend/src/lab.ts`, `components/EventLab.tsx`, `ScanLab.tsx`, `LabCharts.tsx`, `LabMarkets.tsx`, `ResearchModes.tsx`.
- `frontend/src/terminal/edge.ts` (the calculations of the four pages) and `EdgeScreens.tsx`.
- `scripts/condition_study.py`, `scripts/edge_pages_study.ts`: repeat the study.

## Verification
- 1,022 Python tests, 1,020 in the browser's Python (2 skipped), 518 interface tests: all passed
- **Full `ui_check.mjs`:** 678 checks, 676 passed and 2 failed (a quiet market showed only 2 different prices in 12 seconds; a new candle moved the one under the mouse); both passed when run again on their own. ECON and COUN were not checked because the BIS statistics were out of service. After that run the table of many ideas was made to fit a laptop screen, and the 45 Edge Lab checks passed again
- The browser checks work out hours, months, the link of Bitcoin and Ether, and the weight of a pair a second time from Binance's raw candles, and compare a case with Binance's opening prices. The backtest of a draft makes the same number of trades as the laboratory has cases.
- Findings: [[F-113 The draft of the signal lab held one candle too long|F-113]], [[F-115 What our own tests of known ideas say|F-115]], [[F-116 No second try after a missed start|F-116]], [[F-117 Too many requests and no brake|F-117]].

## Limits
- A condition can only use measures of its own market. Another market as a measure is planned for phase 61.
- For ideas about the clock, sliding has only 24 different positions a day, so chance can never be called rarer than once in 24.
- Coins that no longer trade are missing. Rules that buy weakness look better than they were.
- No new source, no new storage, no change of the legal texts.
- Also fixed: the Builder said that every draft came from the signal lab, also those of the condition lab.
