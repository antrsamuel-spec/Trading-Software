---
id: D-018
date: 2026-11-09
status: active
tags: [decision]
---

# D-018: Documentation system

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** A tool writes the change log automatically, with exact times and file lists.

**Decision:** `scripts/notelog.py` writes each changelog entry. It reads the clock, hashes all project files, lists what changed and saves unified diffs.
**Why:** The owner asked for literally every change to be recorded. Measuring changes cannot forget a file, unlike writing them down by hand.
