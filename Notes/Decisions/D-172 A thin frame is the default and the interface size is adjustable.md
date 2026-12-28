---
id: D-172
date: 2026-12-28
status: active
tags: [decision, ui, layout]
---

# D-172: A thin frame is the default and the interface size is adjustable

Index: [[DECISIONS]]

> **In plain words:** the bars around the screen are thinner, so the middle is larger, and a slider makes them bigger or smaller.

## Decided
- New layout "Frame", the default: a 40-point icon rail, a 32-point top bar, 30-point chart bars, a one-line legal footer. The other five layouts stay.
- Anyone still on the old default ("Ribbon") is moved to Frame once; any other choice is kept.
- Slider "Interface size", 70 to 130 %, under Appearance. It scales the bars only: scaling a chart's canvas would blur it and put clicks in the wrong place. Chart text has its own size in the chart's boxes.
- The legal links and notices stay on screen.
