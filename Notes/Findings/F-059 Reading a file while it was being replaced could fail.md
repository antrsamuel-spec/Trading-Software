---
id: F-059
found: 2026-11-16
area: reliability
tags: [finding]
---

# F-059: Reading a file while it was being replaced could fail

Index: [[Findings]] · Follows [[F-054 Two requests writing the same file could crash on Windows|F-054]]

> **In plain words:** on Windows, reading a saved file at the exact moment another request replaced it could fail with "file in use"; it now simply tries again a moment later.

**What:** the file-writing stress test (16 threads) failed about once in six full test runs: not a writer, a reader got "The process cannot access the file because it is being used by another process" while a new version was swapped in. In the app this could cause a needless re-download or, for positioning data, a server error. Found because the test was flaky during the rename check.

**Fix / consequence:** one helper `read_retry` (src/tradinglab/fileio.py) used by every reader of these files (bar cache, trade cache, positioning cache, gamma snapshots, saved strategies and portfolios). The stress test then passed 12 out of 12 runs; a unit test checks the retry.

**Evidence:** repeated test runs, 2026-11-16.
