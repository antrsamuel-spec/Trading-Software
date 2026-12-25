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

## Pyodide and Python

The research engine runs in your browser on **Pyodide** (Mozilla Public License 2.0, © the Pyodide contributors), a version of **CPython** (Python Software Foundation License 2.0) compiled to WebAssembly, together with the Python packages listed below. They are delivered unchanged from Pyodide's official 314.0.2 release; their source code is available from pyodide.org and the packages' own project pages.

## Map of the world

The globes and maps draw country borders from **Natural Earth** (public domain, naturalearthdata.com), in the form prepared by the **world-atlas** package, which is licensed under the ISC licence:

> Copyright 2013-2019 Michael Bostock

Borders and names follow Natural Earth and say nothing about any dispute. The sea lanes were calculated by this program on the same map.

## Fonts

Space Grotesk (© The Space Grotesk Project Authors) and JetBrains Mono (© The JetBrains Mono Project Authors) are licensed under the SIL Open Font License 1.1 and are served with the site, so no font requests go to third parties.

## All packages

The site's interface and its in-browser engine use the open-source packages listed below, each under its own licence. Copyright belongs to their respective authors. The full licence texts are available at opensource.org/licenses and spdx.org/licenses under the licence names shown.

| Package | Version | Licence | Used in |
|---|---|---|---|
| @fontsource-variable/jetbrains-mono | 5.3.0 | OFL-1.1 | Interface (your browser) |
| @fontsource-variable/space-grotesk | 5.3.0 | OFL-1.1 | Interface (your browser) |
| commander | 15.1.0 | MIT | Interface (your browser) |
| fancy-canvas | 2.1.0 | MIT | Interface (your browser) |
| katex | 0.19.1 | MIT | Interface (your browser) |
| lightweight-charts | 5.2.1 | Apache-2.0 | Interface (your browser) |
| react | 19.3.1 | MIT | Interface (your browser) |
| react-dom | 19.3.1 | MIT | Interface (your browser) |
| scheduler | 0.28.0 | MIT | Interface (your browser) |
| Pyodide | 314.0.2 | MPL-2.0 | Engine (Python in your browser) |
| CPython | 3.14.0 | PSF-2.0 | Engine (Python in your browser) |
| annotated-doc | 0.0.4 | MIT | Engine (Python in your browser) |
| annotated-types | 0.7.0 | MIT | Engine (Python in your browser) |
| anyio | 4.13.0 | MIT | Engine (Python in your browser) |
| fastapi | 0.136.1 | MIT | Engine (Python in your browser) |
| httpx | 0.28.1 | BSD-3-Clause | Engine (Python in your browser) |
| Jinja2 | 3.1.6 | BSD-3-Clause | Engine (Python in your browser) |
| MarkupSafe | 3.0.3 | BSD-3-Clause | Engine (Python in your browser) |
| numpy | 2.4.3 | BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0 | Engine (Python in your browser) |
| pandas | 3.0.2 | BSD-3-Clause | Engine (Python in your browser) |
| pyarrow | 22.0.0 | Apache-2.0 | Engine (Python in your browser) |
| pydantic | 2.12.5 | MIT | Engine (Python in your browser) |
| pydantic_core | 2.41.5 | MIT | Engine (Python in your browser) |
| pyodide-http | 0.2.2 | MIT | Engine (Python in your browser) |
| pyodide-unix-timezones | 1.0.0 | MIT | Engine (Python in your browser) |
| python-dateutil | 2.9.0.post0 | Apache-2.0 OR BSD-3-Clause | Engine (Python in your browser) |
| pytz | 2026.1.post1 | MIT | Engine (Python in your browser) |
| six | 1.17.0 | MIT | Engine (Python in your browser) |
| sniffio | 1.3.1 | MIT OR Apache-2.0 | Engine (Python in your browser) |
| starlette | 1.0.0 | BSD-3-Clause | Engine (Python in your browser) |
| typing_extensions | 4.15.0 | PSF-2.0 | Engine (Python in your browser) |
| typing-inspection | 0.4.2 | MIT | Engine (Python in your browser) |
| tzdata | 2025.3 | Apache-2.0 | Engine (Python in your browser) |
| annotated-doc | 0.0.5 | MIT | Local server and tests (not part of the website) |
| annotated-types | 0.8.0 | MIT | Local server and tests (not part of the website) |
| anyio | 4.16.0 | MIT | Local server and tests (not part of the website) |
| beautifulsoup4 | 4.15.0 | MIT | Local server and tests (not part of the website) |
| certifi | 2026.10.23 | MPL-2.0 | Local server and tests (not part of the website) |
| cffi | 2.1.1 | MIT-0 | Local server and tests (not part of the website) |
| charset-normalizer | 3.5.2 | MIT | Local server and tests (not part of the website) |
| click | 8.5.1 | BSD | Local server and tests (not part of the website) |
| curl_cffi | 0.17.0 | MIT | Local server and tests (not part of the website) |
| fastapi | 0.162.2 | MIT | Local server and tests (not part of the website) |
| h11 | 0.16.0 | MIT | Local server and tests (not part of the website) |
| httpcore2 | 2.16.0 | BSD-3-Clause | Local server and tests (not part of the website) |
| httpx2 | 2.16.0 | BSD-3-Clause | Local server and tests (not part of the website) |
| idna | 3.20 | BSD | Local server and tests (not part of the website) |
| lxml | 6.1.3 | BSD | Local server and tests (not part of the website) |
| numpy | 2.4.6 | BSD | Local server and tests (not part of the website) |
| opentelemetry-api | 1.45.2 | Apache-2.0 | Local server and tests (not part of the website) |
| packaging | 26.3 | Apache-2.0 / BSD | Local server and tests (not part of the website) |
| pandas | 3.1.1 | BSD | Local server and tests (not part of the website) |
| peewee | 4.5.3 | MIT | Local server and tests (not part of the website) |
| platformdirs | 4.14.5 | MIT | Local server and tests (not part of the website) |
| protobuf | 7.36.2 | 3-Clause BSD License | Local server and tests (not part of the website) |
| pyarrow | 26.0.1 | Apache-2.0 | Local server and tests (not part of the website) |
| pycparser | 3.12 | BSD | Local server and tests (not part of the website) |
| pydantic | 2.14.3 | MIT | Local server and tests (not part of the website) |
| pydantic_core | 2.50.4 | MIT | Local server and tests (not part of the website) |
| python-dateutil | 4.0.0 | Apache-2.0 / BSD | Local server and tests (not part of the website) |
| pytz | 2026.6 | MIT | Local server and tests (not part of the website) |
| requests | 2.34.2 | Apache-2.0 | Local server and tests (not part of the website) |
| soupsieve | 4.0.1 | MIT | Local server and tests (not part of the website) |
| starlette | 1.10.0 | BSD-3-Clause | Local server and tests (not part of the website) |
| truststore | 0.10.5 | MIT | Local server and tests (not part of the website) |
| typing-inspection | 0.4.5 | MIT | Local server and tests (not part of the website) |
| typing_extensions | 4.16.0 | PSF-2.0 | Local server and tests (not part of the website) |
| tzdata | 2026.6 | Apache-2.0 | Local server and tests (not part of the website) |
| urllib3 | 2.8.0 | MIT | Local server and tests (not part of the website) |
| uvicorn | 0.54.0 | BSD-3-Clause | Local server and tests (not part of the website) |
| websockets | 17.4 | BSD-3-Clause | Local server and tests (not part of the website) |
| yfinance | 1.8.0 | Apache-2.0 | Local server and tests (not part of the website) |

## Licence texts in brief

- **MIT, ISC, BSD, 0BSD, Zlib, CC0**: use, copy, modify and distribute freely, provided the copyright and licence notice are kept; no warranty.
- **Apache-2.0**: as above, plus keep any NOTICE file and state changes; includes a patent licence.
- **OFL-1.1**: fonts may be used, embedded and redistributed, but not sold on their own.
- **MPL-2.0**: files under this licence must stay available in source form when distributed, including changes to them; Pyodide is distributed here unchanged, and its source is public.
- **PSF-2.0**: the Python Software Foundation's permissive licence.
