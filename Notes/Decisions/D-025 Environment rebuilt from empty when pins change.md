---
id: D-025
date: 2026-11-09
status: active
tags: [decision]
---

# D-025: Environment rebuilt from empty when pins change

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** When the tool list changes, the Python setup is rebuilt from scratch so nothing old lingers.

**Decision:** When `requirements*.txt` changes, `run.py` deletes and recreates the virtual environment before installing. If a running program holds its files, it stops with a plain message saying to close the app first.

**Why:** Installing over an old environment leaves packages that were removed from the pins (`httpx` stayed after switching to `httpx2`). Leftovers can change behaviour, breaking reproducibility.

**Cost:** a few minutes after each pin change.

**Found the hard way:** the owner's own running app blocked the first rebuild partway through. See [[2026-11-09 S2 Improvements]].
