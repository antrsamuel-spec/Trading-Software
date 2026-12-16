---
tags: [legal, legal-text]
legal_text: data-sources
source: frontend/src/legal/docs/08-data-sources.legal
---

# Data sources

> **In plain words:** Where the market data comes from, who fetches it, and the terms that apply to it.

Up: [[Legal Texts Index]] · Previous: [[LT 07 Browser storage|Browser storage]] · Next: [[LT 09 Open-source licences|Open-source licences]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

The site does not create, store or send market data. The program running in **your browser** downloads it **directly** from the providers below, for **your own personal, non-commercial research and education**. Their terms apply to that use; you may not copy, resell or redistribute the data. Data may be delayed, incomplete or wrong.

| Provider | Data | Terms |
|---|---|---|
| **Binance** (Binance Vision datasets and public market data, USD-M perpetual futures) | Prices, individual trades (footprints), live prices and trades, the order book, its live stream and its daily depth archive (liquidity heatmaps), funding, open interest, long/short ratios, the list of markets with opening and closing dates | Binance Vision Dataset Terms: Creative Commons BY-NC-SA 4.0, non-commercial use only (academic research, non-monetised education, personal backtesting); Binance Terms of Use for live data |
| **Deribit** | Bitcoin and Ether options (gamma levels, expiry calendar), DVOL volatility index | Deribit's terms limit market data and data derived from it to personal use |
| **CoinLore** (public API) | How many coins exist: circulating, total and maximum supply, and the coin's name | CoinLore offers the API free for websites and asks for a visible link; its general terms otherwise reserve copying of its content. Offered as is, without a guarantee of accuracy |
| **Newsrooms' public posts on Bluesky** (Reuters, Bloomberg, Associated Press, CNBC, Wall Street Journal, Financial Times, New York Times, NBC News, CNN, Axios, Politico, Business Insider, MarketWatch, Federal Reserve, Decrypt) | Headline, short summary and link | The texts belong to the newsrooms. Your browser shows what they posted publicly, with a link to the source; nothing is stored or passed on |
| **US Federal Reserve, Bureau of Labor Statistics, Bureau of Economic Analysis** | Dates of official announcements in the calendar. They are stored in the program; your browser does not contact these offices | Published by the US government. Dates can change; the official pages decide |

**Availability.** Binance's services are restricted in some countries (for example the USA and others listed in Binance's terms). Where Binance cannot be reached, the market list and charts do not load. Using the site does not create any relationship between you and Binance or Deribit, and does not make you their customer.

## Attribution

- Market data: Binance Vision / Binance. Licensed under CC BY-NC-SA 4.0 (creativecommons.org/licenses/by-nc-sa/4.0). Charts and indicators derived from it are shown under the same licence, for non-commercial use, with no endorsement by Binance.
- Options data and DVOL: Deribit.
- Coin supply: Data provided by CoinLore (coinlore.com).

No provider or newsroom endorses, sponsors or is affiliated with this site ([[LT 10 Trademarks|Trademarks]]).
