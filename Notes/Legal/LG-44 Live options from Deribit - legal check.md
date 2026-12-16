---
tags: [legal]
date: 2026-12-16
---

# LG-44: Live options from Deribit - legal check

Up: [[Legal Index]] · Decision: [[D-127 Options and stress tests in the browser|D-127]] · Previous: [[LG-43 Economic data - legal check|LG-43]]

> **In plain words:** Deribit was already a source here. Now its live stream is used too, and more is calculated from its prices. Not legal advice.

- **Licence:** as before ([[LG-20 Deribit data|LG-20]]): market data and what is derived from it are for personal use. Each visitor's browser loads them for the visitor's own use (D-094); nothing passes through the operator. The credit stands under every option screen. If the site ever charges money, this must be settled with Deribit first.
- **Fair use:** Deribit's usage policy prefers WebSocket subscriptions, which the app uses, and is stricter with requests without an account (an address may be blocked when there are too many). The app uses one connection and few requests. The policy says nothing about displaying or passing on data; that stays an open question.
- **What the app asks:** one connection per coin on screen, one overview every 30 seconds, live bids and offers only for options on screen (at most 200 per screen). It closes 20 seconds after you leave.
- **Privacy:** the same recipient as before, now with a continuous connection; privacy policy 2.11 says so. The notice names Deribit already, so it does not appear again.
- **Storage:** `risk.v1` keeps the positions you typed in. They are sent to nobody; on the storage page.
- **No advice:** structures are described by what they do, never recommended; "chance" is explained as a price, not a forecast.

Sources: docs.deribit.com (API usage policy, rate limits), read 2026-12-16.
