---
id: F-056
found: 2026-11-15
area: data quality
tags: [finding]
---

# F-056: One missing bar crashed the chart request

Index: [[Findings]] · Session: [[2026-11-15 S13 Timeframes and 24-hour footprints]]

> **In plain words:** If a window had exactly one missing bar, the data-quality report crashed and the whole chart request failed with a server error.

**What:** Found when ES daily bars failed: a one-year window has exactly one missing trading day (the 2025-12-24 holiday session). The longest-gap search used a pandas groupby that fails with a single gap; two or more missing bars worked, so it had never shown up. Present since Phase 1.

**Fix / consequence:** Rewritten with plain array arithmetic; tests for one, two and several gaps.

**Evidence:** 2026-11-15 S13 Timeframes and 24-hour footprints.
