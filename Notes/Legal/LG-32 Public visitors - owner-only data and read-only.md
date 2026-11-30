---
tags: [legal]
topic: LG-32
---

# LG-32 Public visitors - owner-only data and read-only

Up: [[Legal Index]] · Group: G. Safety · Previous: [[LG-31 Hosting terms - Vercel and Tailscale|LG-31]] · Next: [[LG-33 Security headers and rate limits|LG-33]]

> **In plain words:** visitors reach a server on your PC. Without limits they could have saved files on it, read your folder paths and viewed data you may only use yourself. Public visitors now get a read-only view without licensed data; you keep full access with a private code.

## What the review found

- **Writes**: anyone on the public site could save and delete strategies and portfolios, writing files into the project folder on your PC ([[F-063 Public visitors could save and delete files on the owner's PC|F-063]]).
- **Paths**: two answers showed the full local folder path, which contains your Windows user name ([[F-061 Public API answers showed a local folder path|F-061]]).
- **Licensed data**: Yahoo, Binance and Deribit data reached anyone ([[F-060 Market data licences do not allow showing the data to the public|F-060]]).

## How the app tells you apart from visitors

A request counts as **local** only if it comes from your own computer (127.0.0.1), asks for `localhost`/`127.0.0.1`, and carries no forwarding headers. Requests through Vercel carry Vercel's forwarding headers; requests through Tailscale Funnel ask for your `*.ts.net` address. Anything else is a **public visitor**. **Legal → Owner access** shows how the server sees you, so you can check it yourself on the public address.

## Rules for public visitors

| Feature | Public visitor | Owner (local, or with the code) |
|---|---|---|
| Academy, Legal pages, Appearance | Yes | Yes |
| Yahoo data (ES, NQ, YM, RTY) and Databento | No: "licensed for the owner's personal use" | Yes |
| Deribit data (gamma, DVOL) | No | Yes |
| Binance data (BTC, ETH, footprints, positioning) | No by default; yes if `public_data_sources = ["binance"]` | Yes |
| Saving or deleting strategies and portfolios | No (read-only) | Yes |
| Local folder paths | Hidden | Shown locally only |

## The owner access code

- Created automatically the first time the app starts (a random 26-character code), saved in `%LOCALAPPDATA%\TradingSoftware\access_code.txt`, outside OneDrive and outside the repository, and shown in the console window when the app starts. Or set your own with the environment variable `TRADING_ACCESS_CODE`.
- On the public site: **Legal → Owner access**, enter the code once; this browser remembers it. "Sign out" removes it.
- Wrong codes are limited to 10 tries per 15 minutes per address.

## What you must do

- Keep the code private; if it leaks, delete `access_code.txt` and restart (a new code is created).
- Open your public address once and check that **Legal → Owner access** says "public visitor" before entering the code.

## Sources

- Tailscale Serve/Funnel headers: https://tailscale.com/kb/1312/serve

## Update 2026-11-30 (D-094)

On the website these rules no longer apply: visitors fetch data themselves, and saved work stays in their own browser, so nothing on your PC can be read or changed (D-094). The rules still protect the API of `python run.py` if you ever expose it.
