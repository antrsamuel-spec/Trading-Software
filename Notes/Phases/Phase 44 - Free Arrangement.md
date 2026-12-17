---
tags: [phase]
phase: 44
---

# Phase 44 - Free Arrangement

Up: [[Index]] · Decision: [[D-130 Panels and charts in a free arrangement|D-130]] · Session: [[2026-12-16 S47 Free arrangement]] · Plain English: [[PE-61 Arrange your screen]]

> **In plain words:** panels and charts can be moved, added, closed and resized one by one.

Branch `phase-44-free-panels`, built on `docs-complete-file-catalog`.

## What changed
- **Move:** drag a panel's title bar, or a chart's dotted handle. Middle of another: change places. Near a side: next to it. Outer edge: the whole side. Esc cancels.
- **Resize:** each piece of line on its own; Shift for the whole line; a corner for width and height; double-click for equal sizes.
- **Add and close:** up to 12 panels in the Terminal, up to 8 charts in the Chart tab. New starting layout: three by two.
- **Keyboard:** arrow keys on a line or a handle; Alt + 1 to 9 selects a panel.
- **Small screens:** one panel below the other.
- **Academy:** lessons "Several charts" (2.5) and "The terminal" (2.7) updated. Legal: the storage page names places and sizes.
- **Code:** `chart/tiles.ts` (the maths) and `components/Tiles.tsx`; `SplitView.tsx` removed.

## Verification
- **Unit tests:** 301 frontend tests passed, 11 of them new. One makes 60,000 random steps (resize, add, close, move) and checks after each that there is no gap, no overlap and no panel below the smallest size.
- **Full `ui_check.mjs`:** 470 of 470 passed on the final code, no browser errors. US figures were not checked: the 25 daily questions of the US statistics bureau were used up.
- **Looked at:** screenshots with eight charts and twelve panels, dark and light.

## Limits
- Eight charts at once were tested on one computer with Chrome. Slower computers may need fewer.
- Moving by touch works through the dotted handle only, and was not tested on a touch screen.
- Panels cannot be pulled into a second browser window.
