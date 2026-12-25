---
id: F-099
found: 2026-12-25
area: academy
tags: [finding]
---

# F-099: Delta of an option was explained as delta of the order flow

Index: [[Findings]] · Phase: [[Phase 58 - Options Desk and World]] · Related: [[AC 5.9 Options gamma levels (estimates)]]

> **In plain words:** the same word means two things. The word list under some lessons showed the wrong one.

**What:** the list "Words in this lesson" matched words, not meanings. In lessons on options, "delta" was explained as "bought minus sold". The mistake was as old as the word list; it also touched the gamma lesson and formulas of the quant track.

**Fix:** a word may have several entries, each with the lessons in which it applies (`where` in `academy/glossary.ts`).

**Evidence:** a test in `academy.test.ts`.
