---
id: D-188
date: 2026-12-29
status: active
tags: [decision, workspace]
---

# D-188: Charts and market pages share one desktop

Index: [[DECISIONS]]

> **In plain words:** there is no separate Chart tab and Terminal tab any more. One empty screen, on which you open charts and pages as windows.

## Decided
- One **Desktop** tab. Every chart and market page is a window with a title bar: move, resize, overlap, dock into set areas, maximize, put away into a taskbar, close. Up to twelve windows per desktop tab.
- Everything is listed under **+ Open**, with a search field. The command line opens a new window on Enter; Shift+Enter uses the window in front.
- Windows of one colour share their market. A new window has no colour.
- Charts keep everything they had: drawing bar, shortcuts for the chart in front, footprint, replay, gamma, indicators.
- What was saved before is taken over once: each chart tab becomes a desktop tab, the Terminal's panels another one. The old stored entries stay as a backup and are no longer changed.
- The first chart window keeps the plain element ids, so the lessons' tours still point at the right things.

## Why
Asked for by the owner: a desktop like professional order-flow platforms, for everything and not only charts. The Terminal already had floating windows, colour linking, saved views and a command line, so it became the desktop.

## Not yet
Research, Builder, Backtest, Optimize, Robustness, Portfolio and News are still tabs of their own.
