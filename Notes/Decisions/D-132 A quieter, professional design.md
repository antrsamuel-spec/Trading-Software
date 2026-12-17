---
id: D-132
date: 2026-12-17
status: active
tags: [decision, ui]
---

# D-132: A quieter, professional design

Index: [[DECISIONS]] · Plain English: [[PE-63 A calmer screen]] · Phase: [[Phase 46 - Professional Design]] · Changes [[D-084 Interface design - dark, Obsidian layout, Binance accents|D-084]] (default colours) and [[D-121 Chart names and one floating drawing bar|D-121]] (where the drawing bar starts) · Previous: [[D-131 One design, one chart|D-131]]

> **In plain words:** fewer words and colours on screen, purple as the app's own colour, and the drawing tools fixed at the left of the charts.

**Reason:** owner request: the app should feel professional for live use, keep its modern style, change only what is necessary, and use the Obsidian Purple theme (logo and colours) instead of the gold one.

| Choice | Why |
|---|---|
| **Obsidian Purple** is the default theme; Gold Dark stays as a choice | Owner request. Purple is not a colour that suggests buy or sell. Anyone who had not changed the theme gets purple once; a chosen theme or own colours are kept |
| Logo, tab icon and Academy figures in purple | The logo already used the accent colour; the tab icon and figures had gold written in |
| The accent only for what is active or important | Neutral hover and borders; a coloured edge everywhere made nothing stand out |
| Page help in one line (full text on pointing); Learn buttons are small icons | The help stays, but the tools come first |
| Form steps are flat sections with a line, not cards | Less boxing, same order and numbers |
| The data's age sits in the chart's bar: a dot and minutes, red STALE when old; details on pointing | It used a whole line under each chart. The 60-minute warning rule (CLAUDE.md rule 3) is unchanged: stale still shows red and the banner |
| The line under a chart only when it has something to say (footprint, closed market, unfinished candle) | Most of the time it repeated the same thing |
| The data source credit once, in the bottom bar of the page | It was under every chart and every Terminal screen (D-124: nothing twice). Licence text unchanged |
| The drawing bar starts docked at the left edge of the charts; dragging its handle makes it float, Reset docks it again | It no longer covers the chart; still one bar for all charts |
| The two bottom lines (notice + credit) are one status bar | "Research and education only · Not trading advice · No orders can be sent" stays visible on wide screens; the links to the legal texts always |
| No new features, nothing works differently | Owner: "redesign only what is necessary" |
