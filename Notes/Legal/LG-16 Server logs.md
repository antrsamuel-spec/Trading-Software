---
tags: [legal]
topic: LG-16
---

# LG-16 Server logs

Up: [[Legal Index]] · Group: C. Privacy · Previous: [[LG-15 Hosting chain - your PC, Tailscale, Vercel|LG-15]] · Next: [[LG-17 Requests from people about their data|LG-17]]

> **In plain words:** your server writes no visitor log. That is the most privacy-friendly choice, and it is written down so it stays that way.

## The rule

Logging IP addresses is allowed for security for a short time (often 7–14 days is considered proportionate), but every log must be disclosed and deleted on schedule. Not logging at all avoids the question.

## How it applies to this app

`run.py` starts uvicorn with `--log-level warning`, so successful requests are not logged; only warnings and errors appear in the console window and are lost when it closes. The rate limiter ([[LG-33 Security headers and rate limits]]) keeps a counter per IP address **in memory** only, for at most 15 minutes.

## What the app does

The privacy policy says: no access log on the server; counters in memory for up to 15 minutes; Vercel's and Tailscale's own logs per their policies.

## What you must do

If you ever turn on request logging, update the privacy policy and set a deletion period.

## Sources

- GDPR Art. 5(1)(c) (data minimisation), Art. 5(1)(e) (storage limitation)

## Update 2026-11-30 (D-094)

Your PC keeps no logs about website visitors any more, because visitors never reach it (D-092). Only Vercel's logs remain, under Vercel's privacy policy.
