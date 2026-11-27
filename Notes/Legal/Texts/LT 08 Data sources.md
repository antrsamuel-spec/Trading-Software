---
tags: [legal, legal-text]
legal_text: data-sources
source: frontend/src/legal/docs/08-data-sources.legal
---

# Data sources

> **In plain words:** Where the market data comes from, its licences, and why some of it is only shown to the site owner.

Up: [[Legal Texts Index]] · Previous: [[LT 07 Browser storage|Browser storage]] · Next: [[LT 09 Open-source licences|Open-source licences]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

The site does not create market data. It retrieves it from the providers below, each under its own terms. Data is shown for research and education only, may be delayed, incomplete or wrong, and **must not be copied, resold or redistributed** from this site.

| Provider | Data | Licence and use on this site |
|---|---|---|
| **Yahoo Finance** (via the open-source yfinance library) | Futures prices: ES, NQ, YM, RTY | Yahoo's terms permit personal, non-commercial use and forbid redistribution without written permission. **Shown to the site owner only.** |
| **Binance** (Binance Vision datasets and public market data) | Bitcoin and Ether prices, individual trades (footprints), funding, open interest, long/short ratios | Binance Vision Dataset Terms: Creative Commons BY-NC-SA 4.0, non-commercial use only. «either "Shown to all visitors for non-commercial education, with attribution" or "Shown to the site owner only", depending on public_data_sources» |
| **Deribit** | Bitcoin and Ether options (gamma levels), DVOL volatility index | Deribit's terms limit market data and data derived from it to personal use. **Shown to the site owner only.** |
| **Databento** (not active) | CME futures data | Licensed per user. **Owner only** if ever enabled. |

## Attribution

- Market data: Binance Vision / Binance. Licensed under CC BY-NC-SA 4.0 (creativecommons.org/licenses/by-nc-sa/4.0). Derived charts and indicators shown here are shared under the same licence, for non-commercial use, with no endorsement by Binance.
- Options data: Deribit.
- Futures prices: Yahoo Finance, for the site owner's personal use.
- yfinance is an independent open-source project, not affiliated with or endorsed by Yahoo.

## Why some data is owner-only

Visitors of the public site do not see data whose licence allows only the site owner's personal use. The owner sees everything on their own computer or after signing in ([[LT 12 Owner access|Owner access]]). This keeps the site within its data providers' terms.

No provider endorses, sponsors or is affiliated with this site ([[LT 10 Trademarks|Trademarks]]).
