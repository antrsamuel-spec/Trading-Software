---
tags: [reference, data]
---

# Data Sources

Up: [[Index]]. Decisions: [[D-001 Data sources|D-001]], [[D-011 Yahoo limits enforced before requesting|D-011]], [[D-022 Yahoo per-contract source|D-022]], [[D-093 Crypto only, markets from Binance's list|D-093]].

> **In plain words:** where the prices come from, what each source is good for and what it costs.

> **Since 2026-11-30 (D-093):** the website runs in the browser and uses only Binance (and Deribit for BTC/ETH options and DVOL). Yahoo and Databento remain for the local server and tests.

| Source (menu name) | What it is | Adjusted | Cost |
|---|---|---|---|
| `yfinance`: Yahoo continuous | Yahoo's stitched front month (`ES=F`) | No; roll jumps marked where known | Free |
| `yfinance-contracts`: Yahoo contracts | Live contracts (`ESZ26.CME`), stitched here | Yes | Free |
| `databento`: Databento | CME contracts (`ESZ6`), stitched here | Yes | Paid; $1 cap per request |
| `binance`: Binance perpetual | Every TRADING USDT perpetual (about 520), bars and trades; list from `exchangeInfo` | Not needed | Free |

## Binance (measured 2026-11-10)

| Item | Detail |
|---|---|
| Bars | `fapi/v1/klines`, 1,500 per request, includes aggressive-buy volume |
| Exact trades | Daily per-fill files on data.binance.vision, published next morning (UTC), checksum verified; BTC about 14 MB, ETH about 27 MB per day zipped |
| Live trades | `fapi/v1/aggTrades`, merged fills, 1,000 per request: [[F-024 Binance's live trade feed is slow]] |
| Accuracy | [[F-025 Merged trades don't match bars - per-fill files do]] |
| Limits | 2,400 request weight per minute; the program pauses above 1,800 |
| Ticks | BTC 0.10, ETH 0.01; quantity step 0.001 |

## Deribit options (measured 2026-11-10)

- Public API, no account or key: `get_instruments` (strike, type, expiry, contract size 1 coin) and `get_book_summary_by_currency` (open interest, mark IV, underlying price).
- BTC: ~878 options, ETH: ~762; both calls take under a second. Cached one minute.
- `ticker` returns Deribit's own gamma, rounded to 5 decimals ([[F-029 Deribit rounds the gamma it publishes|F-029]]); used only for verification.

## Yahoo behaviour (measured 2026-11-09, yfinance 1.8.0)

| Behaviour | Observation |
|---|---|
| Index | `America/New_York`, microsecond resolution |
| Newest row | Provisional: [[F-001 Yahoo's newest row is provisional]] |
| Delay | About 8 to 10 minutes |
| Over-limit request | Empty, no error: [[F-002 Yahoo over-limit requests return empty]] |
| Limits | 1m 29 days (≤8 per request); 5m/15m 59; 1h 729 |
| Expired contracts | Deleted: [[F-005 Yahoo deletes expired contracts]] |
| Its own rolls | 2026-09-14 15:00 UTC: [[F-006 Yahoo rolled ES=F and NQ=F on 2026-09-14]] |
| Holes | [[F-007 Yahoo has a 100-minute hole on 2026-11-05]], [[F-011 Yahoo has no bars for the Labor Day 2026 session]] |
| Hourly alignment | :30 on holiday sessions: [[F-013 Yahoo hourly bars align to half past on holiday sessions]] |

Re-check with `scripts/smoke_live.py` and `scripts/find_yahoo_rolls.py`.

## Databento (GLBX.MDP3), never called for real

Signatures read from `databento` 0.90.0: `Historical(key)`, `timeseries.get_range`, `metadata.get_cost`, `metadata.get_dataset_range`. Interval mapping: 1m uses `ohlcv-1m`; 1h uses `ohlcv-1h`; 5m and 15m are resampled from 1m.

First real use: `python scripts/databento_check.py` (free), then `--fetch` (cents).

## Environment variables

| Variable | Purpose | Default |
|---|---|---|
| `DATABENTO_API_KEY` | Enables Databento | unset |
| `DATABENTO_MAX_COST_USD` | Spending cap per request | 1.00 |
| `TRADING_HOME` | Cache and environment location | `%LOCALAPPDATA%\TradingSoftware` |
