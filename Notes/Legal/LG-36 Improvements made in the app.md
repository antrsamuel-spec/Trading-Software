---
tags: [legal]
topic: LG-36
---

# LG-36 Improvements made in the app

Up: [[Legal Index]] · Previous: [[LG-35 Owner checklist|LG-35]] · Decision: [[D-091 Legal framework and public access|D-091]] · Verification: [[2026-11-27 S16 Verification]]

> **In plain words:** what changed in the app because of the legal review, each with the topic note that explains why.

| Change | Why (note) | Where |
|---|---|---|
| **Legal tab** (scales icon above the Academy cap): overview, imprint, terms, risk and no advice, hypothetical performance, privacy policy, browser storage, data sources, licences, trademarks, accessibility, owner access | [[LG-02 Imprint (Impressum)]], [[LG-04 Terms of use]], [[LG-13 Privacy policy contents]] and others | `frontend/src/legal/` |
| Your details read from **`config/legal.toml`**; missing fields marked; a reminder only you see | [[LG-01 Who runs the site]] | `config/legal.toml`, `/api/legal` |
| **First-visit notice** (education only, high risk, simulated results), again after the terms change | [[LG-04 Terms of use]], [[LG-06 Risk disclosure]] | `Notices.tsx` |
| **Footer links** to imprint, terms, risk, privacy, licences on every page; copyright line | [[LG-02 Imprint (Impressum)]], [[LG-27 Copyright of your own content]] | `Notices.tsx` |
| **Hypothetical-results line** under every Backtest, Optimize, Robustness, Portfolio and Research result | [[LG-07 Hypothetical performance]] | five tabs |
| **Data credits** under charts, footprints and gamma (Yahoo, Binance CC BY-NC-SA 4.0, Deribit) | [[LG-22 Attribution summary]] | Chart tab |
| **Owner-only data**: Yahoo, Deribit, Databento never public; Binance optional | [[LG-18 Yahoo Finance data]], [[LG-19 Binance data]], [[LG-20 Deribit data]] | `src/tradinglab/legal.py` |
| **Read-only public site** and **owner access code** (created on first start, printed in the console) | [[LG-32 Public visitors - owner-only data and read-only]] | `legal.py`, Legal → Owner access |
| **Rate limits** (300 requests/5 min, 10 wrong codes/15 min) | [[LG-33 Security headers and rate limits]] | `legal.py` |
| **Security headers** on the server and on Vercel (CSP, no framing, no referrer, permissions off) | [[LG-33 Security headers and rate limits]] | `legal.py`, `frontend/vercel.json` |
| **Local folder paths hidden** from visitors | [[LG-12 What personal data the site handles]] | builder and portfolio routes |
| **Public-view banner**; visitors land in the Academy when no data is public | [[LG-32 Public visitors - owner-only data and read-only]] | `App.tsx` |
| **"Clear all data stored by this site"** button and a key-by-key list | [[LG-14 Browser storage, cookies and consent]] | Legal → Browser storage |
| **Licence list** generated from the lock files, with the TradingView notice | [[LG-23 Open-source licences]], [[LG-24 TradingView Lightweight Charts attribution]] | `scripts/licenses.py` |
| Theme **"Binance Dark" → "Gold Dark"**; **new logo and tab icon** (three rising candles) | [[LG-26 Trademarks and look-alike branding]] | `theme.ts`, `Icons.tsx`, `index.html` |
| Legal texts **copied to the vault** and checked by the test run | [[LG-00 Read this first - not legal advice]] | `scripts/legal_texts.ts`, [[Legal Texts Index]] |
| **Browser check of the public site** (`scripts/public_check.mjs`): visitor view, sign-in, sign-out | [[LG-32 Public visitors - owner-only data and read-only]] | `scripts/` |

## What did not change (already fine)

- No cookies, analytics, ads or third-party requests from the browser; fonts bundled ([[LG-25 Fonts]]).
- No access log on the server ([[LG-16 Server logs]]).
- No-advice footer and example-strategy notices; ESTIMATE labels on gamma ([[LG-05 No investment advice]], [[LG-08 Estimates and models]]).
- TradingView logo on every chart ([[LG-24 TradingView Lightweight Charts attribution]]).
