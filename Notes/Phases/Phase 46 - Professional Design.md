---
tags: [phase]
phase: 46
---

# Phase 46 - Professional Design

Up: [[Index]] · Decision: [[D-132 A quieter, professional design|D-132]] · Session: [[2026-12-17 S49 Professional design]] · Plain English: [[PE-63 A calmer screen]]

> **In plain words:** the same app with a calmer look and purple as its colour.

Branch `phase-46-professional`, built on `main` (Phases 44 and 45 merged).

## What changed
- **Theme:** Obsidian Purple is the default (`theme.ts`, `styles.css`, `index.html` icon, `academy/figures.ts`). Panel groups: the first is purple now, gold the fourth.
- **Words:** page help in one line; Learn buttons as icons; step hints inline; the "drag a line" hints in the Chart and Terminal bars removed.
- **Charts:** the data's age in the bar (`FreshnessBadge.tsx` short and full text); the line under a chart only when needed; continuity, data check and cache in the badge's details (and for screen readers).
- **Drawing bar:** docked at the left (`DrawingBar.tsx`, `.chart-main`).
- **Bottom:** one status bar with notice, legal links, data credit and © (`legal/Notices.tsx`).
- **Academy:** 15 lessons, 3 demo texts and 7 figures name purple instead of yellow, and describe the data's age in the bar.
- **Checks:** `ui_check.mjs` accepts the docked bar and looks for the one data credit on the page.

## Verification
- **Unit tests:** `python run.py test`: 812 Python and 302 frontend tests passed; Academy notes, legal texts and file catalogue up to date.
- **Full `ui_check.mjs`:** three full runs. The first: 477 of 480 (three checks still looked for the gold colour). The second: 476 of 480 (the same checks' limits, and a one-off difference on Japan's economy page, outside data). The third: 479 of 480; the one failure is [[F-089 A live footprint candle once lacked a tenth of its volume|F-089]], in code this phase did not change.
- **Looked at:** screenshots of every tab, one chart, four charts, footprint and the Terminal, dark and light.

## Limits
- The light theme (Paper) keeps its own gold accent; only the default dark theme changed.
- The details of the data's age (continuity, data check, cache) are now behind pointing, not always visible.
- Not tested on a touch screen.
