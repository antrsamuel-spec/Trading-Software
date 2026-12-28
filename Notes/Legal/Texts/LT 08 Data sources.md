---
tags: [legal, legal-text]
legal_text: data-sources
source: frontend/src/legal/docs/08-data-sources.legal
---

# Data sources

> **In plain words:** Where the market data comes from, who fetches it, and the terms that apply to it.

Up: [[Legal Texts Index]] · Previous: [[LT 07 Browser storage|Browser storage]] · Next: [[LT 09 Open-source licences|Open-source licences]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

The site does not create or store market data. It passes on only public files of US offices: the Treasury's yields and the newest week of oil and gas, and it delivers ten years of US price and energy figures with the program. For everything else, the program running in **your browser** downloads it **directly** from the providers below, for **your own personal, non-commercial research and education**. Their terms apply to that use; you may not copy, resell or redistribute the data. Data may be delayed, incomplete or wrong.

| Provider | Data | Terms |
|---|---|---|
| **Binance** (Binance Vision datasets and public market data, USD-M perpetual futures and the spot market) | Prices of all its contracts: on coins (also delisted ones), stocks, funds, metals, energy and currencies; individual trades (footprints), live prices and trades, the order book, its live stream and its daily depth archive (liquidity heatmaps), funding and dividend payments, open interest, long/short ratios, the list of markets with opening and closing dates | Binance Vision Dataset Terms (version 1.1, 21 December 2026): Creative Commons BY-NC-SA 4.0, non-commercial use; in addition, personal trading on your own account with your own funds, never for others' money; no offering the data to others for their own use; Binance Terms of Use |
| **Deribit** | Options of BTC, ETH, SOL, XRP, HYPE, AVAX and TRX (chain, trades, calculator, volatility surface, stress tests, gamma and what follows from it, expiry calendar), DVOL volatility index | Deribit's terms limit market data and data derived from it to personal use |
| **CoinLore** (public API) | How many coins exist: circulating, total and maximum supply, and the coin's name | CoinLore offers the API free for websites and asks for a visible link; its general terms otherwise reserve copying of its content. Offered as is, without a guarantee of accuracy |
| **Bank for International Settlements (BIS)** | Key rates of central banks, inflation, debt, house prices, currency strength | Use is unrestricted if the BIS is named as the source and nobody pays extra for it; no endorsement. While the BIS cannot be reached, a dated copy of these figures kept with the program is shown, with its date |
| **European Central Bank** | Yields of euro area government bonds; reference exchange rates (loaded through Frankfurter) | Free use if the ECB is named as the source and changes are stated |
| **Frankfurter** (frankfurter.dev) | Passes on the ECB's reference exchange rates | Free, also for commercial use; no guarantee |
| **US Bureau of Labor Statistics** | US inflation with its parts and weights, jobs, pay and producer prices. Ten years come with the program, newer months are loaded | Public domain. BLS.gov cannot vouch for the data or analyses derived from these data after the data have been retrieved from BLS.gov |
| **US Department of the Treasury** | Yields of US government bonds, also after inflation. This site's host fetches the public files for you | Public domain |
| **Federal Reserve Bank of New York** | The Fed's key rate (the target range published with the Effective Federal Funds Rate), the securities the Federal Reserve holds and its overnight reverse repo, since 2023 | Subject to the Terms of Use posted at newyorkfed.org. The New York Fed is not responsible for publication of the rate or of these figures by this site, does not sanction or endorse any particular republication, and has no liability for your use |
| **US Department of the Treasury, Fiscal Data** | The Treasury's cash account at the Federal Reserve (Daily Treasury Statement), since 2023 | Offered free and without restriction, also for commercial use |
| **alternative.me** | The crypto fear and greed index, daily, since 2023 | Free to use, commercial use too, on the condition that alternative.me is named right next to the figures |
| **Wikimedia Foundation** | How often the article about a market was opened on the English Wikipedia, daily, since June 2022 (the first months only serve the averages) | CC0 |
| **DBnomics** (db.nomics.world) | Passes on growth and the prices of private spending of the US Bureau of Economic Analysis | Free access; the figures themselves are public domain |
| **US Commodity Futures Trading Commission (CFTC)** | Commitments of Traders: how long or short each group of traders is in futures, since 2023 | Public domain; the CFTC asks to be named as the source and does not endorse this site |
| **US Energy Information Administration (EIA)** | Oil and gas in storage, production, trade and use, by week. Ten years come with the program, this site's host fetches the newest week for you | Public domain |
| **NASA** (GIBS, EONET) | Satellite pictures of the earth, lights at night, open storms | Free to use; NASA asks to be named and does not endorse this site |
| **US Geological Survey** | Earthquakes from magnitude 4.5 of the past seven days | Public domain |
| **International Monetary Fund, PortWatch** | How many ships and tankers pass 28 straits and canals, by day | The IMF allows free use of its published data if it is named as the source; **commercial use needs its permission** |
| **Fintraffic / digitraffic.fi** (Finland) | Position, size and destination of ships in the Baltic Sea, live | Creative Commons BY 4.0 |
| **Copernicus Sentinel-2** (European Union, ESA), prepared by Element 84 and stored by Amazon's open-data programme | Pictures of ports from space, 10 metres to a point | Free, full and open; the source must be named |
| **Newsrooms' public posts on Bluesky** (Reuters, Bloomberg, Associated Press, CNBC, Wall Street Journal, Financial Times, New York Times, NBC News, CNN, Axios, Politico, Business Insider, MarketWatch, Decrypt) **and authorities** (Federal Reserve, New York Fed, European Central Bank, Bundesbank, European Commission, International Energy Agency) | Headline, short summary and link | The texts belong to those who wrote them. Your browser shows what they posted publicly, with a link to the source; nothing is stored or passed on |
| **Stock exchanges in the USA, Korea, Hong Kong, Taiwan and China, and the companies listed there** | Opening hours, holidays and share splits. They are stored in the program; no prices come from these exchanges | Public facts, compared with Binance's own trading schedule. They can change |
| **US Federal Reserve, Bureau of Labor Statistics, Bureau of Economic Analysis, European Central Bank, Bank of England, Bank of Japan** | Dates of official announcements in the calendar. They are stored in the program | Published by these offices. Dates can change; the official pages decide |

**Availability.** Binance's services are restricted in some countries (for example the USA and others listed in Binance's terms). Where Binance cannot be reached, the market list and charts do not load. Using the site does not create any relationship between you and Binance or Deribit, and does not make you their customer.

**Not for navigation.** Ship positions, the numbers of ships, sea lanes and satellite pictures are for information only. Ships can switch their signals off, signals can be disturbed, and pictures are days old. The sea lanes on the globe are the shortest ways by water, calculated by this program, not measured traffic.

## Attribution

- Market data: Binance Vision / Binance. Licensed under CC BY-NC-SA 4.0 (creativecommons.org/licenses/by-nc-sa/4.0). Charts and indicators derived from it are shown under the same licence, for non-commercial use, with no endorsement by Binance.
- Options data and DVOL: Deribit. Fair prices, Greeks, volatility by delta, chances and stress results are calculated by this program.
- Coin supply: Data provided by CoinLore (coinlore.com).
- Economic figures: BIS (data.bis.org), European Central Bank (data.ecb.europa.eu), Frankfurter (frankfurter.dev), US Bureau of Labor Statistics (bls.gov), US Department of the Treasury (home.treasury.gov), Federal Reserve Bank of New York (newyorkfed.org), US Bureau of Economic Analysis (bea.gov) through DBnomics (db.nomics.world), US Energy Information Administration (eia.gov). Fear and greed index: alternative.me. Page views: Wikimedia. Dollar liquidity is this program's own calculation from figures of the New York Fed and the US Treasury and is not a figure of either. Yearly and monthly changes, differences, cross rates, what a part adds to inflation and the expected path of the key rate are calculated by this program.
- Pictures of the earth: We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS). Storms: NASA's Earth Observatory Natural Event Tracker (EONET). Earthquakes: US Geological Survey.
- Pictures of ports: Contains modified Copernicus Sentinel data (of the year shown at the picture), cut out and brightened by this program.
- Ships in straits: International Monetary Fund, PortWatch (portwatch.imf.org). Averages and comparisons are calculated by this program.
- Ships in the Baltic Sea: Source: Fintraffic / digitraffic.fi, license CC 4.0 BY (creativecommons.org/licenses/by/4.0). Filtered and sorted by this program.

No provider, office or newsroom endorses, sponsors or is affiliated with this site ([[LT 10 Trademarks|Trademarks]]).
