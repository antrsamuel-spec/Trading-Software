---
tags: [phase]
phase: 11
---

# Phase 11 - Legal

Up: [[Index]] · Session: [[2026-11-27 S16 Legal]] · Verification: [[2026-11-27 S16 Verification]] · Research: [[Legal Index]]

> **In plain words:** the legal duties of a public website, researched topic by topic, and built into the app with protections for the owner's PC.

## What works (verified)
- Legal tab with 12 texts; operator details from `config/legal.toml`; owner-only reminder when details are missing
- First-visit notice, footer links, hypothetical-results line under every result, data credits, public-view banner
- Public visitors: no Yahoo/Deribit/Databento data (Binance optional), read-only, rate limited; local folder paths hidden
- Owner access code: created on first start, printed in the console, sign-in and sign-out on the public site
- Security headers from the server and from Vercel; licence list and legal-text notes generated and checked by `run.py test`
- New logo and tab icon; theme "Gold Dark"

## Limits
- Not a lawyer's review; written for an EU-based, private, non-commercial operator
- Funnel detection relies on the public host name (Tailscale documents no forwarding header); confirm once with Legal → Owner access on the real address
- The Deribit terms page refused automated reading; its personal-use clause is known from Deribit's announcement and search results
- The owner code travels in a header and sits in the browser's local storage; fine for one owner, not a user-account system

## Decisions
[[D-091 Legal framework and public access|D-091]]
