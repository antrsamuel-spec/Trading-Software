---
id: F-008
found: 2026-11-09
area: ui
tags: [finding]
---

# F-008: logicalToCoordinate returns 0 for fractional positions

Index: [[Findings]]

> **In plain words:** A chart function silently returns zero for in-between positions, which broke the shading at first.

**What:** In Lightweight Charts 5.2.1, `timeScale().logicalToCoordinate(3600)` gave 273 px and `(3601)` gave 277 px, but `(3600.5)` gave 0. The documentation doesn't say this.

**Why it matters:** The first shading plugin painted nothing, with no error. Use whole positions and add half the bar spacing. Lesson: rendering needs a pixel check, not just page text.

**Evidence:** Measured in headless Edge, 2026-11-09.

**Related:** [[D-026 Session shading drawn as a chart primitive]]
