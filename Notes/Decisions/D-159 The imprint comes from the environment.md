---
id: D-159
date: 2026-12-28
status: active
tags: [decision, legal]
---

# D-159: The imprint comes from the environment

Index: [[DECISIONS]] · Plain English: [[PE-82 A new name, and the address kept private]] · Phase: [[OBRIUM Phase 0 - Rename]]

> **In plain words:** your name and address show on the website but are never written into the public code.

The repository is public, so `IMPRINT_*` variables (Vercel, `.env`) win over `config/legal.toml`. An empty imprint shows "not provided yet" and does not stop the build (owner, 28 December 2026).
