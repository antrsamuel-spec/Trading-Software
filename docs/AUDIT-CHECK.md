# Audit check (28 December 2026)

> **In plain words:** each point of the brief, checked against the app as it is today.

**How:** *browser* = reproduced on a local build in headless Chrome, BTC, 28 December; *code* = read in the source; no mark = not tried.
**Status:** confirmed · not reproducible · already exists · partly exists. **Effort:** S (small), M (medium), L (large).

## Corrections to the brief

| Brief says | Found |
|---|---|
| Economy pages fail because the browser blocks BIS (CORS) | `stats.bis.org` answered **503 to a plain request without a browser** on 28 December. It is an outage. The browser reports CORS because the error page has no CORS header. The pages did work before. A proxy would fail too; a stored data file would not |
| 25 % of a phone's height for the header | 23 % by the screenshot (about 190 of 812 px); drawing tools 19 % of the width |
| Items 42, 45, 46 | Not in the brief |
| "No code can send an order" as a goal | Already true: no order endpoint or exchange key exists (code). A test is still missing |

## Items

| # | Item | Status | Evidence | Files | Effort | Risk |
|---|---|---|---|---|---|---|
| 0 | Rename to OBRIUM | confirmed | code: name in `index.html`, `App.tsx`, `AccountGate.tsx`, two legal texts, `app.py`, `ui_check.mjs`, README; backup mark | those, `package.json`, icons, `terminal/backup.ts` | M | old save files must still load; see imprint note below |
| 1 | Gamma page price | **confirmed** | browser: GEX "Price 48,779" while index 48,507–48,553 and perpetual 48,543. Cause: `priceOf()` takes the middle of all expiries' futures; far expiries trade above the index. `gamma.py` does the like | `options/exposure.ts`, `terminal/exposureParts.tsx`, GEX/GXM/GXF/GRK/RGM screens, `options/gamma.py`, `deribit.py`, `GammaPanel.tsx` | M | changes shown levels; golden file and lessons E2.x must follow |
| 2 | Global data health | **confirmed** | browser: trade list "Not live: waiting for trades" above listed trades. Cause: "live" means the order **book** is synced. No global indicator exists | `terminal/MarketScreens.tsx`, `live/*`, `App.tsx` | M–L | several feeds each need to report |
| 3 | Footprint history | **confirmed, and worse** | browser: "1 of 9 hours ready, 18 min left". Cumulative delta showed +91.6, the forming candle only, while defined as "since midnight UTC". code: line series get no gap points, so lines join across holes. Already: newest hour loads first, each hour once | `components/PriceChart.tsx`, `live/footprintLive.ts`, `orderflow/footprint.py`, `trades.py`, `footprint_routes.py` | M | Binance's trade feed is slow; bulk files exist only for past days |
| 4 | Order book / heatmap history | partly exists | code: book profile kept 7 days while a chart shows it; Binance daily depth archive (coarse bands). No continuous full book | `orderflow/heatmap.py`, `chart/heatmapLayer.ts` | L | needs item 6; storage size |
| 5 | Alerts with page closed | confirmed | code: `alarms.ts` checks only while open | new service | M | needs item 6 and a Telegram bot you create |
| 6 | Recorder | confirmed (missing) | code | new `recorder/` | L | your PC must stay on; free cloud hosts may need a card |
| 7 | Condition alerts | confirmed | code: price levels only | `live/alarms.ts`, builder indicators | L | must reuse one calculation in two languages |
| 8 | Bybit | confirmed (missing) | code | data and live layers | L | access and terms from your region not yet checked |
| 9 | Liquidations | confirmed (missing) | code: only backtest liquidation | live layer, chart panes | M | exchange streams may be partial; to verify in their documentation |
| 10 | Position size calculator | partly exists | code: Long/Short drawing shows risk and reward; no size, fees or liquidation price | `chart/drawShapes.ts`, new screen | M | liquidation tiers change; some need a signed request (to verify) |
| 11 | Economy pages | confirmed (outage) | browser: dashes, "The BIS could not be reached", no retry button | `economy/sources.ts`, `terminal/EconomyScreens.tsx` | M | stored file goes stale; date must show |
| 12 | Legal notice and data rights | partly exists | code: Legal texts, `Notes/Legal/`; imprint fields empty; no table with links and store/proxy rights | `config/legal.toml`, `docs/DATA-RIGHTS.md` | M | terms must be read at source |
| 13 | Forward testing | partly exists | code: locked tests count later cases; no simulated fills, no unchangeable log, stops with the page | `forward.ts`, recorder | L | needs item 6 |
| 14 | Trades on the chart | confirmed (missing) | code: backtest draws no trade markers | `BacktestTab.tsx` | S–M | |
| 15 | Buy-and-hold benchmark | confirmed (missing) | code: not in the single backtest | `backtest/`, `BacktestTab.tsx` | S | funding must be included |
| 16 | More metrics | partly exists | code: win rate, averages, profit factor, drawdown, Sharpe, exposure. No expectancy, R, Sortino, Calmar, streaks, splits, MAE/MFE | `backtest/metrics.py` | M | |
| 17 | Two "actual" drawdowns | **confirmed** | code: Robustness header uses bar-by-bar equity, the reshuffle line trade-by-trade | `backtest/robustness.py`, `RobustnessTab.tsx` | S | |
| 18 | Realistic costs | partly exists | code: commission, slippage in ticks, funding as paid; no venue presets, size or spread dependence, gross/net view | `backtest/` | M | spread history needs item 6 |
| 19 | Chart replay | confirmed (missing) | code: replay only in the gamma field | new | L | hiding the future needs care |
| 20 | Volume profile | partly exists | code: profile over the last N candles with POC and 70 % area inside HVN; no visible/session/fixed range | `chart/volumeProfile.ts`, `volumeNodes.ts` | M | |
| 21 | Anchored VWAP | confirmed (missing) | code: daily VWAP only | `chart/indicators.ts`, drawing tools | M | |
| 22 | Key levels | confirmed (missing) | code | new indicator | M | daylight saving |
| 23 | Timeframes | confirmed | code: 1m,5m,15m,30m,1h,2h,4h,1d | `candleFeed.ts`, `resample.py`, many lists | M | week and month boundaries |
| 24 | Longer history | partly | code: 5m and 15m end at 59 days (`app.py`) | `app.py`, `service.py`, `PriceChart.tsx` | M | browser storage size |
| 25 | Order flow | partly exists | code: minimum size filter (per panel, not per market), buy/sell bar, large rows, HVN, heavy absorption; no bubbles in the list, grouping, tape speed, spot-vs-perp delta | `MarketScreens.tsx`, `live/tape.ts` | L | |
| 26 | Journal | partly exists | code: manual entry, R, groups, CSV export; no import, fills, screenshots, tags | `terminal/journal.ts` | L | read-only keys must be checked for rights |
| 27 | Prop firm guard | confirmed (missing) | code: a daily loss limit in backtests only | new | M | your firm's rules |
| 28 | Calendar values | confirmed (missing) | code: dates only | `calendar/` | M | a free forecast source with fitting terms may not exist |
| 29 | Sync and backup | partly exists | code: save file; no encryption or sync | `terminal/backup.ts` | L | needs item 6 |
| 30 | Number tests, error log | partly exists | code: `verify_*.py`, `system_check.py`; nothing compares the screen with the exchange; no local error log | `scripts/` | M | market moves between two reads: tolerances |
| 31 | Phone layout | **confirmed** | browser 375×812: "+ Add chart" and footer cut off; no sideways scroll of the page | `chart/`, CSS | L | |
| 32 | Speed | partly | code: charts load when opened; the engine starts at once; build 39 MB | build, `client.ts` | M | |
| 33 | Time zone | confirmed | code: four choices, no Berlin | `format.ts` | S | stored setting |
| 34 | Readability | **confirmed** | browser: 10 to 11.5 px text; faint colour 2.3–2.7 : 1 (AA needs 4.5), used in 31 places | theme, CSS | M | layouts may wrap |
| 35 | Plain names first | confirmed | code: code shown before name; no favourites | `functions.ts`, `TerminalTab.tsx` | S–M | lessons show codes |
| 36 | Empty screens | not checked | to check in Phase 5 | | M | |
| 37 | One identity | follows item 0 | | | S | |
| 38 | Start where I left off | confirmed | code: a new visit shows the start page | `App.tsx` | S | |
| 39 | News relevance | confirmed | browser: BTC panel led with stock and tariff headlines; "whole market" items pass every market | `OtherScreens.tsx`, `news/` | M | |
| 40 | Chart polish | partly | code: lock, delete, undo, indicator setups; no object list, hide, redo, favourites, overlay | `chart/`, `DrawingBar.tsx` | L | |
| 41 | Accessibility | partly | code: labels in places; no screen reader check done | many | L | |
| 43 | Core functions first | confirmed | code: 69 functions listed together | `functions.ts` | S | your approval of the list |
| 44 | Duplicates | confirmed | code: News tab, N, TOP; research tabs and commands; chart tab and GP/FPC/HEAT/MDM | tabs, `TerminalTab.tsx` | M | |
| 47 | Rarely used pages | confirmed | code | `functions.ts` | S | |

## Part C (foundations)

| Part | Today |
|---|---|
| C1 one data layer | No. Request meter and reconnects exist per feed; values carry no venue/type/age as one record |
| C2 correctness | Largely: UTC storage, look-ahead tests, finished candles in tests, golden files |
| C3 testing, diagnostics | Many tests; none run on push; no diagnostics panel |
| C4 performance | Not profiled |

## Points to decide before building

1. **Imprint in a public repository.** The repository is public. A name and address written into `config/legal.toml` would be public for good in its history. Better: Vercel environment variables, with an untracked local file.
2. **A build that fails without the imprint** stops every deployment of the live site until you have filled it in.
3. **The Academy is out of scope**, but lessons describe the screens. When items 1 or 3 change a number or a label, the lesson would be wrong. Proposal: allow small factual corrections.
4. **One data layer (C1)** is a large rewrite. Proposal: build it feed by feed, starting with the health registry of item 2.
5. **Publishing these documents** would list the app's weak points in a public repository.
