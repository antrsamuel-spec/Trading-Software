---
id: F-061
found: 2026-11-27
area: privacy
tags: [finding]
---

# F-061: Public API answers showed a local folder path

Index: [[Findings]] · Legal review: [[Legal Index]]

> **In plain words:** two answers sent to every visitor included the full folder path on the owner's PC, which contains the Windows user name. Visitors no longer see it.

**What:** `/api/builder/strategies` and `/api/portfolios` returned `"folder": "C:\Users\<user>\OneDrive\Obsidian\..."`. Harmless locally; on the public site it disclosed the owner's Windows account name and folder structure to anyone.

**Fix / consequence:** `hide_local_path` returns the path only to requests from the owner's own computer; public requests get `null`. Tested in `tests/test_legal.py` and in the browser check.

**Evidence:** [[2026-11-27 S16 Verification]].
