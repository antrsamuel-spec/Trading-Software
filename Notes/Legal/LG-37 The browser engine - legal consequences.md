---
tags: [legal]
topic: LG-37
---

# LG-37 The browser engine - legal consequences

Up: [[Legal Index]] · Group: G. Safety · Decision: [[D-094 Direct connections, consent first, new legal model|D-094]] · Previous: [[LG-36 Improvements made in the app|LG-36]]

> **In plain words:** now that the program runs in each visitor's browser and fetches data itself, you no longer pass market data or visitors' requests through your hands. That removes most of the data-licence and server-log questions, and adds one duty: tell visitors that their browser will talk to Binance and Deribit.

## What changed (2026-11-30)

| Before (D-089, D-091) | Now (D-092, D-094) |
|---|---|
| Vercel forwarded every request through Tailscale Funnel to your PC | Vercel only delivers files; nothing reaches your PC |
| Your PC downloaded data and showed it to visitors (redistribution) | Each visitor's browser downloads data for that visitor's own use |
| Licensed data hidden from visitors, owner code to unlock | Same data for everyone; no owner code in the interface |
| Your PC saw visitors' IP addresses; rate limits; read-only rules | You process no visitor data; saved work stays in each browser |

## Data licences

- **Binance Vision / market data** (CC BY-NC-SA 4.0, non-commercial): the visitor fetches and uses it for personal research or non-monetised education, which the licence allows; the site keeps the attribution and stays non-commercial ([[LG-19 Binance data|LG-19]], [[LG-30 Making money from the site|LG-30]]).
- **Deribit** (personal use): each visitor's own use ([[LG-20 Deribit data|LG-20]]).
- **Yahoo and Databento:** not used by the website ([[LG-18 Yahoo Finance data|LG-18]], [[LG-21 Databento data|LG-21]]).
- Caveat: the site is still a tool built to fetch the data. Keep it free and non-commercial, keep the attribution, and do not add caching or relaying servers.

## Privacy

- The visitor's IP address goes to **Vercel** (files) and, after confirming the notice, to **Binance** and **Deribit** (independent controllers, outside the EU). The notice and privacy policy say so before it happens ([[LG-12 What personal data the site handles|LG-12]], [[LG-13 Privacy policy contents|LG-13]]).
- **IndexedDB** holds the engine's cache and the visitor's saved work: strictly necessary, no consent banner needed, listed under Browser storage ([[LG-14 Browser storage, cookies and consent|LG-14]]).
- **Availability:** Binance is restricted in some countries (e.g. the USA); the terms say the data may not load there, and the error message says so too.

## Software

Pyodide (MPL-2.0) and CPython (PSF-2.0) are delivered unchanged; the licence page names them and all 22 Python packages ([[LG-23 Open-source licences|LG-23]]).

## Verified

[[2026-11-30 S17 Verification]]: no third-party request before the notice is confirmed; afterwards only the site, Binance and Deribit are contacted.
