---
tags: [legal]
topic: LG-15
---

# LG-15 Hosting chain - your PC, Tailscale, Vercel

Up: [[Legal Index]] · Group: C. Privacy · Previous: [[LG-14 Browser storage, cookies and consent|LG-14]] · Next: [[LG-16 Server logs|LG-16]]

> **In plain words:** a visit travels from the visitor's browser to Vercel, then through Tailscale's relay to your PC. Each step sees the visitor's IP address, so each is named in the privacy policy.

## The chain

1. **Vercel** (Vercel Inc., USA) serves the interface files and forwards every `/api/...` request to your engine ([[D-089 Vercel hosts the interface, the engine stays on the PC|D-089]]). Vercel sees IP addresses and keeps request logs for its own operation and security.
2. **Tailscale Funnel** (Tailscale Inc., USA) relays the connection to your PC. The connection is encrypted end to end (HTTPS is terminated on your PC); Tailscale sees connection metadata such as IP addresses.
3. **Your PC** answers the request. It sees the visitor's IP address (or Vercel's) for the moment of the request.

## GDPR view

- Vercel and Tailscale act as **processors** (or independent providers) for delivering the site. Both publish data processing terms that form part of their customer terms.
- Both are US companies: transfers rely on the EU–US Data Privacy Framework where certified, otherwise on standard contractual clauses in their terms.

## What the app does

The privacy policy names both, explains the chain and links to their privacy policies.

## What you must do

- In your Vercel account, check that the Data Processing Addendum applies to your plan (Vercel offers it in its terms) and keep a copy.
- Do not enable Vercel Web Analytics or Speed Insights without updating the privacy policy (they are off now).

## Sources

- Vercel Privacy Policy and DPA: https://vercel.com/legal/privacy-policy, https://vercel.com/legal/dpa
- Tailscale Funnel: https://tailscale.com/kb/1223/
- Tailscale Privacy Policy: https://tailscale.com/privacy-policy

## Update 2026-11-30 (D-094)

The chain is now one step: **Vercel** delivers static files. Tailscale Funnel and your PC are no longer involved in the website (they matter only if you use `python run.py` locally). Market data requests go from the visitor's browser straight to Binance and Deribit (D-094).
