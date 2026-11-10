---
id: D-004
date: 2026-11-09
status: active
tags: [decision]
---

# D-004: Working state lives outside OneDrive

Index: [[DECISIONS]] · Decided 2026-11-09

> **In plain words:** Downloaded prices and installed tools live outside OneDrive so syncing doesn't fight with them.

**Decision:** Cache, virtual environment, bytecode and diff shadow copies go in `%LOCALAPPDATA%\TradingSoftware`. Override with `TRADING_HOME`.
**Why:** OneDrive would churn on thousands of files and can lock files mid-write.
**Risk:** Cached 1m bars older than Yahoo's window cannot be re-downloaded. They are not backed up by OneDrive.
