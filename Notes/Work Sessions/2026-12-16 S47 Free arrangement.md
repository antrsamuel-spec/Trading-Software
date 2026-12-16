---
tags: [session]
date: 2026-12-16
---

# 2026-12-16 S47 Free arrangement

Up: [[Index]] · Phase: [[Phase 44 - Free Arrangement]] · Decision: [[D-130 Panels and charts in a free arrangement|D-130]] · Previous: [[2026-12-16 S46 Documentation check]] · Plain English: [[PE-S47 Session 47 story]]

> **In plain words:** the owner can now arrange the screen freely.

**Owner's request:** "make it so that I can freely move around the tabs [...] add more tabs or resize each one individually [...] that the other tabs adjust their size automatically."

- Understood "tabs" as the panels of the Terminal and the charts of the Chart tab, because these are what can be resized.
- The random test found rounding errors that added up after about 18,000 moves until two lines counted as one. Edges are now straightened after every step.
- The first screenshot with eight charts showed more buttons than candles and charts spilling over each other. Small charts now have a one-line bar.
- First full browser check: two failures. One was the check itself (a layout now starts with equal sizes). The other, prices moving in only 3 of 20 looks, did not come back: 36 of 40 in a separate run, before and after opening eight charts. Other programs were running during the first check; the cause is not proven.
- Final check: 470 of 470 passed on the final code, no browser errors. US figures were not checked: the 25 daily questions of the US statistics bureau were used up.
