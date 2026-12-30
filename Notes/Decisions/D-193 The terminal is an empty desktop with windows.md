---
id: D-193
date: 2026-12-30
status: active
tags: [decision, workspace, charts]
---

# D-193: the Terminal is an empty desktop, and everything opens as a window

Index: [[DECISIONS]]

> **In plain words:** opening the Terminal now shows an empty screen with your own background, like a computer desktop. You call up what you need through one search bar at the top; it opens as a small window that you can move and resize.

## Decided
- The start page shows two cards, Terminal and Academy, in the middle of the screen.
- The side bar holds Home, Appearance and Legal only. Every other page is opened through the function bar, which lists all pages with their codes when clicked.
- One top bar: function bar, coin, desktop list, and what was in the top bar before. The second bar with the tabs and layout choice is gone.
- **Desktops** replace tabs and views in one list. **Main** is always empty and cannot be deleted. A saved desktop keeps every change by itself. The ready-made views are entries of the same list.
- Up to six windows. They open in the middle, are resized from every edge, are moved by the title bar or with Ctrl, and can be dropped into ready-made places for that number of windows.
- Drawing tools are a function (`DRAW`): a bar that lies over any window and draws on charts only. It does not count towards the six.
- A window shows its content only. Everything that sat in a toolbar is behind **Settings** at its bottom left; how old the data is stays in sight beside it.
- `X academy` opens the lesson for window X.
- Grid lines stop at volume bars, profiles and footprint cells. An opened footprint candle has no box behind it: only what is drawn covers the grid.
- The footprint's profile can be much wider than its candle and can carry its figures to the left or right, rounded or in full. The box beside a slider takes numbers past the slider's end (not where a larger number would mean nothing, such as a share of 100).

## Why
The owner described this flow on 29 December 2026 (checklist: `docs/DESKTOP-2.md`). The direction before it (a launcher inside the old tabbed screen) was rejected.

## What changes for saved things
Tabs from before become one saved desktop, "My desktop"; a copy of the old record stays under `terminal.backup.v1`.
