---
tags: [verification]
date: 2026-12-02
---

# 2026-12-02 S21 Verification

Up: [[Index]] · Session: [[2026-12-02 S21 Mastery lessons]]

> **In plain words:** what was run to check the new lessons, and what was not checked.

| What was run | Result |
|---|---|
| `python run.py test` (scratch home) | 587 Python and 130 frontend tests passed; lesson, legal and licence notes up to date |
| `scripts/ui_check.mjs` (port 8124, new profile) | 204 PASS, 0 FAIL |
| Guided stops of eight lessons | each one opened its tab or chart and found its control |
| Screenshot | ladder with the outline on it, looked at |

**First browser run:** 200 PASS, 3 FAIL.
- A footprint stop pointed at numbers that appear only after Load: fixed.
- A heatmap check scanned only the top 75 % of the chart: check corrected (the bars were drawn).
- One browser message about a closing live connection; not seen in the second run. Cause not looked into.

![[2026-12-02-s21-mastery-dom.png]]

**Not verified:** the lessons read by a learner; the research papers named in one box were not re-read; Firefox, Safari, phones. The Pyodide tests were not run again (no Python changed).
