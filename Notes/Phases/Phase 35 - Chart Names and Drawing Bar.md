---
tags: [phase]
phase: 35
---

# Phase 35 - Chart Names and Drawing Bar

Up: [[Index]] · Decision: [[D-121 Chart names and one floating drawing bar|D-121]] · Finding: [[F-078 Chart types hard to tell apart|F-078]] · Session: [[2026-12-14 S38 Chart names and drawing bar]] · Plain English: [[PE-52 Clear chart names and one drawing bar]]

> **In plain words:** every chart says what it is, and one floating drawing bar, which you can rearrange, draws on any chart.

Branch `phase-35-chart-labels-toolbar`, built on `main`.

## What changed
- **Names:** five distinct chart-type names, used in the menu, the chart titles, the lessons and the heatmap status line.
- **Titles:** a title on every chart of a layout, with its number and type.
- **Drawing bar:** one floating drawing bar for all charts. You drag it by its handle, fold it, lay it flat, choose its tools with the pencil and reset it. It replaces the per-chart tool buttons.
- **New tools:** horizontal ray, vertical line, Fibonacci retracement, measure.
- **Lessons:** Q2.5 rewritten for the bar, with a table of the chart types and a new quiz question; the menu names updated in five other lessons.
- **Storage:** `chart.drawbar.v1` added to the storage page and to `STORAGE_KEYS`.

## Verification
- **Unit tests:** `run.py test` exit 0, with 805 Python and 179 frontend tests passed. That includes 11 new tests in `drawBar.test.ts`: bar settings, clean-up of bad values, the cursor that can't be hidden, keeping the bar in the window, unique tool keys, the new drawing kinds, measure labels, and distinct chart names.
- **Browser check:** new section in `ui_check.mjs`. In a four-chart layout with a live order-book heatmap and candles + order-book history side by side it checks:
  - titles and menu names;
  - exactly one bar, floating;
  - trend, Fibonacci and measure drawn in chart 4 from the shared bar;
  - dragging (+300, +100 px) and that the position is saved;
  - hiding a tool, while its key keeps working;
  - laying the bar flat;
  - Esc and Reset;
  - the bar hidden when no chart shows candles.
- **Probe results:** with the Phase 22 drawing checks, 34 of 34 passed (Chrome, because Edge was mid-update and its program file was missing). Screenshots looked at.
- **Full `ui_check.mjs`:** 288 of 289 passed; the remaining check was made to wait for the redraw and the drawing sections passed 34 of 34 (details in the session note).
- **Errors of mine that the checks caught:**
  - dragging used pointer capture, which did not move the bar under the automated mouse; the drag now listens on the window;
  - one test assertion was wrongly written;
  - one test click landed in the volume pane, which doesn't take drawings.

## Limits
- No text, brush or channel tools; one colour for drawings.
