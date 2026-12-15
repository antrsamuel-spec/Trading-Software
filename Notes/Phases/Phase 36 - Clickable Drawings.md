---
tags: [phase]
phase: 36
---

# Phase 36 - Clickable Drawings

Up: [[Index]] · Decision: [[D-122 Clickable drawings and a tool catalogue|D-122]] · Session: [[2026-12-15 S39 Clickable drawings]] · Plain English: [[PE-53 Drawings you can click and change]]

> **In plain words:** many more drawing tools, text included, and every drawing can be clicked, moved and changed.

Branch `phase-36-drawing-objects`, built on `main`.

## What changed
- **Catalogue** behind a separate customise button at the end of the bar. New tools:
  - lines: ray in any direction, extended line, arrow, cross line, parallel channel
  - Fibonacci extension, pitchfork
  - ellipse, triangle, brush, highlighter
  - text, note with pointer, price label, arrow up, arrow down, flag
  - price range, date range, long position, short position
- **Changing drawings:** click, drag, grips, options, Del, undo and redo.
- **Bar:** folds into more columns so no button falls outside the window.
- **Lesson** Q2.5 and the storage page updated.

## Verification
- **Unit tests:** `run.py test` exit 0, with 805 Python and 190 frontend tests passed.
- **Drawing sections of `ui_check.mjs`:** 52 of 52 passed (Chrome). Screenshots looked at.
- **Full `ui_check.mjs`:** 305 of 307 passed. Two live trade-list checks failed because the list stopped updating for a while. That section was rerun three times and both checks passed each time (41, 41 and 40 of 41; the single miss was the live-candle check, which saw 3 price and 19 volume changes in 12 seconds and wanted more price changes); a stalled price feed is the likely cause, not a proven one. This phase did not change that part of the app.
- **Problems the browser check and screenshots caught, now fixed:**
  - the options opened over the drawing and covered its grips;
  - in an 805-pixel-high window the bar ran off the bottom, hiding undo, clear and customise;
  - the options stayed behind when the page header grew and the chart moved down;
  - a click exactly on the tip of an arrow mark missed it.

## Limits
- Tested with a mouse in Chrome on Windows. Touch screens and other browsers were not tested.
- While a ratio is typed, the options stay where they are, so a target that grows can pass under them.
- Moving the chart itself does not move open options.
