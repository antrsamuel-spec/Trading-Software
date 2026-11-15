---
id: F-055
found: 2026-11-15
area: ui
tags: [finding]
---

# F-055: Chart colours were scattered through the code

Index: [[Findings]] · Session: [[2026-11-15 S12 Interface design]]

> **In plain words:** before the redesign, about 70 colours were typed directly into the chart code, so changing the look meant hunting through 11 files.

**What:** Canvas charts (lightweight-charts, footprint renderer, SVG mini-charts) cannot use CSS variables, so each component carried its own hex codes; three frontend tests even asserted exact colour numbers.

**Fix / consequence:** all colours now come from `frontend/src/theme.ts` (mirrored as CSS variables); tests compare against the palette. A search for hex colours outside theme.ts and styles.css finds none.

**Evidence:** grep before and after, 2026-11-15.
