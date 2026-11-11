---
id: F-049
found: 2026-11-11
area: tooling
tags: [finding]
---

# F-049: System check crashed when the app was not running

Index: [[Findings]] · Audit: [[2026-11-11 Full Project Audit]]

> **In plain words:** Running the system check without the app started printed seven confusing "crashed" lines instead of saying "start the app first".

**What:** Reported by the owner: every section failed with "connection refused" because nothing was running on port 8000.

**Fix / consequence:** The script now checks the connection first and, if the app is not reachable, explains how to start it (and how to pass another port), exiting with code 2.

**Evidence:** Owner's output, 2026-11-11; re-run against a stopped port shows the new message.
