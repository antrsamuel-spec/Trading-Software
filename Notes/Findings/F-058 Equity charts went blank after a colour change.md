---
id: F-058
found: 2026-11-16
area: ui
tags: [finding]
---

# F-058: Equity charts went blank after a colour change

Index: [[Findings]] · Session: [[2026-11-16 S14 Layouts and colours]]

> **In plain words:** the small equity and drawdown charts would have gone empty if their colour changed, because the chart was rebuilt without its data.

**What:** SeriesChart rebuilt the whole chart when its colour changed, but the data was only set when the data itself changed. Invisible before (colours never changed); live theme changes would have triggered it.

**Fix / consequence:** the chart is created once; colours and data are applied by separate effects. Found while reviewing the charts for live theming.

**Evidence:** code review, 2026-11-16; browser check after the fix.
