---
tags: [verification]
date: 2026-11-22
---

# 2026-11-22 S15 Verification

Up: [[Index]] · Session: [[2026-11-22 S15 Academy]] · Phase: [[Phase 10 - Academy]]

> **In plain words:** every lesson, every chart demonstration and every tour was clicked through in a real browser; the numbers on the cards came from real data, nothing failed, and the Obsidian notes match the lessons exactly.

| Check | Result |
|---|---|
| `python run.py test` | 546 Python tests passed; TypeScript clean; 62 frontend tests passed (22 new); Academy notes up to date (42 lessons, 22 figures) |
| `scripts/ui_check.mjs` | 98 PASS, 0 FAIL (9 new Academy checks) |
| Walk-through of every lesson (scratch script, headless Edge) | 120 PASS, 0 FAIL: 42 lessons render without raw markup; 30 chart stops (all 28 distinct demonstrations) returned real numbers; 41 tour stops outlined their element; no page errors |
| Light theme, top tabs, wide sidebar | Screenshots checked: diagrams and highlights follow the theme colours |
| Wiki links | Every link in `Notes/Academy/` resolves |

## What the new frontend tests cover

- Every lesson parses, has 3+ steps and a 3+ question quiz with exactly one right answer each
- Every lesson link, diagram and demonstration exists; footprint demonstrations only on BTC and ETH; every tour target is an element id that exists in the components
- Demonstrations on synthetic CME-like data: all find something; markers only on existing bars; no NaN in the text; the hour demo rebuilds an hourly candle exactly; ES round trip = $32 (0.64 points); sizing never exceeds 1% and skips when one contract is too much; crypto has no session; rolls located from the roll records; trading days split at the daily break; swing reading uses the latest high and low
- Indicator helpers give textbook values and never change past values when the future changes
- The diagram's stacked imbalance is found exactly as the diagram explains (D-058 rule); an empty row breaks a stack
- The lesson format rejects broken files with the file name and line

## Academy UI checks

```
PASS  Academy: cap tab sits right above the settings gear, 40+ lessons on the home page  ->  42 lessons
PASS  Academy: five required phases first, then electives by relevance
PASS  Academy: a lesson opens with steps, a diagram and step navigation
PASS  Academy: Show on the chart opens the chart with a guide card reading real numbers
PASS  Academy: the demonstration draws on the chart and is removed when the guide closes  ->  178 vs 0 highlight pixels
PASS  Academy: a tour opens its tab and outlines the element
PASS  Academy: the quiz scores and marks the lesson done
PASS  Academy: progress is shown on the home page
PASS  Academy: progress can be reset
```

## Problems found and fixed during verification

- The swing demonstration called "lower high then higher high; higher low then lower low" an uptrend: it accepted any of the last two swings. Now it reads the latest high and low (test added).
- Stacked imbalance zones were too faint on a zoomed-out footprint: stronger outline, and a labelled marker per stack.
- Lesson facts corrected against the code: the cache refreshes today's file rather than skipping it; positioning statistics start in September 2020; the builder's ATR (Wilder smoothing) differs from the risk step's ATR stop (simple average).

## Not verified

- The live Vercel deployment (needs the merge first).
- Demonstrations that depend on market hours (the provisional bar) were seen only in their "market closed" form during this check; the forming-bar case is covered by the unit logic and the existing provisional-bar checks.

## Screenshots

![[2026-11-22-s15-home.png]]
![[2026-11-22-s15-lesson.png]]
![[2026-11-22-s15-demo-stop-target.png]]
![[2026-11-22-s15-demo-footprint.png]]
![[2026-11-22-s15-tour.png]]
![[2026-11-22-s15-light-theme.png]]
