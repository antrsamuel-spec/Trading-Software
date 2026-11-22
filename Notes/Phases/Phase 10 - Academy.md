---
tags: [phase]
phase: 10
---

# Phase 10 - Academy

Up: [[Index]] · Session: [[2026-11-22 S15 Academy]] · Verification: [[2026-11-22 S15 Verification]] · Course: [[Academy Index]]

> **In plain words:** a built-in course, opened with a cap icon above the settings gear. Five required phases, then optional tracks sorted by relevance. Lessons demonstrate their ideas on the live chart and walk through each tool. Every lesson is also a full Obsidian note.

## What works (verified)
- 42 lessons: 25 in five required phases (market foundations, this app's chart, order flow, orders/costs/risk, testing honestly), 17 in nine optional tracks sorted by relevance
- Lesson reader: numbered steps, outline, 22 diagrams, "Go deeper" sections, tips and warnings, 3-question quiz per lesson with explanations, arrow-key navigation
- 28 chart demonstrations computed from the bars on screen (candles and footprints), each with a guide card that reads out the real numbers; they recalculate when you change symbol or timeframe
- Guided tours on every tab: the guide opens the tab and outlines the element; clicks still reach the app
- Cap "Learn" buttons next to the tools and on every tab heading open the matching lesson
- Progress, quiz scores and "Continue" kept in the browser; reset button
- Works in all five layouts and all six themes (figures and highlights use theme colours)
- `Notes/Academy/`: one generated note per lesson (every step, the extra detail, the demonstrations described, the diagrams as SVG, quiz answers), plus [[Academy Index]]; `run.py test` fails if they fall out of date

## Limits
- Demonstrations depend on the data on screen: if a pattern is absent (no roll in the window, no provisional bar while the market is closed), the card says so instead of drawing
- Demonstrations compute their own simple indicators for drawing; the builder's indicators are separate (differences are named in the lessons)
- Progress lives in one browser only
- Lessons describe the app as of 22 Nov 2026; when a tool changes, its lesson must be updated by hand (the tour targets and links are checked automatically)

## Decisions
[[D-090 The Academy - lessons in the app and in the vault|D-090]]
