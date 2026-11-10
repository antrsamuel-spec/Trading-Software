---
id: F-031
found: 2026-11-10
area: ui
tags: [finding]
---

# F-031: Footprint hover read old data

Index: [[Findings]]

> **In plain words:** Hovering over the footprint chart could show numbers from the previously loaded window.

**What:** The mouse handler was created once and kept the first data it saw (a stale closure).

**Fix / consequence:** It now reads the row size and bars from a reference that is updated on every load.

**Evidence:** Zoomed screenshots, 2026-11-10.
