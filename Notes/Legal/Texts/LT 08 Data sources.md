---
tags: [legal, legal-text]
legal_text: data-sources
source: frontend/src/legal/docs/08-data-sources.legal
---

# Data sources

> **In plain words:** Where the market data comes from, who fetches it, and the terms that apply to it.

Up: [[Legal Texts Index]] · Previous: [[LT 07 Browser storage|Browser storage]] · Next: [[LT 09 Open-source licences|Open-source licences]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

The site does not create or store market data, and passes on only one public file, the US Treasury's yields. The program running in **your browser** downloads it **directly** from the providers below, for **your own personal, non-commercial research and education**. Their terms apply to that use; you may not copy, resell or redistribute the data. Data may be delayed, incomplete or wrong.

| Provider | Data | Terms |
|---|---|---|
| **Binance** (Binance Vision datasets and public market data, USD-M perpetual futures and the spot market) | Prices (also of delisted coins), individual trades (footprints), live prices and trades, the order book, its live stream and its daily depth archive (liquidity heatmaps), funding, open interest, long/short ratios, the list of markets with opening and closing dates | Binance Vision Dataset Terms: Creative Commons BY-NC-SA 4.0, non-commercial use only (academic research, non-monetised education, personal backtesting); Binance Terms of Use for live data |
| **Deribit** | Options of BTC, ETH, SOL, XRP, HYPE, AVAX and TRX (chain, calculator, volatility surface, stress tests, gamma levels, expiry calendar), DVOL volatility index | Deribit's terms limit market data and data derived from it to personal use |
| **CoinLore** (public API) | How many coins exist: circulating, total and maximum supply, and the coin's name | CoinLore offers the API free for websites and asks for a visible link; its general terms otherwise reserve copying of its content. Offered as is, without a guarantee of accuracy |
| **Bank for International Settlements (BIS)** | Key rates of central banks, inflation, debt, house prices, currency strength | Use is unrestricted if the BIS is named as the source and nobody pays extra for it; no endorsement |
| **European Central Bank** | Yields of euro area government bonds; reference exchange rates (loaded through Frankfurter) | Free use if the ECB is named as the source and changes are stated |
| **Frankfurter** (frankfurter.dev) | Passes on the ECB's reference exchange rates | Free, also for commercial use; no guarantee |
| **US Bureau of Labor Statistics** | US inflation, jobs, pay and producer prices | Public domain. BLS.gov cannot vouch for the data or analyses derived from these data after the data have been retrieved from BLS.gov |
| **US Department of the Treasury** | Yields of US government bonds. This site's host fetches the public file for you | Public domain |
| **Newsrooms' public posts on Bluesky** (Reuters, Bloomberg, Associated Press, CNBC, Wall Street Journal, Financial Times, New York Times, NBC News, CNN, Axios, Politico, Business Insider, MarketWatch, Federal Reserve, Decrypt) | Headline, short summary and link | The texts belong to the newsrooms. Your browser shows what they posted publicly, with a link to the source; nothing is stored or passed on |
| **US Federal Reserve, Bureau of Labor Statistics, Bureau of Economic Analysis, European Central Bank, Bank of England, Bank of Japan** | Dates of official announcements in the calendar. They are stored in the program | Published by these offices. Dates can change; the official pages decide |

**Availability.** Binance's services are restricted in some countries (for example the USA and others listed in Binance's terms). Where Binance cannot be reached, the market list and charts do not load. Using the site does not create any relationship between you and Binance or Deribit, and does not make you their customer.

## Attribution

- Market data: Binance Vision / Binance. Licensed under CC BY-NC-SA 4.0 (creativecommons.org/licenses/by-nc-sa/4.0). Charts and indicators derived from it are shown under the same licence, for non-commercial use, with no endorsement by Binance.
- Options data and DVOL: Deribit. Fair prices, Greeks, volatility by delta, chances and stress results are calculated by this program.
- Coin supply: Data provided by CoinLore (coinlore.com).
- Economic figures: BIS (data.bis.org), European Central Bank (data.ecb.europa.eu), Frankfurter (frankfurter.dev), US Bureau of Labor Statistics (bls.gov), US Department of the Treasury (home.treasury.gov). Yearly and monthly changes, differences and cross rates are calculated by this program.

No provider, office or newsroom endorses, sponsors or is affiliated with this site ([[LT 10 Trademarks|Trademarks]]).
