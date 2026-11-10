---
id: D-038
date: 2026-11-10
status: active
tags: [decision]
---

# D-038: Plain-English layer in the notes

Index: [[DECISIONS]] · Decided 2026-11-10

> **In plain words:** Every note now also has an explanation in everyday language, and the logging tool won't accept a new entry without one.

**Decision:** `Notes/Plain English/` explains every topic and every work session for a reader with basic computer knowledge. Every decision and finding has an 'In plain words' line. `scripts/notelog.py` refuses an entry without `--plain`.

**Why:** Requested by the owner on 2026-11-10.
