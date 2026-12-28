# Data rights

> **In plain words:** this table says, for every source of numbers, what its own terms let the app do with them: show them, keep them, or pass them through a server.

Read at the providers' own pages on 28 December 2026. **Not read** means the page did not open; nothing is assumed for it. This is not legal advice.

## Read this first

1. **Binance, new terms of 21 December 2026 (version 1.1).** The licence is CC BY-NC-SA 4.0 (non-commercial, attributed, same licence). In addition they now allow **personal trading on your own account with your own funds**. That extra permission does **not** cover money of others: not client money, and on its plain wording not a prop firm's capital either. Before trading a prop firm account on Binance data, ask data.licensing@binance.com. Recording for yourself, also on a rented server that only processes for you, is allowed (4.6). Letting others download or use the data through your server is not (4.4).
2. **Bybit: terms not read.** Do not build recording or a server relay on Bybit (item 8) until its API terms are read.
3. **Deribit: terms not read** (the page returns only its title). The app's sources page says personal use only; that could not be checked today.
4. **CoinLore** forbids copying and redistributing without written consent. Show it; do not store or pass it on.

## Market data

"Own store" is on the user's own machine or private server. "Pass on" is through a server to the same user only.

| Source | Terms | Show | Own store | Pass on | Attribution |
|---|---|---|---|---|---|
| Binance | [Vision Dataset Terms 1.1](https://github.com/binance/binance-public-data/blob/master/TERMS_AND_CONDITIONS.md), read | yes, non-commercial | yes | to yourself only | Binance Vision, CC BY-NC-SA 4.0 |
| Bybit | not found; [rate limits](https://bybit-exchange.github.io/docs/v5/rate-limit) read: 600 requests in 5 s per address | unknown | unknown | unknown | unknown |
| Deribit | [terms](https://www.deribit.com/pages/docs/terms), not read | unknown | unknown | unknown | unknown |
| CoinLore | [terms of use](https://www.coinlore.com/terms-of-use), read | yes (free API for websites) | **no** | **no** | visible link |

## Official and public sources

| Source | Terms | What they say | Attribution |
|---|---|---|---|
| BIS | [permitted use](https://data.bis.org/help/legal) | "unrestricted" if the BIS is named, nobody pays extra, no endorsement implied; non-commercial redistribution allowed. A dated copy ships with the program (D-166) | name the BIS |
| European Central Bank | [disclaimer](https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html) | free use; must appear accurately; changes and calculations stated | cite the ECB |
| Frankfurter | [licence](https://frankfurter.dev/license/) | keeping rates is allowed; the original provider's rights apply | optional |
| US BLS | [copyright](https://www.bls.gov/bls/linksite.htm) | public domain | cite BLS |
| US Treasury Fiscal Data | [API terms](https://fiscaldata.treasury.gov/api-documentation/) | "offered free, without restriction", also to redistribute | none asked |
| US Treasury yields (treasury.gov) | [site policies](https://home.treasury.gov/subfooter/site-policies-and-notices), no reuse wording there | US government work; no written licence found | name it |
| New York Fed | [terms of use](https://www.newyorkfed.org/privacy/termsofuse) | "use, copy, and distribute" for personal or business purposes | notice and no-endorsement line |
| US EIA | [reuse](https://www.eia.gov/about/copyrights_reuse.php) | "use and/or distribute any of our data" | source and date |
| US CFTC | [web policy](https://www.cftc.gov/WebPolicy/index.htm) | public domain, "freely distributed and copied" | acknowledge CFTC |
| USGS | [copyrights](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) | public domain | credit USGS |
| NASA GIBS | [GIBS guidance](https://nasa-gibs.github.io/gibs-api-docs/) | "full and open sharing" | their acknowledgment sentence |
| NASA EONET | not read (403) | unknown | name NASA |
| IMF PortWatch | [IMF terms](https://www.imf.org/en/about/copyright-and-terms), not read (403) | unknown; the app's sources page says commercial use needs permission | name the IMF |
| Fintraffic (ships) | [terms](https://www.digitraffic.fi/en/terms-of-service/) | CC BY 4.0, also commercial | Fintraffic, licence link, changes stated |
| Copernicus Sentinel-2 via Element 84 | [open-data entry](https://registry.opendata.aws/sentinel-2-l2a-cogs/) | "free, full and open"; the legal notice (PDF) was not read | "Contains modified Copernicus Sentinel data" |
| alternative.me | [API rules](https://alternative.me/crypto/fear-and-greed-index/) | commercial use allowed with attribution beside the figure | name it next to the figure |
| Wikimedia page views | [data licensing](https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/documentation/access-policy.html) | CC0 | none asked |
| DBnomics | [about](https://db.nomics.world/about) | each series keeps its source's licence; collections under ODbL | name source and DBnomics |
| Bluesky posts | developer guidelines did not load | unknown; the app shows headline and link, stores nothing | link to the source |

## Services that are not data sources

| Service | Terms | For the app |
|---|---|---|
| Telegram Bot API (item 5, not built) | [bot developer terms](https://telegram.org/tos/bot-developers), read to section 7 | own server allowed; keep the bot token secret; delete user data when no longer needed. Privacy text must change before the first message |

## Before anything new passes through a server

The privacy text must say so first. Today the site's server passes on two public files only (Treasury yields, newest energy week).
