---
id: D-029
date: 2026-11-10
status: active
tags: [decision]
---

# D-029: Git database kept outside OneDrive

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** The project's history is saved to GitHub. Git's own bookkeeping files live outside OneDrive, because OneDrive can scramble them while syncing. Each phase arrives as a pull request you can review before it becomes official.

**Decision:** The repository's internal database lives in `%LOCALAPPDATA%\TradingSoftware\git`; the project folder holds only a one-line `.git` file pointing there. Line endings are pinned to LF by `.gitattributes`. Each phase is developed on its own branch and offered as a pull request.

**Why:** OneDrive is known to corrupt git databases by syncing them mid-write. Pinned line endings stop git rewriting every file, which would make `notelog.py` report false changes ([[F-022 Python on Windows writes Windows line endings|F-022]]). A pull request per phase is the owner's review gate.

**Notes:** If `%LOCALAPPDATA%` is wiped, local history is gone but GitHub has it: clone again. Supersedes D-019.
