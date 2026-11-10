---
id: F-030
found: 2026-11-10
area: ui
tags: [finding]
---

# F-030: Bitcoin chart footer mentioned Yahoo

Index: [[Findings]]

> **In plain words:** Under a Bitcoin chart, the footer wrongly said the data was Yahoo's futures series.

**What:** The continuity text depended only on the data source type, not on whether the instrument rolls.

**Fix / consequence:** Perpetual contracts now say 'no rolls and no adjustment'. Test added.

**Evidence:** Seen in the Phase 4 browser screenshot, 2026-11-10.
