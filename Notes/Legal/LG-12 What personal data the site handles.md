---
tags: [legal]
topic: LG-12
---

# LG-12 What personal data the site handles

Up: [[Legal Index]] · Group: C. Privacy · Previous: [[LG-11 Age and audience|LG-11]] · Next: [[LG-13 Privacy policy contents|LG-13]]

> **In plain words:** the site collects no names, accounts or analytics. Only the technical minimum reaches the servers: IP addresses in transit, and settings that stay in the visitor's own browser.

## What was checked (reading every file)

| Where | Personal data? | Finding |
|---|---|---|
| Frontend code | No requests to any third party; fonts are bundled (no Google Fonts); no analytics, no tracking pixels, no external links that load automatically | OK |
| Browser storage | `appearance.v1`, `academy.v1`, `academy.guideSide`, `research.trials`; new: `legal.ack`, `access.code` | Settings only, never sent anywhere except the owner code ([[LG-14 Browser storage, cookies and consent]]) |
| Your server (uvicorn) | Sees each visitor's IP address while answering; started with `--log-level warning`, so **no access log** is written | OK ([[LG-16 Server logs]]) |
| API responses | `/api/builder/strategies` and `/api/portfolios` returned the full folder path on your PC, which contains your Windows user name | **Fixed**: hidden from public visitors ([[F-061 Public API answers showed a local folder path|F-061]]) |
| Strategies and portfolios saved by visitors | Free text (names, descriptions) a visitor types would be stored on your PC | **Fixed**: public visitors cannot save ([[LG-32 Public visitors - owner-only data and read-only]]) |
| Requests to Yahoo, Binance, Deribit | Made by your server, not the visitor's browser; contain no visitor data | OK |
| Vercel | Processes visitor IP addresses and request logs as hosting provider | Disclose ([[LG-15 Hosting chain - your PC, Tailscale, Vercel]]) |
| Tailscale Funnel | Relays the encrypted connection; sees IP addresses | Disclose (same note) |

## Conclusion

The site processes only **technical connection data** (IP address, time, requested page, browser type) for the purpose of delivering the site and keeping it secure. Legal basis: legitimate interest (GDPR Art. 6(1)(f)). No consent banner is needed ([[LG-14 Browser storage, cookies and consent]]), but a privacy policy is ([[LG-13 Privacy policy contents]]).

## Sources

- GDPR Art. 4(1) (IP addresses can be personal data: CJEU C-582/14 *Breyer*), Art. 6(1)(f)

## Update 2026-11-30 (D-094)

The website no longer runs on your PC (D-092): you process no visitor data at all. Vercel sees requests for the site's files; after the first-visit notice, the visitor's browser contacts Binance and Deribit directly, which see the IP address. See [[LG-37 The browser engine - legal consequences|LG-37]].
