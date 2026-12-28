---
id: D-173
date: 2026-12-28
status: active
tags: [decision, ui, layout]
---

# D-173: Chart tabs and a movable rail

Index: [[DECISIONS]] · Plan: `docs/CUSTOMIZATION.md` (stage C4)

> **In plain words:** you can keep several named chart screens side by side as tabs, and drag the icons at the side into your own order.

## Decided
- A tab is a whole arrangement of charts with every chart's settings. A new one starts with the chart in use.
- Add, rename (double-click or F2), drag or Alt+arrows to move, duplicate, close. Up to 12.
- Closing asks nothing; the last five closed tabs can be brought back with one button, so nothing is lost at once.
- The tabs sit in the top bar in the Frame layout, otherwise in the layout row.
- Rail sections drag into any order; Legal and Appearance stay at the end.
- Stored: a new key `chart.tabs.v1` (listed on the storage page). The tab on screen stays in `chart.workspace.v1`, so saved charts load unchanged. The rail order is an optional field of `appearance.v1`.
- Drawings and alarms belong to a market, so every tab shows the same ones.
