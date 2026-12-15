---
tags: [session]
date: 2026-12-15
---

# 2026-12-15 S39 Clickable drawings

Up: [[Index]] · Phase: [[Phase 36 - Clickable Drawings]] · Decision: [[D-122 Clickable drawings and a tool catalogue|D-122]] · Plain English: [[PE-S39 Session 39 story]]

> **In plain words:** drawings became objects you can click and change, and the bar got a catalogue of tools.

- Branched `phase-36-drawing-objects` from `main`.
- Rewrote the drawing store and painter around one tool list and one set of shapes; added the catalogue and the options box.
- Test-script corrections: chart position is read again before each gesture (the header grows when prices load), one click had landed on the price axis, and the catalogue is reopened after Esc.
- The scratch test environment had been partly removed by Windows' temp cleanup and was rebuilt. A leftover test browser made one run invalid; each run now uses its own folder.
- Full browser check: 305 of 307 passed. Two live trade-list checks failed because the list stopped updating for a while. That section was rerun three times and both checks passed each time (41, 41 and 40 of 41; the single miss was the live-candle check, which saw 3 price and 19 volume changes in 12 seconds and wanted more price changes); a stalled price feed is the likely cause, not a proven one. This phase did not change that part of the app.
- Unit tests: `run.py test` exit 0, with 805 Python and 190 frontend tests passed.
