---
id: D-194
date: 2026-12-30
status: active
tags: [decision, academy]
---

# D-194: the Academy has learning paths

Index: [[DECISIONS]]

> **In plain words:** instead of one long list of lessons, you pick what kind of trading you want to learn. The Academy then shows only the lessons that matter for it, in order.

## Decided
- A path picker at the very top of the Academy: All lessons, Day trader, Scalper, Prop firm trader, Swing trader, Options and gamma, Systematic and quant, Longer term and macro.
- Choosing a path asks whether to start with the basics (reading price and this app's charts). It can be changed later.
- A path shows numbered parts in learning order. Lessons that will not matter for it are left out; search still finds every lesson.
- Progress is shared by all paths. "Next lesson" follows the chosen path.
- Final tests appear for the phases a path covers completely.
- The paths are one list in `frontend/src/academy/paths.ts`; a test checks that every lesson it names exists.

## Why
The owner wants lessons chosen for a goal, not every lesson for everyone. Which lessons belong to a path is this build's own judgement and can be changed in that one file.
