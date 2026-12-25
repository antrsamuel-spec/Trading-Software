---
tags: [legal]
topic: LG-33
---

# LG-33 Security headers and rate limits

Up: [[Legal Index]] · Group: G. Safety · Previous: [[LG-32 Public visitors - owner-only data and read-only|LG-32]] · Next: [[LG-34 What never to put on the site|LG-34]]

> **In plain words:** standard browser security settings and a request limit protect visitors and your PC from common attacks and overload.

## What was added

**Security headers** (on your server and on Vercel):

| Header | Effect |
|---|---|
| `Content-Security-Policy` | The page may only load its own scripts, styles, fonts and data (fonts also as embedded `data:` files, which the build creates); blocks injected scripts and framing |
| `X-Content-Type-Options: nosniff` | Browsers do not guess file types |
| `Referrer-Policy: no-referrer` | No address leaks to other sites when following a link |
| `X-Frame-Options: DENY` | Other sites cannot embed the app (clickjacking) |
| `Permissions-Policy` | Camera, microphone, location and similar are switched off |
| `Cross-Origin-Opener-Policy: same-origin` | Isolates the page from other windows |

**Rate limits** for public visitors (in memory only):
- 300 requests per 5 minutes per address; beyond that "too many requests" with a waiting time.
- 10 wrong owner codes per 15 minutes per address.

**Error answers** never contain local paths or program internals for public visitors.

## Why

Your PC is on the internet through Funnel. The limits stop one visitor from tying it up with heavy downloads or backtests, which also protects your standing with the data providers' rate limits ([[LG-19 Binance data]], [[LG-20 Deribit data]]).

## What you must do

Nothing. Keep Windows and the app updated, and stop Funnel when you do not need the site (`tailscale funnel --bg off` or `tailscale funnel reset`).

## Sources

- OWASP Secure Headers Project: https://owasp.org/www-project-secure-headers/

## Update 2026-11-30 (D-094)

CSP updated for the browser engine: `script-src 'self' 'wasm-unsafe-eval'`, `worker-src 'self'`, `connect-src` limited to the site, Binance and Deribit. Rate limits apply only to the local server; the website has no server to limit.

## Update 2026-12-25 (D-144)

Nine addresses were added to `connect-src` for the world page and the rates. A test (`tests/test_legal.py`) now compares three lists: the addresses in the interface's code, the header and the privacy policy ([[F-100 One address of Binance was missing in the privacy policy|F-100]]).
