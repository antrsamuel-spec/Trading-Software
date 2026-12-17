---
id: D-130
date: 2026-12-16
status: active
tags: [decision, ui, terminal]
---

# D-130: Panels and charts in a free arrangement

Index: [[DECISIONS]] · Plain English: [[PE-61 Arrange your screen]] · Phase: [[Phase 44 - Free Arrangement]] · Replaces the dividers of [[D-097 Multi-chart layouts, indicator panes and resizing|D-097]] · Previous: [[D-129 Every file in the catalogue, checked by the tests|D-129]]

> **In plain words:** you can move, add, close and resize every panel; the others always fill the rest.

**Reason:** owner request: move the panels freely, add more, resize each one individually, with the others adjusting by themselves. Built for the Terminal and the Chart tab, because both used the same dividers.

| Choice | Why |
|---|---|
| Rectangles that always fill the area, instead of rows inside columns | Only so can one panel be resized without its whole row |
| No overlapping windows | Nothing can be hidden behind something else; the owner asked that the others adjust |
| A line ends where four corners meet; Shift moves the whole line | One panel alone is the normal case |
| Edges snap when almost in line | Otherwise lines that look straight would not be |
| Up to 12 panels and 8 charts | Every chart loads and updates its own data; with more, each is too small to read |
| Moving never restarts a chart | Panels keep their place in the page, only their position changes |
| Chart 1 always exists: if it is closed, the next one takes its number | The Academy's tours and demonstrations play in chart 1 |
| Small charts get a one-line bar; "⋯" shows everything | With eight charts the buttons took more room than the candles |
| Choosing a layout starts with equal sizes | It is the way back to order. Before, old sizes came back |
| Arrangements and views saved earlier are converted | Nobody loses a layout |
