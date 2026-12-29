---
id: D-178
date: 2026-12-29
status: active
tags: [decision, workspace]
---

# D-178: Windows float over the start screen and can be docked

Index: [[DECISIONS]] · Workspace stage W2 (`docs/WORKSPACE.md`) · follows [[D-177 The empty start screen]]

> **In plain words:** charts open as little windows you can drag about, resize and snap to the sides, or fix into a tidy grid.

## Decided
- A chart or Terminal window is opened from the start screen or by adding one; saved views keep floating panels too. It floats; the newest or last touched is on top.
- Let go at an edge, it takes that half or quarter (the top edge: the whole screen). A frame shows where before you let go.
- The dock button gives it its own place in the tiled layout; pressing it again lets it float. Moving between the two does not restart the chart.
- Choosing a layout preset arranges everything as tiles. Each chart tab saves its own windows.
- On a phone the windows stand one below the other.

## Not yet
More kinds of window (W3), deeper settings (W4).
