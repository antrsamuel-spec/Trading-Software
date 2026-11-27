---
tags: [verification]
date: 2026-11-27
---

# 2026-11-27 S16 Verification

Up: [[Index]] · Session: [[2026-11-27 S16 Legal]] · Phase: [[Phase 11 - Legal]]

> **In plain words:** the app was opened as a public visitor and as the owner in a real browser; visitors were refused the licensed data and could not change anything, the owner code worked, every legal page showed, and all automated tests passed.

| Check | Result |
|---|---|
| `python run.py test` | 572 Python tests passed (26 new in `tests/test_legal.py`); TypeScript clean; 72 frontend tests passed (10 new in `legal.test.ts`); Academy notes, legal text notes and licence list up to date |
| `scripts/ui_check.mjs` (as the owner, on this computer) | 112 PASS, 0 FAIL (14 new: first-visit notice, data credit, hypothetical notice, Legal tab, logo, imprint reminder, footer links, licences, owner status, security headers, simulated proxied visitor, storage clearing) |
| `scripts/public_check.mjs` (as a visitor on a public host name, then as the owner) | 12 PASS, 0 FAIL |
| Real server on port 8124 | Access code created on first start, printed at start-up, saved outside the vault; `/api/access` reports "this computer" locally and "asked for the public address" for a foreign host name; security headers on every response |

## Public visitor checks

```
PASS  visitor sees the first-visit notice
PASS  visitor sees the public-view banner
PASS  visitor lands in the Academy (no market data is public)
PASS  chart refuses Yahoo data with an explanation
PASS  server sees a public visitor because of the public address
PASS  visitors do not see the owner's reminder
PASS  a wrong code is rejected
PASS  the owner code signs in
PASS  public-view banner disappears for the owner
PASS  after signing in, Yahoo data loads on the public address
PASS  signing out returns to the public view
PASS  no JavaScript errors
```

## What the new Python tests cover

Who counts as local (loopback, local host name, no forwarding headers) in eight cases including Funnel without any header; Yahoo refused to visitors, allowed locally and with the code, refused with a wrong code; Binance refused unless opened, Yahoo never openable even through the settings file; backtests on licensed data refused; gamma refused; writes refused to visitors and allowed to the owner; folder paths hidden; wrong-code limit with `Retry-After`; request limit for visitors only; limiter window; security headers on every response including 404s; rules off for test-built apps; missing operator fields reported; the project's `config/legal.toml` parses with safe defaults; access code created once and the environment variable wins; Vercel sends exactly the server's headers.

## Problems found and fixed during verification

- **The content-security policy blocked small fonts** that the build embeds as `data:` files (found by the browser check): `font-src` now allows `data:` on the server and on Vercel.
- **A check script pattern contained a stray control character** (from an edit), so an intentional 403 was reported as an error; rewritten, and the check now lists only unexpected problems.
- The first public view landed on an empty chart; visitors now land in the Academy when no market data is public.

## Not verified

- The real public address through **Vercel and Tailscale Funnel**: needs the merge. The browser check reproduces Funnel's situation (loopback connection, foreign host name); after merging, open the public address and check **Legal → Owner access** says "a public visitor" (owner checklist).
- Legal correctness by a lawyer: these are researched texts, not a legal review ([[LG-00 Read this first - not legal advice]]).

## Screenshots

![[2026-11-27-s16-first-visit.png]]
![[2026-11-27-s16-visitor-refused.png]]
![[2026-11-27-s16-owner-access.png]]
![[2026-11-27-s16-imprint.png]]
