---
id: D-129
date: 2026-12-16
status: active
tags: [decision, docs]
---

# D-129: Every file in the catalogue, checked by the tests

Index: [[DECISIONS]] · Plain English: [[PE-60 The terminal at a glance]] · Session: [[2026-12-16 S46 Documentation check]] · Result: [[File Catalog]] · Previous: [[D-128 Screener, news search, notes and files|D-128]]

> **In plain words:** a program now lists every file with its purpose, so the list can no longer fall behind.

**Reason:** the owner asked whether every file and decision is documented and linked. Decisions, findings, phases and sessions were. The file catalogue was not: 303 of 506 files were missing, because it was kept by hand.

- `scripts/file_list.py` adds every file the hand-written part does not name. The purpose comes from the file's first comment; decision and finding numbers become links.
- A file without a description stops the script.
- `python run.py test` fails when the catalogue is out of date.
- Notes themselves are not listed there: they are reachable from [[Index]].

**Limit:** the check proves that a file is listed, not that its description is still right.
