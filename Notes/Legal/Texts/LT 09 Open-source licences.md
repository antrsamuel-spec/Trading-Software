---
tags: [legal, legal-text]
legal_text: licences
source: frontend/src/legal/docs/09-licences.legal
---

# Open-source licences

> **In plain words:** The free software this site is built with, and the notices its licences require.

Up: [[Legal Texts Index]] · Previous: [[LT 08 Data sources|Data sources]] · Next: [[LT 10 Trademarks|Trademarks]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

## TradingView Lightweight Charts™

The charts on this site are made with TradingView Lightweight Charts™, licensed under the Apache License 2.0. Each chart shows the TradingView logo with a link to tradingview.com.

> TradingView Lightweight Charts™
> Copyright (c) 2025 TradingView, Inc. https://www.tradingview.com/

## Fonts

Space Grotesk (© The Space Grotesk Project Authors) and JetBrains Mono (© The JetBrains Mono Project Authors) are licensed under the SIL Open Font License 1.1 and are served with the site, so no font requests go to third parties.

## All packages

The site's interface (sent to your browser) and its server use the open-source packages listed below, each under its own licence. Copyright belongs to their respective authors. The full licence texts are available at opensource.org/licenses and spdx.org/licenses under the licence names shown.

| Package | Version | Licence | Used in |
|---|---|---|---|
| @fontsource-variable/jetbrains-mono | 5.3.0 | OFL-1.1 | Interface (your browser) |
| @fontsource-variable/space-grotesk | 5.3.0 | OFL-1.1 | Interface (your browser) |
| fancy-canvas | 2.1.0 | MIT | Interface (your browser) |
| lightweight-charts | 5.2.1 | Apache-2.0 | Interface (your browser) |
| react | 19.3.1 | MIT | Interface (your browser) |
| react-dom | 19.3.1 | MIT | Interface (your browser) |
| scheduler | 0.28.0 | MIT | Interface (your browser) |
| annotated-doc | 0.0.5 | MIT | Server |
| annotated-types | 0.8.0 | MIT | Server |
| anyio | 4.16.0 | MIT | Server |
| beautifulsoup4 | 4.15.0 | MIT | Server |
| certifi | 2026.10.23 | MPL-2.0 | Server |
| cffi | 2.1.1 | MIT-0 | Server |
| charset-normalizer | 3.5.2 | MIT | Server |
| click | 8.5.1 | BSD-3-Clause | Server |
| curl_cffi | 0.17.0 | MIT | Server |
| fastapi | 0.162.2 | MIT | Server |
| h11 | 0.16.0 | MIT | Server |
| httpcore2 | 2.16.0 | BSD-3-Clause | Server |
| httpx2 | 2.16.0 | BSD-3-Clause | Server |
| idna | 3.20 | BSD-3-Clause | Server |
| lxml | 6.1.3 | BSD-3-Clause | Server |
| numpy | 2.4.6 | BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0 | Server |
| opentelemetry-api | 1.45.2 | Apache-2.0 | Server |
| packaging | 26.3 | Apache-2.0 OR BSD-2-Clause | Server |
| pandas | 3.1.1 | BSD-3-Clause | Server |
| peewee | 4.5.3 | MIT | Server |
| platformdirs | 4.14.5 | MIT | Server |
| protobuf | 7.36.2 | 3-Clause BSD License | Server |
| pyarrow | 26.0.1 | Apache-2.0 | Server |
| pycparser | 3.12 | BSD-3-Clause | Server |
| pydantic | 2.14.3 | MIT | Server |
| pydantic_core | 2.50.4 | MIT | Server |
| python-dateutil | 4.0.0 | BSD-3-Clause | Server |
| pytz | 2026.6 | MIT | Server |
| requests | 2.34.2 | Apache-2.0 | Server |
| soupsieve | 4.0.1 | MIT | Server |
| starlette | 1.10.0 | BSD-3-Clause | Server |
| truststore | 0.10.5 | MIT | Server |
| typing-inspection | 0.4.5 | MIT | Server |
| typing_extensions | 4.16.0 | PSF-2.0 | Server |
| tzdata | 2026.6 | Apache-2.0 | Server |
| urllib3 | 2.8.0 | MIT | Server |
| uvicorn | 0.54.0 | BSD-3-Clause | Server |
| websockets | 17.4 | BSD-3-Clause | Server |
| yfinance | 1.8.0 | Apache-2.0 | Server |

## Licence texts in brief

- **MIT, ISC, BSD**: use, copy, modify and distribute freely, provided the copyright and licence notice are kept; no warranty.
- **Apache-2.0**: as above, plus keep any NOTICE file and state changes; includes a patent licence.
- **OFL-1.1**: fonts may be used, embedded and redistributed, but not sold on their own.
- **MPL-2.0**: files under this licence must stay open if modified; using them unchanged has no further duties.
- **PSF-2.0**: the Python Software Foundation's permissive licence.
