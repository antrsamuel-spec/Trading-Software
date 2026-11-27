---
tags: [legal]
topic: LG-13
---

# LG-13 Privacy policy contents

Up: [[Legal Index]] · Group: C. Privacy · Previous: [[LG-12 What personal data the site handles|LG-12]] · Next: [[LG-14 Browser storage, cookies and consent|LG-14]]

> **In plain words:** the GDPR lists what a privacy policy must say. The app's privacy policy covers each point for this site.

## The rule (GDPR Art. 13)

When personal data is collected, the controller must tell people:

1. identity and contact details of the controller;
2. purposes and legal basis of each processing;
3. legitimate interests relied on;
4. recipients (hosting providers and so on);
5. transfers outside the EU and the safeguards;
6. how long data is kept;
7. their rights: access, rectification, erasure, restriction, portability, objection;
8. the right to complain to a supervisory authority;
9. whether providing data is required;
10. automated decision-making (none here).

A data protection officer is not needed for a private individual running a small site (Art. 37, § 38 BDSG).

## What the app's privacy policy says

| Point | Content |
|---|---|
| Controller | You, from `config/legal.toml` |
| Processing | Delivering the site (IP, time, request, browser) on your PC, through Tailscale Funnel and Vercel; protecting the server (rate limits keep a counter per IP in memory for minutes) |
| Legal basis | Art. 6(1)(f): operating a secure website |
| Recipients | Vercel Inc. (hosting the interface and forwarding requests), Tailscale Inc. (encrypted relay) |
| Transfers | Both are US companies; transfers rely on the EU–US Data Privacy Framework where the provider is certified, otherwise standard contractual clauses in their terms |
| Retention | Your server keeps no access log; rate-limit counters are deleted after minutes; Vercel and Tailscale per their policies |
| Browser storage | Listed key by key, stays in the browser ([[LG-14 Browser storage, cookies and consent]]) |
| Rights | All Art. 15–21 rights, and the right to complain to a supervisory authority |
| No obligation | No data needs to be provided; no accounts |
| No profiling | No automated decisions, no analytics, no advertising |
| Data sources | Market data comes from Yahoo, Binance, Deribit; no visitor data is sent to them |

## What you must do

- Fill in `config/legal.toml` so the controller is named.
- If you add analytics, a contact form, ads or accounts later, the policy must be extended **before** going live.

## Sources

- GDPR Art. 13, 37; § 38 BDSG
- European Commission, EU–US Data Privacy Framework (adequacy decision of 10 July 2023)
