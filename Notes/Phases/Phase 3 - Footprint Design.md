---
tags: [phase, design]
phase: 3
status: designed-not-implemented
---

# Phase 3: Footprint Design

Up: [[Index]]. **Design only.** Implementation waits until Phases 1 and 2 pass.

## Why bars are not enough

A footprint needs each individual trade's price, size and aggressor side. OHLCV bars discard all three. Yahoo offers no trade data, so Databento's `trades` schema is the likely source.

## Trade adapter

```python
class TradeAdapter(ABC):
    name: str
    def ensure_ready(self) -> None: ...   # raises "trade data not configured"
    def fetch_trades(self, contract, start, end) -> pd.DataFrame: ...
```

Canonical trades, indexed by UTC event time:

| Column | Type | Meaning |
|---|---|---|
| `price` | float64 | Trade price |
| `size` | int64 | Contracts |
| `side` | category | `buy`, `sell` or `unknown` (aggressor) |

With no source configured, the API returns error code `trade_data_not_configured` and the page shows "Trade data not configured", with no estimated values.

## Calculation

For each bar `[open, open + interval)` and price level:

- **Ask volume** = contracts bought by aggressors
- **Bid volume** = contracts sold by aggressors
- **Unclassified volume** = contracts with unknown aggressor
- **Delta** = ask volume − bid volume
- **Point of control** = the level with the largest total volume. Ties go to the level nearest the bar's midpoint, then the lower price, so the result is deterministic.
- **Cumulative delta** = running sum of bar delta, reset at each trading day.

Unknown-side trades are kept in their own column. Dropping them would break the volume check below, and guessing a side would invent information.

## Verification script

`scripts/verify_footprint.py` will, for every bar, compare the footprint's total (ask + bid + unclassified) with the bar's volume and report each mismatch with its timestamp and size.

Both sides must come from the same provider and contract. Yahoo volume is not comparable with Databento trades.

## To confirm when implementing

- Exact meaning of Databento's `side` field, from its current documentation.
- Treatment of spread-leg trades and cancelled or corrected prints.
- Whether trade data cost fits the cost guard ([[DECISIONS]] D-015). Trade data is far larger than bars.
- Storage: one Parquet file per contract and day, as for bars.
