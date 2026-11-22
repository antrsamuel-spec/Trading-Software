---
id: D-090
date: 2026-11-22
status: active
tags: [decision, ui, docs]
---

# D-090: The Academy: lessons in the app and in the vault

Index: [[DECISIONS]] · Decided 2026-11-22 · Course: [[Academy Index]] · Plain English: [[PE-25 The Academy]]

> **In plain words:** the app now has a built-in course (the cap icon above the settings gear). Every lesson is written once, in a plain-text file, and shown both in the app and as a full Obsidian note. In the app, lessons can point at real candles and footprints and walk through each screen.

**Decision:**

- **Structure:** five required phases in learning order (market foundations, this app's chart, order flow, orders/costs/risk, testing honestly), then nine optional tracks sorted by relevance to this app (`frontend/src/academy/curriculum.ts`). 42 lessons, each with numbered steps, "Go deeper" sections, diagrams and a 3-question quiz.
- **One source, two outputs:** lessons are `.lesson` files (`frontend/src/academy/lessons/`, Markdown subset plus `:::` blocks; format at the top of `parse.ts`). The app imports them through Vite; `scripts/academy_notes.ts` turns the same files into `Notes/Academy/` notes and SVG figures. `python run.py test` fails if the notes are out of date. The files are `.lesson`, not `.md`, so Obsidian does not show the raw sources next to the generated notes.
- **On the chart:** a `:::chart` block opens the Chart tab on a market and timeframe and runs a demonstration from `demos.ts`: a pure function from the bars on screen to markers, lines, overlays, shaded bars and price zones, plus sentences with the real numbers. Colours are theme token names, resolved when drawn (D-087). Footprint demonstrations load a past day themselves.
- **In the app:** a `:::tour` block opens a tab and outlines an element by its id (the same ids `scripts/ui_check.mjs` uses). The outline lets clicks through, so the tool stays usable during the tour.
- **Links both ways:** small cap buttons next to the tools (chart type, freshness badge, gamma, footprints, every tab heading) open the matching lesson.
- **Progress** (done lessons, quiz scores, last step) is kept in the browser's localStorage only: a convenience, lost in a private window, never needed for anything else.
- **Demonstrations compute their own simple indicators** (SMA, EMA, Wilder RSI and ATR, Bollinger, VWAP, swings) in the browser for drawing only. They are tested for causality, but they are not the builder's indicators; the lessons say where the two differ (the risk step's ATR stop uses a simple average, the builder's ATR uses Wilder's smoothing).
- The note generator runs as TypeScript directly in Node (type stripping, Node 22.18+); the modules it imports have no imports of their own.

**Why:** owner request (2026-11-22): a polished, complete learning section organised by necessity and then relevance, shown on the charts, covering general trading and every tool of the app, with every topic documented step by step in Obsidian. A single source keeps the app and the vault from drifting apart.

**Evidence:** [[2026-11-22 S15 Verification]].
