---
tags: [reference]
generated: 2026-11-11
---

# Indicator Catalogue

Up: [[Index]] · Rules: [[D-070 Indicator catalogue rules|D-070]] · Positioning: [[D-082 Positioning indicators in the builder, loading only what is needed|D-082]]

> **In plain words:** every indicator you can pick in the strategy builder and the signal lab, grouped like in the combo box. All of them only use past data.

141 indicators, 185 combo-box choices (one per output). Generated from `src/tradinglab/builder/indicators.py`; regenerate after changes. Operators: gt (is above), ge (is at or above), lt (is below), le (is at or below), eq (equals), ne (does not equal), cross_above (crosses above), cross_below (crosses below), between (is between), outside (is outside), rising (has risen for N bars), falling (has fallen for N bars).

## Price (17)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `price_close` | Close | - | value |
| `price_open` | Open | - | value |
| `price_high` | High | - | value |
| `price_low` | Low | - | value |
| `price_hl2` | Median price (H+L)/2 | - | value |
| `price_hlc3` | Typical price (H+L+C)/3 | - | value |
| `price_ohlc4` | Average price (O+H+L+C)/4 | - | value |
| `price_volume` | Volume | - | value |
| `range` | Bar range (high - low) | - | value |
| `body` | Candle body (close - open) | - | value |
| `body_pct` | Body as % of range | - | value |
| `upper_wick` | Upper wick | - | value |
| `lower_wick` | Lower wick | - | value |
| `gap` | Gap (open - previous close) | - | value |
| `change` | Change (points) | source=close, bars=1 | value |
| `pct_change` | Change (%) | source=close, bars=1 | value |
| `close_location` | Close location in bar (0 = low, 100 = high) | - | value |

## Moving averages (14)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `sma` | SMA - simple moving average | source=close, period=20 | value |
| `ema` | EMA - exponential moving average | source=close, period=20 | value |
| `wma` | WMA - weighted moving average | source=close, period=20 | value |
| `rma` | RMA / SMMA - Wilder's moving average | source=close, period=14 | value |
| `hma` | HMA - Hull moving average | source=close, period=20 | value |
| `dema` | DEMA - double EMA | source=close, period=20 | value |
| `tema` | TEMA - triple EMA | source=close, period=20 | value |
| `trima` | TRIMA - triangular moving average | source=close, period=20 | value |
| `zlema` | ZLEMA - zero-lag EMA | source=close, period=20 | value |
| `vwma` | VWMA - volume-weighted moving average | source=close, period=20 | value |
| `kama` | KAMA - Kaufman adaptive moving average | source=close, er_period=10, fast=2, slow=30 | value |
| `alma` | ALMA - Arnaud Legoux moving average | source=close, period=9, offset=0.85, sigma=6 | value |
| `lsma` | LSMA - least-squares moving average | source=close, period=25 | value |
| `mcginley` | McGinley dynamic | source=close, period=14 | value |

## Bands and channels (5)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `bbands` | Bollinger Bands | source=close, period=20, mult=2.0 | upper, middle, lower, percent_b, width |
| `keltner` | Keltner Channels | period=20, mult=2.0, atr_period=10 | upper, middle, lower |
| `donchian` | Donchian Channels | period=20 | upper, lower, middle |
| `envelope` | Moving-average envelope | source=close, period=20, percent=2.0 | upper, lower |
| `std_channel` | Standard-deviation channel (linear regression) | source=close, period=50, mult=2.0 | upper, middle, lower |

## Momentum (18)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `rsi` | RSI - relative strength index | source=close, period=14 | value |
| `stoch` | Stochastic oscillator | k_period=14, k_smooth=3, d_period=3 | k, d |
| `stochrsi` | Stochastic RSI | rsi_period=14, stoch_period=14, k_smooth=3, d_period=3 | k, d |
| `macd` | MACD | source=close, fast=12, slow=26, signal=9 | line, signal, histogram |
| `ppo` | PPO - percentage price oscillator | source=close, fast=12, slow=26, signal=9 | line, signal, histogram |
| `roc` | ROC - rate of change (%) | source=close, period=10 | value |
| `momentum` | Momentum (points) | source=close, period=10 | value |
| `cci` | CCI - commodity channel index | period=20 | value |
| `williams_r` | Williams %R | period=14 | value |
| `cmo` | CMO - Chande momentum oscillator | source=close, period=14 | value |
| `tsi` | TSI - true strength index | source=close, long=25, short=13, signal=7 | line, signal |
| `ultimate` | Ultimate oscillator | short=7, medium=14, long=28 | value |
| `awesome` | Awesome oscillator | fast=5, slow=34 | value |
| `trix` | TRIX | source=close, period=15 | value |
| `fisher` | Fisher transform | period=10 | value, trigger |
| `rvi` | RVI - relative vigour index | period=10 | value, signal |
| `coppock` | Coppock curve | wma_period=10, long_roc=14, short_roc=11 | value |
| `connors_rsi` | Connors RSI | rsi_period=3, streak_period=2, rank_period=100 | value |

## Trend (10)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `adx` | ADX / DMI | period=14 | adx, plus_di, minus_di |
| `aroon` | Aroon | period=25 | up, down, oscillator |
| `supertrend` | Supertrend | atr_period=10, mult=3.0 | line, direction |
| `psar` | Parabolic SAR | step=0.02, maximum=0.2 | value, direction |
| `vortex` | Vortex indicator | period=14 | plus, minus |
| `ichimoku` | Ichimoku (un-shifted, causal) | tenkan=9, kijun=26, senkou=52 | tenkan, kijun, span_a, span_b |
| `linreg_slope` | Linear regression slope | source=close, period=20 | value |
| `linreg_r2` | Linear regression R squared (trend strength) | source=close, period=20 | value |
| `efficiency_ratio` | Efficiency ratio (Kaufman) | source=close, period=10 | value |
| `ma_slope` | Moving-average slope (% per bar) | source=close, period=20, bars=5 | value |

## Volatility (10)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `atr` | ATR - average true range | period=14 | value |
| `natr` | NATR - ATR as % of price | period=14 | value |
| `true_range` | True range | - | value |
| `stdev` | Standard deviation | source=close, period=20 | value |
| `zscore` | Z-score (distance from mean in std devs) | source=close, period=20 | value |
| `hist_vol` | Historical volatility (annualised %, per bar) | period=20, bars_per_year=252 | value |
| `chop` | Choppiness index | period=14 | value |
| `ulcer` | Ulcer index | period=14 | value |
| `atr_ratio` | Volatility ratio (short ATR / long ATR) | short=5, long=50 | value |
| `bb_squeeze` | Squeeze (Bollinger inside Keltner: 1 = yes) | period=20, bb_mult=2.0, kc_mult=1.5 | value |

## Volume (12)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `obv` | OBV - on-balance volume | - | value |
| `volume_sma` | Volume moving average | period=20 | value |
| `rel_volume` | Relative volume (volume / its average) | period=20 | value |
| `vwap` | VWAP (resets each trading day) | - | value, distance_pct |
| `hvn` | HVN - high volume nodes of the last N bars | period=300, most=4 | strongest, above, below, inside |
| `mfi` | MFI - money flow index | period=14 | value |
| `cmf` | CMF - Chaikin money flow | period=20 | value |
| `ad_line` | Accumulation / distribution line | - | value |
| `adosc` | Chaikin oscillator | fast=3, slow=10 | value |
| `force` | Force index | period=13 | value |
| `eom` | Ease of movement | period=14 | value |
| `pvt` | Price-volume trend | - | value |

## Levels (11)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `highest` | Highest value of last N bars | source=high, period=20 | value |
| `lowest` | Lowest value of last N bars | source=low, period=20 | value |
| `median` | Rolling median | source=close, period=20 | value |
| `percentile_rank` | Percentile rank of value (0-100) | source=close, period=100 | value |
| `prev_day` | Previous day high / low / close | - | high, low, close |
| `day_so_far` | Today so far: open / high / low | - | open, high, low |
| `pivots` | Classic pivot points (from previous day) | - | pivot, r1, s1, r2, s2 |
| `opening_range` | Opening range high / low (first N bars of the day) | bars=6 | high, low |
| `bars_since_high` | Bars since highest high of last N | period=20 | value |
| `bars_since_low` | Bars since lowest low of last N | period=20 | value |
| `consecutive` | Consecutive up (+) or down (-) closes | - | value |

## Candle patterns (8)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `doji` | Doji (body under 10% of range) | - | value |
| `bull_engulfing` | Bullish engulfing | - | value |
| `bear_engulfing` | Bearish engulfing | - | value |
| `hammer` | Hammer (long lower wick) | - | value |
| `shooting_star` | Shooting star (long upper wick) | - | value |
| `inside_bar` | Inside bar | - | value |
| `outside_bar` | Outside bar | - | value |
| `nr7` | NR7 (narrowest range of 7 bars) | - | value |

## Time (6)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `hour` | Hour of day (exchange time) | - | value |
| `minute_of_day` | Minute of day (exchange time) | - | value |
| `weekday` | Weekday (0 = Monday) | - | value |
| `day_of_month` | Day of month | - | value |
| `month` | Month (1-12) | - | value |
| `bar_of_day` | Bar number within the trading day (0 = first) | - | value |

## Order flow (13)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `of_delta` | Delta (aggressive buys - sells) | - | value |
| `of_cum_delta` | Cumulative delta (daily) | - | value |
| `of_buy_volume` | Aggressive buy volume | - | value |
| `of_sell_volume` | Aggressive sell volume | - | value |
| `of_buy_stack` | Stacked buy imbalances | - | value |
| `of_sell_stack` | Stacked sell imbalances | - | value |
| `of_poc` | Point of control (busiest price) | - | value |
| `of_delta_pct` | Delta as % of volume | - | value |
| `of_delta_sum` | Delta summed over N bars | period=10 | value |
| `of_delta_share` | Net aggressive share of volume over N bars | period=10 | value |
| `of_cum_delta_slope` | Cumulative delta change over N bars | period=10 | value |
| `of_poc_distance` | Close minus point of control | - | value |
| `of_absorption` | Heavy absorption (times the usual volume) | period=20 | low, high |

## Positioning (crypto) (17)

| Id | Name | Settings | Outputs |
|---|---|---|---|
| `alt_open_interest` | Open interest (coins) (needs metrics) | - | value |
| `alt_open_interest_usd` | Open interest (USD) (needs metrics) | - | value |
| `alt_oi_change` | Open interest change % over N bars (needs metrics) | period=12 | value |
| `alt_oi_zscore` | Open interest z-score over N bars (needs metrics) | period=288 | value |
| `alt_funding_8h` | Funding rate (% per 8 hours) (needs funding) | - | value |
| `alt_funding_annual` | Funding rate (annualised %) (needs funding) | - | value |
| `alt_funding_zscore` | Funding rate z-score over N bars (needs funding) | period=500 | value |
| `alt_top_account_ls` | Top traders: long/short ratio (accounts) (needs metrics) | - | value |
| `alt_top_position_ls` | Top traders: long/short ratio (positions) (needs metrics) | - | value |
| `alt_account_ls` | All accounts: long/short ratio (needs metrics) | - | value |
| `alt_ls_zscore` | All accounts long/short ratio z-score over N bars (needs metrics) | period=288 | value |
| `alt_smart_vs_crowd` | Top traders vs crowd (log of position ratio / account ratio) (needs metrics) | - | value |
| `alt_taker_ls` | Taker buy/sell volume ratio (needs metrics) | - | value |
| `alt_taker_ls_avg` | Taker buy/sell volume ratio, average over N bars (needs metrics) | period=12 | value |
| `alt_dvol` | DVOL implied volatility (30-day, %) (needs dvol) | - | value |
| `alt_dvol_change` | DVOL change over N bars (points) (needs dvol) | period=24 | value |
| `alt_vol_premium` | Implied minus realised volatility (DVOL - realised, %) (needs dvol) | period=288 | value |
