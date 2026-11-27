---
id: F-063
found: 2026-11-27
area: security
tags: [finding]
---

# F-063: Public visitors could save and delete files on the owner's PC

Index: [[Findings]] · Legal review: [[Legal Index]]

> **In plain words:** anyone on the public site could save or delete strategies and portfolios, which writes files into the project folder on the owner's computer. The public site is now read-only for visitors.

**What:** the save and delete routes (`PUT/DELETE /api/builder/strategies`, `PUT/DELETE /api/portfolios`) had no check of who was asking. Through Vercel or Funnel a stranger could create files (with any text) in the OneDrive-synced project, or delete the owner's saved work. Heavy requests (long downloads, backtests) were also unlimited.

**Fix / consequence:** the public-access middleware refuses writes from public visitors (403 "read_only"), limits them to 300 requests per 5 minutes, limits wrong owner codes to 10 per 15 minutes, and adds security headers to every response ([[LG-32 Public visitors - owner-only data and read-only]], [[LG-33 Security headers and rate limits]]).

**Evidence:** [[2026-11-27 S16 Verification]].
