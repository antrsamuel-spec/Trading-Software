---
tags: [legal, legal-text]
legal_text: privacy
source: frontend/src/legal/docs/06-privacy.legal
---

# Privacy policy

> **In plain words:** What happens to data about you when you use this site.

Up: [[Legal Texts Index]] · Previous: [[LT 05 Hypothetical performance|Hypothetical performance]] · Next: [[LT 07 Browser storage|Browser storage]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

Version «versions.privacy», last updated «versions.updated».

## In short

To use the app you create an account with an **email address and a password**. That is all the site's operator stores about you, with the sign-in service Supabase. There are **no cookies, no analytics, no advertising and no tracking**. The program runs in your browser: your strategies, notes, positions and settings stay there and are not linked to your account. These connections carry your IP address, as every website visit does: to the host that delivers the site's files, to the sign-in service, and, when you load market data, directly from your browser to Binance, Deribit, (for coin supply) CoinLore, (for economic figures) the Bank for International Settlements, the European Central Bank, Frankfurter, the Federal Reserve Bank of New York, DBnomics and the US Bureau of Labor Statistics, (for the world map, satellite pictures and ships) NASA, the US Geological Survey, the International Monetary Fund's PortWatch, Fintraffic, Element 84 and Amazon Web Services, and (for headlines) Bluesky.

## 1. Who is responsible (controller)

«name from config/legal.toml», «address from config/legal.toml», «country from config/legal.toml», «email from config/legal.toml». See the [[LT 02 Imprint|Imprint]].

## 2. What is processed, why, and on what legal basis

**Delivering the site.** When you open the site, your browser downloads its files (the program, including a Python runtime of about 33 MB on the first visit) from the hosting provider below. The provider necessarily processes your IP address, the time, the files requested and your browser type.
- Purpose: to deliver the site.
- Legal basis: Art. 6(1)(f) GDPR (legitimate interest in providing a website).

**Your account.** When you create an account, sign in, ask for a new password or sign out, your browser talks to Supabase, the sign-in service used by the site's operator. Supabase stores your email address, your password (only as a hash, which cannot be turned back into the password), when the account was created, confirmed and last used, and technical logs with your IP address and browser type. It also sends the emails for confirming the address and for a new password. While you are signed in, the app renews your session about once an hour. What you do in the app is not sent.
- Purpose: to give you access and to protect the account.
- Legal basis: Art. 6(1)(b) GDPR (the account you ask for) and, for the logs, Art. 6(1)(f) GDPR (protection against misuse).
- The legal texts, including this one, can be read without an account.

**Market data from Binance and Deribit.** After you confirm the first-visit notice, the program in your browser requests market data (prices, trades, the order book, funding, options) **directly** from Binance (fapi.binance.com, data-api.binance.vision for the spot market, and data.binance.vision for past data) and Deribit. Those requests carry your IP address and browser details to them, as any visit to their websites would. The site's operator is not involved and receives none of it. While you show **live candles**, the **Footprint**, **Orderbook** or **Heatmap** chart, the **calendar** or the **market pages** of the desktop, your browser also keeps a continuous connection (a WebSocket) open to Binance's live data stream (fstream.binance.com) for prices, trades and the order book. It closes at most about two minutes after you leave that view. Live candles are on by default; you can switch them off in the chart's Settings. The calendar also loads options data from Deribit, and the chart indicator Expected range its volatility index. The option and risk functions of the desktop (OMON, OVME, OVDV, GV, GEX, GXM, GXF, GRK, FLOW, RGM, RISK) load options, option trades and volatility from Deribit and keep a connection to its live data stream (www.deribit.com) open while they are shown; it closes about 20 seconds after you leave them. If you press **Keep recording**, this connection stays open on every tab as long as the page is open, until you press the button again; what is recorded stays in your browser. Deribit sees which coin and which options you look at. The positions you type into RISK are not sent to anyone. The market pages of the desktop additionally ask Binance (fapi.binance.com) for past prices, funding, open interest, the share of long accounts and positions and the index price's sources of the market you look at. What you type on the command line is not sent to anyone. What it receives stays in your browser's memory and is gone when you close the page.
- Purpose: to provide the charts and analyses you ask for.
- Legal basis: Art. 6(1)(b) GDPR (providing the service you request) and Art. 6(1)(f) GDPR. You are told about these connections before they happen and can stop by closing the site.
- Binance and Deribit process this data as independent controllers under their own privacy policies (binance.com/en/privacy and deribit.com, privacy policy). They are based outside the EU.

**Coin supply from CoinLore.** When you open the description of a coin on the desktop (it is one of the four windows that the desktop can open at once), your browser asks api.coinlore.net how many of these coins exist. CoinLore receives your IP address, browser details and which coin you look at. Nothing is asked before you confirm the first-visit notice.
- Purpose: to show market value and supply.
- Legal basis: as for market data above.
- CoinLore, LLC is an independent controller: coinlore.com/privacy-policy. Its policy names no storage period; it is probably based outside the EU.

**Economic figures.** When you open the calendar on the News tab, the economy functions of the desktop (ECON, COUN, ECST, GC, WIRP, FX, ENRG and the results in ECO) or load such figures with DATA, your browser asks public offices and services directly: the Bank for International Settlements (stats.bis.org) for key rates, inflation, debt and currency strength, the European Central Bank (data-api.ecb.europa.eu) for euro yields, Frankfurter (api.frankfurter.dev) for exchange rates, the Federal Reserve Bank of New York (markets.newyorkfed.org) for the US key rate, DBnomics (api.db.nomics.world) for US growth and the prices of private spending, and the US Bureau of Labor Statistics (api.bls.gov) for US figures that are newer than those delivered with the app. Each receives your IP address, browser details and which country or figure you look at. US Treasury yields and the newest week of US oil and gas are delivered through this site's own host, which fetches the public files; the US Treasury and the US Energy Information Administration do not receive your IP address. Nothing is asked before you confirm the first-visit notice.
- Purpose: to show economic figures and the results of calendar events.
- Legal basis: as for market data above.
- They are independent controllers: bis.org (Switzerland), ecb.europa.eu (Germany), frankfurter.dev, newyorkfed.org (USA), db.nomics.world (France) and bls.gov (USA). Frankfurter states that it does not log IP addresses or requests.

**Positions of futures traders.** When you open COT on the desktop, or test or save a rule that looks at these positions, your browser asks the US Commodity Futures Trading Commission (publicreporting.cftc.gov) directly for its weekly reports. It receives your IP address, browser details and which market you look at. Nothing about it is stored in your browser beyond the time the page is open.
- Purpose: to show and test who holds the futures.
- Legal basis: as for market data above.
- The CFTC (USA) is an independent controller: cftc.gov/Privacy.

**Dollar liquidity, mood and attention.** When you open LIQ or MOOD on the desktop, or test or save a rule that looks at these figures, your browser asks directly: the Federal Reserve Bank of New York (markets.newyorkfed.org) and the US Department of the Treasury (api.fiscaldata.treasury.gov) for dollar liquidity, alternative.me (api.alternative.me) for the fear and greed index, and the Wikimedia Foundation (wikimedia.org) for how often an article was read. Each receives your IP address, browser details and, for Wikipedia, which article. Nothing about it is stored in your browser beyond the time the page is open.
- Purpose: to show and test these figures.
- Legal basis: as for market data above.
- They are independent controllers: newyorkfed.org and fiscaldata.treasury.gov (USA), alternative.me and wikimedia.org (the Wikimedia Foundation, USA).

**World map, satellite pictures and ships.** When you open GLOB or SHIP on the desktop, load their data with DATA, or choose a satellite surface or "Day and night" for the globe on the News tab, your browser asks these services directly, each only for what is shown:

| Service | For | Address |
|---|---|---|
| NASA (USA) | Satellite pictures, lights at night | gibs.earthdata.nasa.gov |
| NASA (USA) | Storms | eonet.gsfc.nasa.gov |
| US Geological Survey (USA) | Earthquakes | earthquake.usgs.gov |
| International Monetary Fund, PortWatch (USA), on servers of Esri | Ships in straits | services9.arcgis.com |
| Fintraffic (Finland) | Ships in the Baltic Sea | meri.digitraffic.fi |
| Element 84 (USA) | List of pictures of a port | earth-search.aws.element84.com |
| Amazon Web Services (USA) | The pictures themselves | sentinel-cogs.s3.us-west-2.amazonaws.com |

Each receives your IP address, browser details and which picture, strait, sea area or port you look at. Nothing is asked before you confirm the first-visit notice, and nothing at all if you do not use these functions. The app does not store the pictures; your browser may cache those of the whole earth for a while, as it does on any website.
- Purpose: to show the world map, the traffic in straits and pictures of ports.
- Legal basis: as for market data above.
- They are independent controllers under their own privacy policies.

**News headlines from Bluesky.** After you confirm the first-visit notice, your browser keeps a connection open to the Bluesky network (jetstream.us-east.bsky.network or jetstream.us-west.bsky.network) and regularly asks public.api.bsky.app for public posts of a fixed list of newsrooms and authorities. Bluesky receives your IP address and browser details. No account is used, and nothing loads from the newsrooms unless you open a link. A second connection to Binance watches prices for sudden moves; it closes if you switch off both pop-ups on the News tab.
- Purpose: to show current headlines and alerts on every tab.
- Legal basis: as for market data above.
- Bluesky Social, PBC (USA) is an independent controller: bsky.social/about/support/privacy-policy.

**Your own recorder.** Only if you type its address into the heatmap's "Recorded history" box, your browser asks that program, which you run yourself (127.0.0.1 or localhost), for the order book it saved. The token you type is kept in your browser, is sent only to that address, and is left out of backups.

**Everything else stays on your device.** Calculations, downloaded prices, saved strategies and portfolios, your settings and a log of errors the app ran into are stored only in your browser. See [[LT 07 Browser storage|Browser storage]].

## 3. Service providers

| Provider | Role | Data |
|---|---|---|
| Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA | Delivers the site's files | IP address, request data, technical logs |
| Supabase, Inc., USA; account data stored in Frankfurt, Germany (AWS eu-central-1) | Accounts and sign-in, emails about the account | Email address, password hash, times, IP address, technical logs |

Both act on the basis of their terms and data processing agreements; privacy policies: vercel.com/legal/privacy-policy and supabase.com/privacy. **Transfers outside the EU:** account data is stored in the EU (Frankfurt), but both companies are based in the USA and may process data there, for example for support or security; transfers rely on the EU–US Data Privacy Framework where certified, otherwise on the EU standard contractual clauses in their terms.

## 4. How long data is kept

- Your account is kept until you ask for it to be deleted: write to «email from config/legal.toml» from its address. Deleting it removes your email address and password hash; copies in backups disappear when the provider replaces them.
- Vercel and Supabase keep technical logs for the periods stated in their privacy policies; Binance, Deribit, CoinLore, Bluesky and the offices named above under theirs.
- Data in your browser stays until you delete it ([[LT 07 Browser storage|Browser storage]]).

## 5. Your rights

You have the right to access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to **object** to processing based on legitimate interests (Art. 21). Write to «email from config/legal.toml»; for data held by Vercel, Binance, Deribit, CoinLore, Bluesky or the offices named above you can also contact them directly. You also have the right to lodge a complaint with a data protection supervisory authority, in particular in the EU country where you live or work, or where the alleged infringement took place.

## 6. Other information

- You are not obliged to provide any data; without an email address there can be no account and the app stays closed, without the technical connection data the site cannot be displayed, and without the connections to Binance and Deribit no market data can be loaded.
- There is no automated decision-making or profiling.
- No data is sold or shared for advertising.
- This policy will be updated if the site changes.
