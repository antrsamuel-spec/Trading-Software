---
id: F-040
found: 2026-11-11
area: verification
tags: [finding]
---

# F-040: A test read the real strategies folder

Index: [[Findings]]

> **In plain words:** One automatic test looked at your real saved strategies, so adding the two examples made it fail.

**What:** The strategy-list test counted every strategy, including files in the project's `strategies/` folder.

**Fix / consequence:** Every test now gets temporary `strategies/` and `portfolios/` folders (autouse fixture in tests/conftest.py), so tests can never read or change your files.

**Evidence:** Full test run, 2026-11-11.
