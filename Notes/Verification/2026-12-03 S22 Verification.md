---
tags: [verification]
date: 2026-12-03
---

# 2026-12-03 S22 Verification

Up: [[Index]] · Session: [[2026-12-03 S22 Order flow course]]

> **In plain words:** what was run to check the new course, and what was not.

| What was run | Result |
|---|---|
| `python run.py test` (scratch home) | 587 Python and 136 frontend tests passed |
| `scripts/ui_check.mjs`, this branch | Run 1: 208 PASS, 4 FAIL. Run 2: stopped by a time limit, no result. Run 3: 208 PASS, 4 FAIL |
| The same on `origin/main` | 200 PASS, 4 FAIL |
| Academy checks | all passed in runs 1 and 3 |
| Screenshots | practice lesson and final test, looked at |

Failures: [[F-074 Live chart checks fail on main too]].

**Not verified:** lessons with a learner; Firefox, Safari, phones; Pyodide tests not rerun (no Python changed).
