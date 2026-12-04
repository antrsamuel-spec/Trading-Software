---
tags: [verification]
date: 2026-12-03
---

# 2026-12-03 S23 Verification

Up: [[Index]] · Session: [[2026-12-03 S23 Trader academy]]

> **In plain words:** what was run, and what was not checked.

| What was run | Result |
|---|---|
| `python run.py test` (scratch home) | 594 Python and 136 frontend tests passed; notes up to date |
| `scripts/pyodide_tests.mjs` after the engine fix | 593 passed, 1 skipped |
| `scripts/ui_check.mjs` after the fix, before the lessons | 211 PASS, 1 FAIL (right-edge bars: 20 sampled pixels, limit was "more than 20"); the four earlier failures passed |
| `scripts/ui_check.mjs`, final version | 225 PASS, 0 FAIL (an earlier run stopped at a typo in a new check; corrected) |

**Check changed:** the right-edge check now compares the bars on and off.

**Not verified:** the setups as strategies; lessons with a learner; Firefox, Safari, phones.
