---
tags: [legal]
topic: LG-19
---

# LG-19 Binance data

Up: [[Legal Index]] · Group: D. Third-party data · Previous: [[LG-18 Yahoo Finance data|LG-18]] · Next: [[LG-20 Deribit data|LG-20]]

> **In plain words:** Binance's free datasets come under a non-commercial licence with strict limits: personal research and non-monetised education only, attribution required, no hosting the data for others. They are owner-only by default; you can open them to visitors only if the site stays non-commercial and educational.

## The rule (Binance Vision Dataset Terms, version 1.0, 26 August 2026)

- § 2.4: anything derived from the datasets, "including charts, models, and derivative analytical indicators", is governed by these terms.
- § 3.1: licence **CC BY-NC-SA 4.0** (attribution, non-commercial, share-alike); § 3.4: commercial use needs a separate written enterprise licence.
- § 4.1: permitted uses are "limited to academic research, non-monetized open educational projects, algorithmic historical backtesting for purely personal non-production research, and non-commercial open-source data science evaluations".
- § 4.3: you shall not "license, sub-license, sell, rent, lease, host, or commercially exploit the Datasets or any derivative real-time or historical data feeds".
- § 4.5: any redistributed derivative work must credit **Binance Vision** and stay under CC BY-NC-SA 4.0.
- § 7: respect rate limits; no scraping that circumvents them.
- § 8.2–8.3: do not imply that Binance endorses the project; do not use the name "Binance" or its trade dress to market consumer-facing software.
- The live REST endpoints (prices, funding, open interest) fall under the general Binance Terms of Use; Binance's FAQ says data may not be used commercially (including sites profiting through advertising) without written consent.

## How it applies to this app

- BTC/ETH candles, every trade behind the footprints, funding, open interest and long/short ratios come from Binance (daily files on data.binance.vision and live endpoints).
- **Your own use** (personal research and backtesting) fits § 4.1.
- **Showing it publicly** is only arguable as a "non-monetized open educational project", and § 4.3 forbids "hosting" the data or derived feeds. The cautious reading: keep it owner-only unless you accept that risk for a strictly non-commercial, educational site ([[F-060 Market data licences do not allow showing the data to the public|F-060]]).
- The app's theme called "Binance Dark" and a Binance-like logo conflict with § 8.3 ([[LG-26 Trademarks and look-alike branding]]).

## What the app does

- Binance data is **owner-only by default**, like Yahoo.
- `config/legal.toml` → `public_data_sources = ["binance"]` opens it to visitors. Then the app shows the required attribution under every chart and result that uses it: "Market data: Binance Vision / Binance, CC BY-NC-SA 4.0, non-commercial use", and the Legal tab carries the licence notice.
- Downloads stay within Binance's rate limits (unchanged: daily files once, cached; live paging paced).
- The theme is renamed and the logo redesigned ([[LG-26 Trademarks and look-alike branding]]).

## What you must do

Decide whether public visitors may see Binance data. If yes: keep the site free of ads, payments and sponsorship, and set `public_data_sources = ["binance"]`.

## Sources

- Binance Vision Dataset Terms: https://data.binance.vision/Binance_Vision-Terms_of_Use.pdf
- Binance FAQ on historical market data: https://www.binance.com/en-BH/support/faq/how-to-download-historical-market-data-on-binance-5810ae42176b4770b880ce1f14932262
- CC BY-NC-SA 4.0: https://creativecommons.org/licenses/by-nc-sa/4.0/

## Update 2026-11-30 (D-094)

Each visitor's browser now downloads Binance data itself, for that visitor's own non-commercial use (D-094). The site shows the CC BY-NC-SA 4.0 attribution under charts and in Data sources, and must stay free and non-commercial. The full list of about 520 perpetuals comes from Binance's public `exchangeInfo` (D-093).
