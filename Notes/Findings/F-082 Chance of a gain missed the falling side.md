---
id: F-082
found: 2026-12-16
area: options
tags: [finding]
---

# F-082: Chance of a gain missed the falling side

Index: [[Findings]] · Phase: [[Phase 42 - Options and Risk]]

> **In plain words:** the calculator first said 10 % where about 43 % was right, because one half of the range was lost in rounding. A look at the screen found it, not a test.

**What:** the chance of a price above almost zero was read from two call prices that differ by less than the computer's precision. It came out as 0 instead of 1, so gains from falling prices were not counted. The test used prices around 100, where the error did not show.

**Fix / consequence:** far below every listed strike the chance is 1 by definition. A new test uses realistic Bitcoin prices and compares with the formula for both sides.

**Also found by a test:** after a screen stopped following an option, its last live bid and ask stayed visible. Now the next overview replaces them at once.

**Evidence:** tests "the chance of a straddle counts both sides" and "the live feed" in `options.test.ts`.
