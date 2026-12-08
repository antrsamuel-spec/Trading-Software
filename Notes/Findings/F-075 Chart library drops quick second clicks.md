---
id: F-075
date: 2026-12-08
tags: [finding]
---

# F-075: Chart library drops quick second clicks

Session: [[2026-12-08 S24 Pro chart tools]] · Decision: [[D-108 Drawings alarms shortcuts setups|D-108]]

> **In plain words:** if you clicked twice quickly to draw a trend line, the second click was lost. The app now reads the clicks itself.

- lightweight-charts 5.2.1 `subscribeClick` did not report a second click about 0.4 s after the first, even at another spot (also not as a double-click). At 0.7 s apart it did.
- Fix: drawing clicks come from the chart element's own pointer events; a press and release more than 4 px apart is a drag (panning), not a click.
- Also found by the browser check: the tool hint under the chart changed the chart's height when a tool was picked, which moved the price scale. The hint now floats over the chart.
