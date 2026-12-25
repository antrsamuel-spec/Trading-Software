---
tags: [legal]
topic: LG-35
---

# LG-35 Owner checklist

Up: [[Legal Index]] · Group: Finish · Previous: [[LG-34 What never to put on the site|LG-34]]

> **In plain words:** everything that only you can do, in order of importance.

## Before sharing the public address with anyone

- [ ] **Fill in `config/legal.toml`**: name, postal address, email, country, governing law ([[LG-01 Who runs the site]], [[LG-02 Imprint (Impressum)]]).
- [ ] **Note the owner access code** shown when the app starts (or in `%LOCALAPPDATA%\TradingSoftware\access_code.txt`), enter it once on the public site ([[LG-32 Public visitors - owner-only data and read-only]]).
- [ ] **Open the public address once and check Legal → Owner access says "public visitor"** before you sign in.
- [ ] **Decide about Binance data** for visitors: keep owner-only (default) or set `public_data_sources = ["binance"]` for a strictly non-commercial educational site ([[LG-19 Binance data]]).

## Soon

- [ ] Read Deribit's terms clause 4.6 once ([[LG-20 Deribit data]]).
- [ ] Check Vercel's Data Processing Addendum covers your account ([[LG-15 Hosting chain - your PC, Tailscale, Vercel]]).
- [ ] If your home address must not be public: arrange an imprint address service ([[LG-02 Imprint (Impressum)]]).

## Ongoing

- [ ] Read the imprint email; answer data requests within a month ([[LG-17 Requests from people about their data]]).
- [ ] Keep the site free of ads and payments, or follow [[LG-30 Making money from the site]] first.
- [ ] After changing a legal text: raise its version in `config/legal.toml`.
- [ ] Stop Funnel when the site is not needed.

## Optional

- [ ] A short review by a lawyer in your country (recommended if the site gets real traffic).

## Update 2026-11-30 (D-094)

- [ ] Fill in `config/legal.toml` [operator] as before; it is now built into the website too.
- [ ] Make sure the Vercel project builds with files outside `frontend/` ([[Needs Owner]]).
- [ ] You no longer need `python run.py` or Tailscale Funnel for the website.
- [ ] Keep the site free and non-commercial (Binance licence).

## Update 2026-12-25 (D-144)

- [ ] Before the site ever earns money: ask the IMF (copyright@imf.org) for permission to show the ship counts, or remove them ([[LG-46 Options desk and world page - legal check]]).
